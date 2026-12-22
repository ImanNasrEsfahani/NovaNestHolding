from unittest.mock import Mock, patch
from django.test import SimpleTestCase, override_settings
from .notification_service import admin_addresses, deliver_pending


class NotificationServiceTests(SimpleTestCase):
    @override_settings(COMPANY_NOTIFICATION_EMAIL='info@novanestholding.com')
    @patch.dict('os.environ', {'NOTIFICATION_ADMIN_EMAILS': 'INFO@novanestholding.com,extra@example.org,bad,old@novanestventure.com'})
    def test_common_addresses(self):
        self.assertEqual(admin_addresses(), ['info@novanestholding.com', 'extra@example.org'])

    def test_independent_retry(self):
        entry = Mock(pk=1, admin_notified=False, applicant_notified=False)
        first, second = Mock(), Mock()
        first.recipients.return_value = second.recipients.return_value = ['user@example.org']
        first.send.return_value = 1
        second.send.return_value = 0
        build = Mock(side_effect=[first, second])
        tasks = [('admin_notified', 'admin'), ('applicant_notified', 'applicant')]
        self.assertFalse(deliver_pending(entry, tasks, build))
        self.assertTrue(entry.admin_notified)
        self.assertFalse(entry.applicant_notified)
        self.assertEqual(entry.notification_error, 'applicant_notified')
        second.send.return_value = 1
        self.assertTrue(deliver_pending(entry, tasks, Mock(return_value=second)))
        first.send.assert_called_once()
        self.assertEqual(entry.notification_error, '')
