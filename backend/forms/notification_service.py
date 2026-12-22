"""Shared delivery policy for persisted public form notifications."""
import logging
import os
from django.conf import settings
from django.core.validators import validate_email
from django.core.exceptions import ValidationError

logger = logging.getLogger(__name__)


def company_email():
    return settings.COMPANY_NOTIFICATION_EMAIL


def admin_addresses(*legacy_env, contact_legacy=False):
    """Always include the company inbox; preserve scoped legacy extras."""
    primary = company_email()
    validate_email(primary)
    if primary.lower().endswith('@novanestventure.com'):
        raise ValueError('Retired company domain')
    candidates = [primary, *os.getenv('NOTIFICATION_ADMIN_EMAILS', '').split(',')]
    for name in legacy_env:
        candidates.extend(os.getenv(name, '').split(','))
    if contact_legacy:
        candidates.extend(getattr(settings, 'MAILGUN_ADMIN_RECIPIENTS', []) or [])
    result = []
    seen = set()
    for raw in candidates:
        address = str(raw).strip()
        if not address or address.lower().endswith('@novanestventure.com'):
            continue
        try:
            validate_email(address)
        except ValidationError:
            logger.warning('Ignoring invalid notification administrator address')
            continue
        if address.lower() not in seen:
            result.append(address)
            seen.add(address.lower())
    return result


def deliver_pending(instance, tasks, build):
    """Caller holds a database row lock. Each task is (flag, *builder_args)."""
    failed = []
    for flag, *args in tasks:
        if getattr(instance, flag):
            continue
        try:
            message = build(instance, *args)
            if not message.recipients() or not all(message.recipients()):
                raise ValueError('Missing notification recipient')
            if message.send(fail_silently=False) != 1:
                raise RuntimeError('Mail provider did not accept notification')
        except Exception:
            logger.exception('%s %s: %s notification failed', type(instance).__name__, instance.pk, flag)
            failed.append(flag)
        else:
            setattr(instance, flag, True)
            instance.save(update_fields=[flag])
    instance.notification_error = ','.join(failed)
    instance.save(update_fields=['notification_error'])
    return not failed
