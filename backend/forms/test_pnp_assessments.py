"""Direct PNP assessment contract and notification regression tests."""
import json
from unittest.mock import patch
from uuid import uuid4

from django.core import mail
from django.core.cache import cache
from django.core.mail import EmailMultiAlternatives
from django.test import TestCase, override_settings

from submission_audit.models import SubmissionAudit
from .models import AffiliateApplication, ConsultationRequest, PnpAssessment
from .pnp_assessments import notify_assessment


@override_settings(
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
    DEFAULT_FROM_EMAIL='info@novanestholding.com',
)
class PnpAssessmentTests(TestCase):
    URL = '/pnp-assessments'

    def setUp(self):
        cache.clear()
        self.payload = {
            'idempotency_key': str(uuid4()), 'language': 'en',
            'full_name': 'Sample Applicant', 'phone_number': '+16045550123',
            'email': 'applicant@example.com', 'position': 'owner_ceo',
            'years_of_experience': '10_20', 'industry_field': 'Technology',
            'education_degree': 'master', 'language_level': 'advanced',
            'assets_range': '500k_1m', 'traveled_to_canada': False,
            'visa_rejected': True,
        }

    def submit(self, **changes):
        return self.client.post(self.URL, {**self.payload, **changes},
                                content_type='application/json')

    def assert_receipt(self, response, code, duplicate):
        self.assertEqual(response.status_code, code, response.content)
        body = response.json()
        self.assertEqual(set(body), {
            'reference', 'notifications_sent', 'message', 'already_processed',
        })
        self.assertIs(type(body['reference']), int)
        self.assertGreater(body['reference'], 0)
        self.assertIs(body['notifications_sent'], code == 201)
        self.assertIs(body['already_processed'], duplicate)
        self.assertIsInstance(body['message'], str)
        self.assertTrue(body['message'].strip())
        return body

    def test_response_contract_in_both_languages_for_new_and_replayed_receipts(self):
        for language in ('en', 'fa'):
            for delivered in (True, False):
                with self.subTest(language=language, delivered=delivered):
                    self.payload['language'] = language
                    self.payload['idempotency_key'] = str(uuid4())
                    code = 201 if delivered else 202
                    with patch.object(EmailMultiAlternatives, 'send',
                                      side_effect=[1, 1 if delivered else 0]) as sender:
                        first = self.assert_receipt(self.submit(), code, False)
                        replay = self.assert_receipt(self.submit(), code, True)
                        self.assertEqual(sender.call_count, 2)
                    self.assertEqual(first['reference'], replay['reference'])
                    self.assertNotEqual(first['message'], replay['message'])
                    if language == 'fa':
                        self.assertIn('ثبت شد', first['message'])
                        self.assertIn('قبلاً ثبت شده', replay['message'])
                        if not delivered:
                            self.assertIn('دوباره ثبت نکنید', first['message'])
                            self.assertIn('دوباره ثبت نکنید', replay['message'])
                    else:
                        self.assertIn('PNP assessment saved', first['message'])
                        self.assertIn('already saved', replay['message'])
                        if not delivered:
                            self.assertIn('Do not resubmit', first['message'])
                            self.assertIn('Do not resubmit', replay['message'])
        self.assertEqual(PnpAssessment.objects.count(), 4)

    def test_english_request_saves_all_answers_and_sends_only_two_emails(self):
        response = self.submit(affiliate_slug='sama-owj-middle-east',
                               partner_primary_email='untrusted@example.com',
                               admin_email='untrusted@example.com')
        self.assertEqual(response.status_code, 201, response.content)
        item = PnpAssessment.objects.get(pk=response.json()['reference'])
        for field in ('full_name', 'phone_number', 'email', 'position',
                      'years_of_experience', 'industry_field', 'education_degree',
                      'language_level', 'assets_range', 'traveled_to_canada', 'visa_rejected'):
            self.assertEqual(getattr(item, field), self.payload[field])
        self.assertTrue(item.applicant_notified and item.admin_notified)
        self.assertEqual(AffiliateApplication.objects.count(), 0)
        self.assertEqual(ConsultationRequest.objects.count(), 0)
        self.assertEqual(len(mail.outbox), 2)
        applicant, admin = mail.outbox
        self.assertEqual(applicant.to, ['applicant@example.com'])
        self.assertEqual(admin.to, ['info@novanestholding.com'])
        self.assertEqual(applicant.reply_to, ['info@novanestholding.com'])
        self.assertEqual(admin.reply_to, ['applicant@example.com'])
        for message in mail.outbox:
            self.assertIn(f'#PNP-{item.pk}', message.subject)
            self.assertIn('Technology', message.body)
            self.assertIn('Owner & CEO', message.body)
            self.assertIn('US$500,000–US$1 million', message.body)
            self.assertIn('Previously traveled to Canada: No', message.body)
            self.assertIn('Canadian visa previously rejected: Yes', message.body)
            self.assertIn('/en/pnp', message.body)
            self.assertEqual(message.alternatives[0][1], 'text/html')
            self.assertNotIn('untrusted@example.com', message.body)

    def test_persian_applicant_english_admin_and_escaped_html(self):
        response = self.submit(language='fa', full_name='متقاضی نمونه',
                               industry_field='<script>alert(1)</script>')
        self.assertEqual(response.status_code, 201, response.content)
        applicant, admin = mail.outbox
        self.assertIn('درخواست ارزیابی', applicant.subject)
        self.assertIn('مالک و مدیرعامل', applicant.body)
        self.assertIn('سابقه سفر به کانادا: خیر', applicant.body)
        self.assertIn('/fa/pnp', applicant.body)
        self.assertIn('New Entrepreneur PNP', admin.subject)
        for message in mail.outbox:
            html = message.alternatives[0][0]
            self.assertNotIn('<script>alert(1)</script>', html)
            self.assertIn('&lt;script&gt;', html)

    def test_missing_and_invalid_fields_are_rejected(self):
        for field in ('traveled_to_canada', 'visa_rejected', 'idempotency_key', 'assets_range'):
            data = dict(self.payload)
            data.pop(field)
            result = self.client.post(self.URL, data, content_type='application/json')
            self.assertEqual(result.status_code, 400, result.content)
        for invalid in ({'phone_number': '123'}, {'position': 'unknown'},
                        {'industry_field': '   '}, {'language': 'de'},
                        {'email': 'not-an-email'}, {'idempotency_key': 'bad'}):
            self.assertEqual(self.submit(**invalid).status_code, 400)
        self.assertEqual(PnpAssessment.objects.count(), 0)
        self.assertEqual(len(mail.outbox), 0)

    def test_idempotent_retries_and_key_collision(self):
        first = self.submit()
        retry = self.submit()
        self.assertEqual(first.status_code, 201)
        self.assertEqual(retry.status_code, 201)
        self.assertEqual(first.json()['reference'], retry.json()['reference'])
        self.assertTrue(retry.json()['already_processed'])
        self.assertEqual(self.submit(position='owner').status_code, 409)
        self.assertEqual(PnpAssessment.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 2)

    def test_pending_delivery_and_authorized_retry(self):
        with patch.object(EmailMultiAlternatives, 'send', side_effect=[1, RuntimeError('Graph unavailable')]):
            first = self.submit()
        self.assertEqual(first.status_code, 202)
        self.assertFalse(first.json()['notifications_sent'])
        retry = self.submit()
        self.assertEqual(retry.status_code, 202)
        self.assertEqual(first.json()['reference'], retry.json()['reference'])
        item = PnpAssessment.objects.get(pk=first.json()['reference'])
        self.assertTrue(item.applicant_notified)
        self.assertFalse(item.admin_notified)
        self.assertTrue(notify_assessment(item))
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ['info@novanestholding.com'])
        self.assertEqual(item.notification_error, '')
        self.assertTrue(notify_assessment(item))
        self.assertEqual(len(mail.outbox), 1)

    def test_submission_context_is_recorded(self):
        response = self.client.post(self.URL, self.payload, content_type='application/json',
                                    HTTP_X_SUBMISSION_CONTEXT=json.dumps({'source_path': '/en/pnp', 'utm_source': 'test'}))
        self.assertEqual(response.status_code, 201)
        audit = SubmissionAudit.objects.get(form_key='pnp-assessments', record_id=response.json()['reference'])
        self.assertEqual(audit.source_path, '/en/pnp')
        self.assertEqual(audit.utm_source, 'test')
