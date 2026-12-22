"""Regression tests for stale instances and concurrent notification retries."""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest.mock import patch

from django.db import close_old_connections
from django.test import TestCase, TransactionTestCase, skipUnlessDBFeature

from . import models
from .affiliate_applications import notify_application
from .affiliate_inquiries import notify_inquiry
from .consultation_requests import notify_consultation
from .contact_us_notifications import notify_contact_us
from .partner_membership_notifications import notify_partner_membership
from .registration_notifications import notify_registration
from .startup_validation_notifications import notify_startup_validation


def cases():
    email = 'applicant@example.org'
    partner = dict(affiliate_slug='test', affiliate_name='Test',
                   partner_primary_email='partner@example.org', email=email)
    return [
        (models.InvestorRegistration.objects.create(email=email),
         lambda obj: notify_registration(obj, 'Investor Registration'), 2),
        (models.PartnerMembership.objects.create(email=email), notify_partner_membership, 2),
        (models.StartUpsForm.objects.create(email=email), notify_startup_validation, 2),
        (models.ContactUs.objects.create(email=email), notify_contact_us, 2),
        (models.AffiliateApplication.objects.create(**partner, traveled_to_canada=False,
            visa_rejected=False), notify_application, 3),
        (models.AffiliateInquiry.objects.create(**partner), notify_inquiry, 3),
        (models.ConsultationRequest.objects.create(email=email, service='startup'),
         notify_consultation, 2),
    ]


class NotificationLockTests(TestCase):
    @patch('django.core.mail.EmailMultiAlternatives.send', return_value=1)
    def test_stale_instances_do_not_resend(self, send):
        for obj, notify, count in cases():
            with self.subTest(model=type(obj).__name__):
                send.reset_mock()
                stale = type(obj).objects.get(pk=obj.pk)
                self.assertTrue(notify(obj))
                self.assertTrue(notify(stale))
                self.assertEqual(send.call_count, count)
                self.assertEqual(stale.notification_error, '')

    @patch('django.core.mail.EmailMultiAlternatives.send')
    def test_stale_retry_only_sends_failed_role(self, send):
        for obj, notify, count in cases():
            with self.subTest(model=type(obj).__name__):
                send.reset_mock()
                send.side_effect = [RuntimeError('temporary failure')] + [1] * count
                stale = type(obj).objects.get(pk=obj.pk)
                self.assertFalse(notify(obj))
                self.assertTrue(notify(stale))
                self.assertEqual(send.call_count, count + 1)
                self.assertEqual(stale.notification_error, '')


class ConcurrentNotificationLockTests(TransactionTestCase):
    @skipUnlessDBFeature('has_select_for_update')
    @patch('django.core.mail.EmailMultiAlternatives.send', return_value=1)
    def test_two_workers_send_each_role_once(self, send):
        for obj, notify, count in cases():
            with self.subTest(model=type(obj).__name__):
                send.reset_mock()
                barrier = Barrier(2, timeout=10)
                def worker():
                    close_old_connections()
                    try:
                        stale = type(obj).objects.get(pk=obj.pk)
                        barrier.wait()
                        return notify(stale)
                    finally:
                        close_old_connections()
                with ThreadPoolExecutor(max_workers=2) as pool:
                    futures = [pool.submit(worker) for _ in range(2)]
                    self.assertTrue(all(f.result(timeout=30) for f in futures))
                self.assertEqual(send.call_count, count)
                obj.refresh_from_db()
                self.assertEqual(obj.notification_error, '')
