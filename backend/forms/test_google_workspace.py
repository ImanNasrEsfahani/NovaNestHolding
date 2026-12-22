from unittest.mock import patch
from django.core.mail import EmailMultiAlternatives
from django.core.mail.backends.smtp import EmailBackend
from django.test import SimpleTestCase, override_settings
from .google_workspace import GoogleWorkspaceEmailBackend


@override_settings(DEFAULT_FROM_EMAIL='info@novanestholding.com')
class GoogleWorkspaceTests(SimpleTestCase):
    def test_markers_and_mime_preserved(self):
        msg = EmailMultiAlternatives('Test', 'Plain', 'info@novanestholding.com',
                                     ['test@example.com'], reply_to=['reply@example.com'],
                                     bcc=['hidden@example.com'], headers={'message-id': '<old@example.com>'})
        msg.attach_alternative('<p>HTML</p>', 'text/html')
        ids = []
        def inspect(message):
            mime = message.message()
            self.assertEqual(mime['X-NovaNest-Origin'], 'website-backend')
            self.assertEqual(len(mime.get_all('Message-ID')), 1)
            self.assertTrue(mime['Message-ID'].startswith('<novanest-website-'))
            self.assertEqual(mime['Reply-To'], 'reply@example.com')
            self.assertIsNone(mime['Bcc'])
            self.assertIn('hidden@example.com', message.recipients())
            self.assertTrue(mime.is_multipart())
            ids.append(mime['Message-ID'])
            return True
        backend = GoogleWorkspaceEmailBackend()
        with patch.object(EmailBackend, '_send', side_effect=inspect):
            self.assertTrue(backend._send(msg))
            self.assertTrue(backend._send(msg))
        self.assertNotEqual(*ids)
        self.assertEqual(msg.extra_headers, {'message-id': '<old@example.com>'})

    def test_wrong_sender_rejected(self):
        msg = EmailMultiAlternatives('Test', 'Plain', 'wrong@example.com', ['test@example.com'])
        with patch.object(EmailBackend, '_send') as send:
            with self.assertRaises(ValueError):
                GoogleWorkspaceEmailBackend()._send(msg)
            send.assert_not_called()

    def test_transport_error_propagates(self):
        msg = EmailMultiAlternatives('Test', 'Plain', 'info@novanestholding.com', ['test@example.com'])
        with patch.object(EmailBackend, '_send', side_effect=OSError('network')):
            with self.assertRaises(OSError):
                GoogleWorkspaceEmailBackend()._send(msg)
