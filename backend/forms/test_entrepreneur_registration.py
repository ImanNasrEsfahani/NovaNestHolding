from unittest.mock import patch

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings, RequestFactory
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Entrepreneur
from .registration_notifications import notify_registration


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
                   DEFAULT_FROM_EMAIL='info@novanestholding.com')
class EntrepreneurRegistrationTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.url = reverse('forms:entrepreneur-form')
        self.data = {'firstName': ' Mina ', 'lastName': 'Example',
                     'email': 'applicant@example.org', 'companyName': 'Demo'}

    def tearDown(self):
        cache.clear()

    def test_both_routes_and_languages(self):
        for route, language in [(self.url, 'en'), (reverse('forms:entrepreuneur-form'), 'fa')]:
            with self.subTest(language=language):
                mail.outbox.clear()
                response = self.client.post(route, {**self.data, 'language': language}, format='json')
                self.assertEqual(response.status_code, 201)
                self.assertEqual(set(response.data), {'reference', 'notifications_sent', 'message', 'already_processed'})
                self.assertIs(response.data['already_processed'], False)
                self.assertTrue(response.data['notifications_sent'])
                entry = Entrepreneur.objects.get(pk=response.data['reference'])
                self.assertEqual(entry.firstName, 'Mina')
                self.assertEqual(entry.submission_language, language)
                self.assertIsNotNone(entry.createdAt)
                self.assertTrue(entry.applicant_notified and entry.admin_notified)
                self.assertEqual(entry.notification_error, '')
                self.assertEqual(len(mail.outbox), 2)
                self.assertIn('info@novanestholding.com', mail.outbox[0].to)
                self.assertEqual(mail.outbox[1].to, [entry.email])
                for message in mail.outbox:
                    self.assertIn(f'#{entry.pk}', message.body)
                    self.assertIn(f'lang="{language}"', message.alternatives[0][0])
                self.assertNotEqual(mail.outbox[0].subject, mail.outbox[1].subject)

    def test_required_fields(self):
        for field, value in [('firstName', '  '), ('lastName', ''), ('email', 'bad'), ('language', 'xx')]:
            with self.subTest(field=field):
                response = self.client.post(self.url, {**self.data, field: value}, format='json')
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)
        for field in ('firstName', 'lastName', 'email'):
            data = self.data.copy()
            del data[field]
            self.assertEqual(self.client.post(self.url, data, format='json').status_code, 400)
        self.assertFalse(Entrepreneur.objects.exists())
        self.assertEqual(len(mail.outbox), 0)

    def test_independent_failure_and_retry(self):
        for results, failed, successful in [([0, 1], 'admin_notified', 'applicant_notified'),
                                             ([1, 0], 'applicant_notified', 'admin_notified'),
                                             ([0, 0], None, None)]:
            with self.subTest(results=results):
                outcomes = iter(results)
                def send(**kwargs):
                    self.assertTrue(Entrepreneur.objects.filter(email=self.data['email']).exists())
                    return next(outcomes)
                with patch('forms.registration_notifications.EmailMultiAlternatives.send', side_effect=send):
                    response = self.client.post(self.url, self.data, format='multipart')
                self.assertEqual(response.status_code, 202)
                self.assertFalse(response.data['notifications_sent'])
                entry = Entrepreneur.objects.get(pk=response.data['reference'])
                if failed:
                    self.assertFalse(getattr(entry, failed))
                    self.assertTrue(getattr(entry, successful))
                    self.assertIn(failed, entry.notification_error)
                with patch('forms.registration_notifications.EmailMultiAlternatives.send', return_value=1) as sender:
                    self.assertTrue(notify_registration(entry, 'Entrepreneur Registration'))
                    self.assertEqual(sender.call_count, results.count(0))
                    self.assertTrue(notify_registration(entry, 'Entrepreneur Registration'))
                    self.assertEqual(sender.call_count, results.count(0))
                entry.refresh_from_db()
                self.assertTrue(entry.applicant_notified and entry.admin_notified)
                self.assertEqual(entry.notification_error, '')

    def test_admin_retry_skips_legacy(self):
        entry = Entrepreneur.objects.create(**self.data)
        legacy = Entrepreneur.objects.create(**self.data)
        Entrepreneur.objects.filter(pk=legacy.pk).update(createdAt=None, submission_language='',
                                                         notification_error='legacy_status_unknown')
        legacy.refresh_from_db()
        self.assertFalse(notify_registration(legacy, 'Entrepreneur Registration'))
        model_admin = admin.site._registry[Entrepreneur]
        request = RequestFactory().post('/admin/')
        request.user = get_user_model()(is_superuser=True, is_staff=True, is_active=True)
        with patch.object(model_admin, 'message_user'), patch('forms.registration_notifications.EmailMultiAlternatives.send', return_value=1) as sender:
            model_admin.retry_pending_emails(request, Entrepreneur.objects.all())
            self.assertEqual(sender.call_count, 2)
        entry.refresh_from_db()
        legacy.refresh_from_db()
        self.assertTrue(entry.applicant_notified and entry.admin_notified)
        self.assertFalse(legacy.applicant_notified or legacy.admin_notified)
        self.assertEqual(legacy.notification_error, 'legacy_status_unknown')

    def test_rate_limit_shared_by_both_routes(self):
        for _ in range(20):
            self.assertEqual(self.client.post(self.url, {}, format='json').status_code, 400)
        self.assertEqual(self.client.post(reverse('forms:entrepreuneur-form'), {}, format='json').status_code, 429)


from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TransactionTestCase


class EntrepreneurMigrationTests(TransactionTestCase):
    def test_historical_record_preserved_and_not_eligible_for_mail(self):
        executor = MigrationExecutor(connection)
        latest = executor.loader.graph.leaf_nodes()
        old_target = [('forms', '0003_pnpassessment')]
        try:
            executor.migrate(old_target)
            old_apps = executor.loader.project_state(old_target).apps
            old = old_apps.get_model('forms', 'Entrepreneur').objects.create(
                firstName='Historical', lastName='Applicant', email='old@example.org',
                birthDate='1980-01-01', companyName='Historical company')
            executor = MigrationExecutor(connection)
            executor.migrate(latest)
            entry = Entrepreneur.objects.get(pk=old.pk)
            self.assertEqual(entry.companyName, 'Historical company')
            self.assertIsNone(entry.createdAt)
            self.assertEqual(entry.submission_language, '')
            self.assertFalse(entry.applicant_notified or entry.admin_notified)
            self.assertEqual(entry.notification_error, 'legacy_status_unknown')
            with patch('forms.registration_notifications.EmailMultiAlternatives.send') as sender:
                self.assertFalse(notify_registration(entry, 'Entrepreneur Registration'))
                sender.assert_not_called()
        finally:
            MigrationExecutor(connection).migrate(latest)
