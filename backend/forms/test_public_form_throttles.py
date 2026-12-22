"""Regression coverage for all public form routes and their shared rate policy."""
from unittest.mock import patch

from django.conf import settings
from django.core.cache import cache
from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import resolve
from rest_framework.test import APIClient

from .models import ContactUs, StartUpsForm
from .throttles import ContactUsThrottle, PublicFormThrottle, StartupValidationThrottle


PUBLIC_ROUTES = (
    '/startups-form', '/contactUs-form', '/partner-membership',
    '/investor-registration', '/entrepreneur-form', '/entrepreuneur-form',
    '/affiliate-applications/example', '/affiliate-inquiries/example',
    '/small-reservation', '/pnp-assessments', '/join-our-team',
    '/join-as-mentor', '/join-as-a-trainee', '/contact-profile', '/work-with-us',
)


class PublicFormThrottlePolicyTests(SimpleTestCase):
    def test_every_public_route_uses_central_policy(self):
        for route in PUBLIC_ROUTES:
            with self.subTest(route=route):
                classes = resolve(route).func.cls.throttle_classes
                self.assertEqual(len(classes), 1)
                self.assertTrue(issubclass(classes[0], PublicFormThrottle))
                self.assertEqual(classes[0]().get_rate(), '20/hour')
        self.assertFalse(resolve('/get-csrf-token').func.cls.throttle_classes)

    def test_central_rate_and_scope_override(self):
        config = {**settings.REST_FRAMEWORK, 'DEFAULT_THROTTLE_RATES': {
            'public_form': '10/hour', 'contact_us': '5/hour',
        }}
        with override_settings(REST_FRAMEWORK=config):
            self.assertEqual(StartupValidationThrottle().num_requests, 10)
            self.assertEqual(ContactUsThrottle().num_requests, 5)
            for path in PUBLIC_ROUTES:
                throttle = resolve(path).func.cls.throttle_classes[0]()
                self.assertEqual(throttle.num_requests, 5 if path == '/contactUs-form' else 10)

    def test_entrepreneur_aliases_and_existing_registration_quota_are_shared(self):
        for path in ('/entrepreneur-form', '/entrepreuneur-form', '/investor-registration',
                     '/partner-membership', '/join-our-team', '/join-as-mentor',
                     '/join-as-a-trainee', '/contact-profile', '/work-with-us'):
            self.assertEqual(resolve(path).func.cls.throttle_classes[0]().scope, 'anon')


class PublicFormThrottleAPITests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.client = APIClient()

    def test_startup_and_contact_block_the_twenty_first_post_before_persistence_or_mail(self):
        cases = (
            ('/startups-form', StartUpsForm, 'notify_startup_validation', {
                'firstName': 'Nadia', 'lastName': 'Example', 'email': 'nadia@example.org',
                'phoneNumber': '+16045550123', 'startupType': 'MVP', 'language': 'en',
            }),
            ('/contactUs-form', ContactUs, 'notify_contact_us', {
                'name': 'Nadia Example', 'email': 'nadia@example.org',
                'number': '+16045550123', 'message': 'Hello', 'language': 'en',
            }),
        )
        for path, model, notifier, payload in cases:
            with self.subTest(path=path), patch('forms.views.' + notifier) as send:
                first = self.client.post(path, payload, format='multipart')
                self.assertEqual(first.status_code, 202, first.content)
                self.assertEqual(model.objects.count(), 1)
                send.assert_called_once()
                for _ in range(19):
                    response = self.client.post(path, {}, format='multipart')
                    self.assertEqual(response.status_code, 400, response.content)
                blocked = self.client.post(path, payload, format='multipart')
                self.assertEqual(blocked.status_code, 429, blocked.content)
                self.assertGreater(int(blocked['Retry-After']), 0)
                self.assertEqual(model.objects.count(), 1)
                send.assert_called_once()
                # A different anonymous IP is not blocked by this caller's quota.
                other = self.client.post(path, {}, format='multipart', REMOTE_ADDR='192.0.2.15')
                self.assertEqual(other.status_code, 400, other.content)

    def test_options_does_not_consume_registration_post_quota(self):
        for _ in range(25):
            response = self.client.options('/entrepreneur-form')
            self.assertEqual(response.status_code, 200, response.content)
        for _ in range(20):
            response = self.client.post('/entrepreuneur-form', {}, format='json')
            self.assertEqual(response.status_code, 400, response.content)
        self.assertEqual(self.client.post('/entrepreneur-form', {}, format='json').status_code, 429)
        self.assertEqual(self.client.options('/entrepreneur-form').status_code, 200)
