"""Admin registration and pending-email retry regression tests."""
from unittest.mock import Mock, patch

from django.contrib import admin
from django.test import RequestFactory, TestCase

from .admin import PublicRegistrationAdmin
from .models import (JoinOurTeamApplication, MentorRegistration, TraineeRegistration,
                     ProfileContact, WorkWithUsRegistration)


class PublicRegistrationAdminTests(TestCase):
    cases = (
        (JoinOurTeamApplication, 'Join Our Team application'),
        (MentorRegistration, 'Mentor registration'),
        (TraineeRegistration, 'Trainee registration'),
        (ProfileContact, 'Profile contact inquiry'),
        (WorkWithUsRegistration, 'Work With Us application'),
    )

    def setUp(self):
        self.request = RequestFactory().post('/admin/')
        self.request.user = Mock(is_active=True, is_staff=True, is_superuser=True)
        self.request.user.has_perm.return_value = True

    def entry(self, model, **flags):
        fields = {'email': 'visitor@example.org'}
        if model is WorkWithUsRegistration:
            fields.update(your_first_name='Sample', your_last_name='Visitor', phone_number='123')
        else:
            fields.update(firstName='Sample', lastName='Visitor', phoneNumber='123')
        if model is ProfileContact:
            fields.update(profileSlug='pouya-azadeh', message='Sample message')
        return model.objects.create(**fields, **flags)

    def test_all_five_registered_and_readonly(self):
        for model, kind in self.cases:
            with self.subTest(model=model.__name__):
                handler = admin.site._registry[model]
                self.assertIsInstance(handler, PublicRegistrationAdmin)
                self.assertEqual(handler.email_kind, kind)
                self.assertFalse(handler.has_add_permission(self.request))
                self.assertEqual(set(handler.get_readonly_fields(self.request)),
                                 {field.name for field in model._meta.fields})
                self.assertIn('retry_pending_emails', handler.get_actions(self.request))
                self.assertIn('notification_error', handler.get_list_display(self.request))

    def test_retry_only_missing_roles_and_skip_completed(self):
        for model, kind in self.cases:
            with self.subTest(model=model.__name__):
                flags = {'applicant_notified': True, 'admin_notified': False}
                done = {'applicant_notified': True, 'admin_notified': True}
                if model is ProfileContact:
                    flags['mentor_notified'] = False
                    done['mentor_notified'] = True
                entry = self.entry(model, **flags)
                self.entry(model, **done)
                handler = admin.site._registry[model]
                with patch.object(handler, 'message_user'), \
                     patch('forms.registration_notifications.build_registration_email') as build:
                    build.return_value.send.return_value = 1
                    handler.retry_pending_emails(self.request, model.objects.all())
                    roles = [call.args[2] for call in build.call_args_list]
                    self.assertEqual(roles, ['admin', 'mentor'] if model is ProfileContact else ['admin'])
                    entry.refresh_from_db()
                    self.assertTrue(all(getattr(entry, field) for field in handler.notification_fields))
                    self.assertEqual(entry.notification_error, '')
                    build.reset_mock()
                    handler.retry_pending_emails(self.request, model.objects.all())
                    build.assert_not_called()

    def test_failed_retry_retains_status(self):
        entry = self.entry(MentorRegistration, applicant_notified=True)
        handler = admin.site._registry[MentorRegistration]
        with patch.object(handler, 'message_user'), \
             patch('forms.registration_notifications.build_registration_email') as build:
            build.return_value.send.return_value = 0
            handler.retry_pending_emails(self.request, MentorRegistration.objects.all())
        entry.refresh_from_db()
        self.assertTrue(entry.applicant_notified)
        self.assertFalse(entry.admin_notified)
        self.assertEqual(entry.notification_error, 'admin_notified')

    def test_retry_requires_change_permission(self):
        handler = admin.site._registry[MentorRegistration]
        self.request.user.has_perm.return_value = False
        self.assertNotIn('retry_pending_emails', handler.get_actions(self.request))
        self.entry(MentorRegistration)
        with patch('forms.admin.notify_registration') as notify:
            handler.retry_pending_emails(self.request, MentorRegistration.objects.all())
            notify.assert_not_called()
