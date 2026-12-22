"""Reliable, independently retriable Contact Us notifications.

The company mailbox is compulsory even if the deployed environment still
contains the retired novanestventure.com address.
"""
import logging
from datetime import timezone as datetime_timezone

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.core.validators import validate_email

from .notification_lock import lock_notification
from .notification_service import admin_addresses, company_email, deliver_pending
from .email_service import render_standard_email

logger = logging.getLogger(__name__)


def build_contact_us_email(contact, role, recipients):
    """Render the existing common HTML/alternative with role-specific content."""
    reference = f'#{contact.pk}'
    if role == 'visitor':
        if contact.submission_language == 'fa':
            subject = 'نووانست هلدینگ | پیام شما دریافت شد'
            title = 'پیام شما دریافت شد'
            intro = f'{contact.name} عزیز، از تماس شما با نووانست هلدینگ سپاسگزاریم.'
            message = 'تیم ما در اولین فرصت با شما تماس خواهد گرفت.'
            rows = [('موضوع', contact.subject), ('پیام شما', contact.message)]
            note = 'این پیام به‌صورت خودکار برای تأیید دریافت درخواست شما ارسال شده است.'
            language = 'fa'
        else:
            subject = 'Thanks for contacting NovaNest Holding'
            title = 'We received your message'
            intro = f'Hello {contact.name}, thank you for contacting NovaNest Holding.'
            message = 'Our team will get back to you as soon as possible.'
            rows = [('Subject', contact.subject), ('Your message', contact.message)]
            note = 'This is an automated acknowledgement of your message.'
            language = 'en'
        reply_to = [settings.DEFAULT_FROM_EMAIL]
    elif role == 'admin':
        subject = f'[NovaNest Holding] New Contact Us message {reference}'
        title = 'New Contact Us message'
        intro = 'A visitor submitted the Contact Us form on the NovaNest Holding website.'
        message = ''
        date = contact.createdAt.astimezone(datetime_timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
        rows = [
            ('Submission ID', contact.pk),
            ('Name', contact.name),
            ('Email', contact.email),
            ('Phone number', contact.number),
            ('Subject', contact.subject),
            ('Message', contact.message),
            ('Submitted at', date),
            ('Source', 'Contact Us — About Us'),
        ]
        note = 'Internal notification. Please handle personal information confidentially.'
        language = 'en'
        reply_to = [contact.email]
    else:
        raise ValueError('Unknown Contact Us recipient role')

    plain, html = render_standard_email(
        title=title, intro=intro, message=message, rows=rows,
        note=note, language=language, preheader=subject,
    )
    email = EmailMultiAlternatives(
        subject=subject,
        body=plain,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=list(recipients),
        reply_to=reply_to,
    )
    email.attach_alternative(html, 'text/html')
    return email


def contact_admin_recipients():
    return admin_addresses(contact_legacy=True)


@lock_notification
def notify_contact_us(contact):
    """Attempt both roles independently, retrying only unsent messages.

    Provider acceptance is not final mailbox delivery; flags record acceptance.
    """
    deliveries = (
        ('visitor_notified', 'visitor', [contact.email]),
        ('admin_notified', 'admin', contact_admin_recipients()),
    )
    return deliver_pending(contact, deliveries, build_contact_us_email)
