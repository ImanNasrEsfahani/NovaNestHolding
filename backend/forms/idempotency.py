"""Shared, durable idempotency for the remaining public registration endpoints.

Use the optional Idempotency-Key UUID header. Validate business input first;
reserve the key and save the submission in one transaction; send notifications
only after that transaction ends. A replay never invokes the mail service.
The existing consultation and PNP body-key endpoints keep their own contracts.
"""
import hashlib
import json
from uuid import UUID

from django.core.files.uploadedfile import UploadedFile
from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction
from rest_framework.exceptions import APIException, ValidationError

from submission_audit.models import PublicFormIdempotencyRecord


class IdempotencyConflict(APIException):
    status_code = 409
    default_detail = 'This idempotency key belongs to different submission details.'
    default_code = 'idempotency_conflict'


class OriginalSubmissionRemoved(APIException):
    status_code = 410
    default_detail = 'The original submission is no longer available. Contact support.'
    default_code = 'original_submission_removed'


class OriginalSubmissionUnavailable(APIException):
    status_code = 503
    default_detail = 'The original submission reference is unavailable. Contact support.'
    default_code = 'original_submission_unavailable'


def _canonical(value):
    if isinstance(value, UploadedFile):
        # The filename alone is not sufficient: two CVs can share a filename.
        # Hash uploaded bytes without consuming the stream used by storage.
        offset = value.tell()
        try:
            value.seek(0)
            digest = hashlib.sha256()
            for chunk in value.chunks():
                digest.update(chunk)
        finally:
            value.seek(offset)
        return {'name': value.name, 'size': value.size, 'sha256': digest.hexdigest(),
                'content_type': value.content_type}
    if isinstance(value, dict):
        return {key: _canonical(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [_canonical(item) for item in value]
    return value


def fingerprint(payload, target=None):
    """Canonical validated data + routing target, including uploaded bytes."""
    encoded = json.dumps({'payload': _canonical(payload), 'target': target},
                         cls=DjangoJSONEncoder, sort_keys=True,
                         ensure_ascii=False, separators=(',', ':'))
    return hashlib.sha256(encoded.encode('utf-8')).hexdigest()


def save_once(request, model, payload, create, *, target=None):
    """Return (submission, created). Old, unkeyed clients retain old behavior.

    The database uniqueness constraint, not an in-process lock or a cache,
    serializes concurrent requests even across multiple backend workers.
    """
    raw = request.headers.get('Idempotency-Key')
    if raw is None:
        return create(), True
    try:
        key = UUID(raw)
        if key.version != 4 or str(key) != raw.lower():
            raise ValueError('Expected a canonical UUIDv4')
    except (ValueError, TypeError, AttributeError):
        raise ValidationError({'idempotency_key': ['Provide a valid UUIDv4 Idempotency-Key header.']})

    digest = fingerprint(payload, target)
    with transaction.atomic():
        record, created = PublicFormIdempotencyRecord.objects.get_or_create(
            form_key=model._meta.label_lower, key=key,
            defaults={'payload_digest': digest},
        )
        if not created:
            if record.payload_digest != digest:
                raise IdempotencyConflict()
            if record.record_id is None:
                raise OriginalSubmissionUnavailable()
            instance = model._default_manager.filter(pk=record.record_id).first()
            if instance is None:
                raise OriginalSubmissionRemoved()
            return instance, False
        instance = create()
        record.record_id = instance.pk
        record.save(update_fields=['record_id'])
    return instance, True


def notifications_accepted(instance):
    """Read existing per-role flags on a replay (including third recipients)."""
    fields = ('applicant_notified', 'visitor_notified', 'admin_notified',
              'partner_notified', 'mentor_notified')
    return all(getattr(instance, field) for field in fields if hasattr(instance, field))


def mark_replay(response, created):
    """Expose the same boolean receipt field for new submissions and replays."""
    response.data['already_processed'] = not created
    return response
