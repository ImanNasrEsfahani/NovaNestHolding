"""API replay contracts for every previously unprotected public form.

Tests use the locmem backend; no email is transmitted outside the test process.
"""
from concurrent.futures import ThreadPoolExecutor
from tempfile import TemporaryDirectory
from threading import Barrier
from types import SimpleNamespace
from unittest.mock import patch
from uuid import uuid4

from django.core import mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import close_old_connections
from django.test import TestCase, TransactionTestCase, override_settings, skipUnlessDBFeature
from rest_framework.test import APIClient

from submission_audit.models import PublicFormIdempotencyRecord, ContactUsIdentity
from . import models
from .idempotency import save_once
from .registration_notifications import notify_registration


BASICS = {'firstName': 'Nadia', 'lastName': 'Example',
          'email': 'nadia@example.org', 'phoneNumber': '+16045550123', 'language': 'en'}
WORK = {'your_first_name': 'Nadia', 'your_last_name': 'Example',
        'email': 'nadia@example.org', 'phone_number': '+16045550123', 'language': 'en',
        'your_position': 'Student'}
INVESTOR = BASICS.copy()


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
                   DEFAULT_FROM_EMAIL='info@novanestholding.com')
class PublicFormIdempotencyTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.client = APIClient()
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        media = override_settings(MEDIA_ROOT=temp.name)
        media.enable()
        self.addCleanup(media.disable)
        # These tests exercise persistence and mail behavior, not the registry
        # loader (which has its own dedicated regression suite).
        def partner(slug):
            return {'slug': slug, 'name': f'Test {slug}', 'primary_email': 'partner@example.org'}
        for module in ('affiliate_applications', 'affiliate_inquiries'):
            mocked = patch(f'forms.{module}.resolve_affiliate', side_effect=partner)
            mocked.start()
            self.addCleanup(mocked.stop)

    def post(self, path, data, key=None, fmt='multipart'):
        headers = {} if key is None else {'HTTP_IDEMPOTENCY_KEY': str(key)}
        return self.client.post(path, data, format=fmt, **headers)

    def assert_saved(self, response, code=201):
        self.assertEqual(response.status_code, code, response.content)
        self.assertEqual(set(response.data), {
            'reference', 'notifications_sent', 'message', 'already_processed',
        })
        self.assertIs(type(response.data['reference']), int)
        self.assertGreater(response.data['reference'], 0)
        self.assertIs(response.data['notifications_sent'], code == 201)
        self.assertIs(type(response.data['already_processed']), bool)
        self.assertIsInstance(response.data['message'], str)
        self.assertTrue(response.data['message'].strip())
        return response.data['reference']

    def test_all_twelve_form_endpoints_replay_same_reference_and_do_not_send_email(self):
        cases = [
            ('/startups-form', models.StartUpsForm, {**BASICS, 'startupType': 'MVP'}, 'multipart', 2),
            ('/contactUs-form', models.ContactUs,
             {'firstName': 'Nadia', 'lastName': 'Example', 'name': 'Nadia Example',
              'email': BASICS['email'], 'number': BASICS['phoneNumber'],
              'message': 'Hello', 'language': 'en'}, 'multipart', 2),
            ('/partner-membership', models.PartnerMembership, BASICS, 'multipart', 2),
            ('/investor-registration', models.InvestorRegistration, INVESTOR, 'multipart', 2),
            ('/entrepreneur-form', models.Entrepreneur,
             {k: v for k, v in BASICS.items() if k != 'phoneNumber'}, 'json', 2),
            ('/affiliate-applications/test-partner', models.AffiliateApplication,
             {'full_name': 'Nadia Example', 'email': BASICS['email'], 'phone_number': BASICS['phoneNumber'],
              'position': 'owner_ceo', 'years_of_experience': '10_20', 'industry_field': 'Technology',
              'assets_range': '500k_1m', 'education_degree': 'bachelor', 'language_level': 'advanced',
              'traveled_to_canada': True, 'visa_rejected': False, 'language': 'en'}, 'json', 3),
            ('/affiliate-inquiries/test-partner', models.AffiliateInquiry,
             {'first_name': 'Nadia', 'last_name': 'Example', 'email': BASICS['email'],
              'phone_number': BASICS['phoneNumber'], 'message': 'Hello', 'language': 'en'}, 'json', 3),
            ('/join-our-team', models.JoinOurTeamApplication,
             {**BASICS, 'fieldOfExpert': 'Engineering', 'birthDate': '1990-01-15',
              'educationLevel': 'Bachelor', 'educationField': 'Engineering',
              'workHistorySummary': 'Five years'}, 'multipart', 2),
            ('/join-as-mentor', models.MentorRegistration,
             {**BASICS, 'birthDate': '1990-01-15'}, 'multipart', 2),
            ('/join-as-a-trainee', models.TraineeRegistration,
             {**BASICS, 'fieldOfExpert': 'Marketing', 'birthDate': '1990-01-15',
              'tellUsAboutYourself': 'I want to learn.'}, 'multipart', 2),
            ('/contact-profile', models.ProfileContact,
             {**BASICS, 'profileSlug': 'majid-soltanzadeh', 'message': 'Hello'}, 'multipart', 3),
            ('/work-with-us', models.WorkWithUsRegistration, WORK, 'multipart', 2),
        ]
        for path, model, payload, fmt, email_count in cases:
            with self.subTest(path=path):
                cache.clear()
                mail.outbox.clear()
                key = uuid4()
                first = self.post(path, payload, key, fmt)
                reference = self.assert_saved(first)
                self.assertIs(first.data['already_processed'], False)
                self.assertEqual(len(mail.outbox), email_count)
                second = self.post(path, dict(reversed(list(payload.items()))), key, fmt)
                self.assertEqual(self.assert_saved(second), reference)
                self.assertTrue(second.data['already_processed'])
                self.assertTrue(second.data['notifications_sent'])
                self.assertEqual(len(mail.outbox), email_count)
                self.assertEqual(model.objects.count(), 1)
                self.assertEqual(PublicFormIdempotencyRecord.objects.get(
                    form_key=model._meta.label_lower, key=key).record_id, reference)
        self.assertEqual(PublicFormIdempotencyRecord.objects.count(), 12)
        self.assertEqual(ContactUsIdentity.objects.count(), 1)

    def test_invalid_key_or_validation_error_does_not_reserve_or_save(self):
        self.assertEqual(self.post('/investor-registration', INVESTOR, 'bad-key').status_code, 400)
        key = uuid4()
        self.assertEqual(self.post('/investor-registration', {**INVESTOR, 'email': 'bad'}, key).status_code, 400)
        self.assertFalse(PublicFormIdempotencyRecord.objects.exists())
        self.assertFalse(models.InvestorRegistration.objects.exists())
        self.assert_saved(self.post('/investor-registration', INVESTOR, key))

    def test_changed_payload_conflicts_and_new_key_allows_intentional_resubmission(self):
        key = uuid4()
        first = self.assert_saved(self.post('/investor-registration', INVESTOR, key))
        conflict = self.post('/investor-registration', {**INVESTOR, 'lastName': 'Changed'}, key)
        self.assertEqual(conflict.status_code, 409)
        self.assertEqual(len(mail.outbox), 2)
        second = self.assert_saved(self.post('/investor-registration', INVESTOR, uuid4()))
        self.assertNotEqual(first, second)
        self.assertEqual(models.InvestorRegistration.objects.count(), 2)
        self.assertEqual(len(mail.outbox), 4)

    def test_failed_mail_is_not_retried_by_a_public_replay(self):
        key = uuid4()
        with patch('django.core.mail.EmailMultiAlternatives.send', side_effect=[1, 0]) as sender:
            first = self.post('/investor-registration', INVESTOR, key)
            reference = self.assert_saved(first, 202)
            self.assertFalse(first.data['notifications_sent'])
            self.assertIs(first.data['already_processed'], False)
            second = self.post('/investor-registration', INVESTOR, key)
            self.assertEqual(self.assert_saved(second, 202), reference)
            self.assertIs(second.data['already_processed'], True)
            self.assertEqual(sender.call_count, 2)
        # An administrator may still explicitly retry a failed role, as before.
        entry = models.InvestorRegistration.objects.get(pk=reference)
        self.assertTrue(notify_registration(entry, 'Investor Registration'))
        self.assertEqual(len(mail.outbox), 1)
        third = self.post('/investor-registration', INVESTOR, key)
        self.assertEqual(self.assert_saved(third), reference)
        self.assertEqual(len(mail.outbox), 1)

    def test_entrepreneur_old_and_new_paths_share_one_key_namespace(self):
        key = uuid4()
        payload = {k: v for k, v in BASICS.items() if k != 'phoneNumber'}
        first = self.assert_saved(self.post('/entrepreuneur-form', payload, key, 'json'))
        second = self.assert_saved(self.post('/entrepreneur-form', payload, key, 'json'))
        self.assertEqual(first, second)
        self.assertEqual(len(mail.outbox), 2)
        self.assertEqual(models.Entrepreneur.objects.count(), 1)

    def test_affiliate_target_is_part_of_the_fingerprint(self):
        payload = {'first_name': 'Nadia', 'last_name': 'Example', 'email': BASICS['email'],
                   'phone_number': BASICS['phoneNumber'], 'message': 'Hello', 'language': 'en'}
        key = uuid4()
        self.assert_saved(self.post('/affiliate-inquiries/first-partner', payload, key, 'json'))
        conflict = self.post('/affiliate-inquiries/other-partner', payload, key, 'json')
        self.assertEqual(conflict.status_code, 409)
        self.assertEqual(models.AffiliateInquiry.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 3)

    def test_file_content_is_hashed_and_not_saved_again(self):
        key = uuid4()
        def payload(content):
            return {**WORK, 'your_position': 'Professor', 'cvFile': SimpleUploadedFile(
                'cv.pdf', content, content_type='application/pdf')}
        first = self.assert_saved(self.post('/work-with-us', payload(b'%PDF-1.4 abc'), key))
        second = self.assert_saved(self.post('/work-with-us', payload(b'%PDF-1.4 abc'), key))
        self.assertEqual(first, second)
        conflict = self.post('/work-with-us', payload(b'%PDF-1.4 xyz'), key)
        self.assertEqual(conflict.status_code, 409)
        self.assertEqual(len(mail.outbox), 2)
        self.assertEqual(models.WorkWithUsRegistration.objects.count(), 1)
        entry = models.WorkWithUsRegistration.objects.get(pk=first)
        with entry.cvFile.open('rb') as file:
            self.assertEqual(file.read(), b'%PDF-1.4 abc')

    def test_deleted_record_cannot_be_recreated_with_an_old_key(self):
        key = uuid4()
        reference = self.assert_saved(self.post('/investor-registration', INVESTOR, key))
        models.InvestorRegistration.objects.filter(pk=reference).delete()
        self.assertEqual(self.post('/investor-registration', INVESTOR, key).status_code, 410)
        self.assertFalse(models.InvestorRegistration.objects.exists())
        self.assertEqual(len(mail.outbox), 2)

    def test_legacy_client_without_key_retains_existing_behavior(self):
        for _ in range(2):
            response = self.post('/investor-registration', INVESTOR)
            self.assert_saved(response)
            self.assertIs(response.data['already_processed'], False)
        self.assertEqual(models.InvestorRegistration.objects.count(), 2)
        self.assertFalse(PublicFormIdempotencyRecord.objects.exists())

    def test_reservation_and_submission_are_rolled_back_together(self):
        key = uuid4()
        request = SimpleNamespace(headers={'Idempotency-Key': str(key)})
        def failing_create():
            models.InvestorRegistration.objects.create(email='nadia@example.org')
            raise RuntimeError('Simulated database failure')
        with self.assertRaises(RuntimeError):
            save_once(request, models.InvestorRegistration, {}, failing_create)
        self.assertFalse(PublicFormIdempotencyRecord.objects.exists())
        self.assertFalse(models.InvestorRegistration.objects.exists())


class ConcurrentPublicFormRetryTests(TransactionTestCase):
    @skipUnlessDBFeature('has_select_for_update')
    def test_concurrent_workers_reserve_only_one_database_row(self):
        # SQLite's test database does not implement row-level locking. This
        # transaction test is intended for the production-like MySQL backend.
        key = str(uuid4())
        barrier = Barrier(2)
        def submit():
            close_old_connections()
            try:
                barrier.wait(timeout=10)
                instance, created = save_once(
                    SimpleNamespace(headers={'Idempotency-Key': key}),
                    models.InvestorRegistration, {'email': 'nadia@example.org'},
                    lambda: models.InvestorRegistration.objects.create(email='nadia@example.org'),
                )
                return instance.pk, created
            finally:
                close_old_connections()
        with ThreadPoolExecutor(max_workers=2) as workers:
            results = list(workers.map(lambda _: submit(), range(2)))
        self.assertEqual(results[0][0], results[1][0])
        self.assertEqual(sum(created for _, created in results), 1)
        self.assertEqual(models.InvestorRegistration.objects.count(), 1)
        self.assertEqual(PublicFormIdempotencyRecord.objects.count(), 1)
