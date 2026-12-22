"""Central Google Workspace relay transport with website MIME markers."""
from uuid import uuid4
from django.conf import settings
from django.core.mail.backends.smtp import EmailBackend


class GoogleWorkspaceEmailBackend(EmailBackend):
    def _send(self, email_message):
        if not email_message.recipients():
            return False
        if (email_message.from_email or '').strip().casefold() != settings.DEFAULT_FROM_EMAIL.casefold():
            if self.fail_silently:
                return False
            raise ValueError('Email From must match DEFAULT_FROM_EMAIL')
        original = email_message.extra_headers
        email_message.extra_headers = {
            key: value for key, value in (original or {}).items()
            if key.lower() not in ('message-id', 'x-novanest-origin')
        }
        email_message.extra_headers.update({
            'Message-ID': f'<novanest-website-{uuid4().hex}@novanestholding.com>',
            'X-NovaNest-Origin': 'website-backend',
        })
        try:
            return super()._send(email_message)
        finally:
            email_message.extra_headers = original
