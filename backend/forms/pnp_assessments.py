"""Direct PNP eligibility requests: two independent branded notifications.

This is intentionally separate from affiliate applications and legacy service
consultations. A client cannot select a recipient or affiliate partner.
"""
import hashlib
import json
import logging
from datetime import timezone as datetime_timezone

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.db import transaction
from rest_framework import serializers, status
from rest_framework.parsers import JSONParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .throttles import PublicFormThrottle
from rest_framework.views import APIView

from .affiliate_applications import AffiliateApplicationSerializer, FA_VALUES
from .email_service import render_standard_email
from .models import PnpAssessment

logger = logging.getLogger(__name__)
COMPANY_EMAIL = 'info@novanestholding.com'


class PnpAssessmentSerializer(AffiliateApplicationSerializer):
    """Use the reviewed affiliate field contract without its routing logic."""
    idempotency_key = serializers.UUIDField(write_only=True)


def assessment_rows(assessment, language):
    def choice(field):
        value = getattr(assessment, f'get_{field}_display')()
        return FA_VALUES.get(value, value) if language == 'fa' else value

    def yes_no(value):
        return ('بله' if value else 'خیر') if language == 'fa' else ('Yes' if value else 'No')

    submitted = assessment.created_at.astimezone(datetime_timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
    # Only translate fixed choice labels, not the applicant's free text.
    entries = [
        ('Reference', 'شماره پیگیری', f'#PNP-{assessment.pk}'),
        ('Service', 'نوع خدمت', 'Entrepreneur PNP' if language == 'en' else 'برنامه کارآفرینی استانی کانادا (PNP)'),
        ('Full name', 'نام و نام خانوادگی', assessment.full_name),
        ('Phone', 'شماره تماس', assessment.phone_number),
        ('Email', 'ایمیل', assessment.email),
        ('Position', 'سمت شغلی', choice('position')),
        ('Years of professional experience', 'سابقه حرفه‌ای', choice('years_of_experience')),
        ('Industry / field of work', 'صنعت یا حوزه فعالیت', assessment.industry_field),
        ('Education', 'تحصیلات', choice('education_degree')),
        ('Language proficiency', 'سطح مهارت زبان', choice('language_level')),
        ('Provable assets (USD)', 'دارایی قابل اثبات (دلار آمریکا)', choice('assets_range')),
        ('Previously traveled to Canada', 'سابقه سفر به کانادا', yes_no(assessment.traveled_to_canada)),
        ('Canadian visa previously rejected', 'سابقه رد درخواست ویزای کانادا', yes_no(assessment.visa_rejected)),
        ('Source', 'صفحه ثبت درخواست', f'/{assessment.submission_language}/pnp'),
        ('Submitted at', 'زمان ثبت (UTC)', submitted),
    ]
    return [(fa if language == 'fa' else en, value) for en, fa, value in entries]


def build_assessment_email(assessment, role):
    reference = f'#PNP-{assessment.pk}'
    if role == 'admin':
        language = 'en'
        subject = f'[NovaNest Holding] New Entrepreneur PNP eligibility assessment {reference}'
        title = 'New Entrepreneur PNP assessment request'
        intro = 'A prospective client submitted a direct eligibility assessment request on the NovaNest Holding website. Review the information below and contact the applicant regarding the next steps.'
        note = 'For authorized internal review only. Handle applicant information confidentially. The responses are self-reported and do not establish immigration eligibility.'
        recipient, reply_to = COMPANY_EMAIL, assessment.email
    elif role == 'applicant':
        language = assessment.submission_language
        recipient, reply_to = assessment.email, COMPANY_EMAIL
        if language == 'fa':
            subject = f'نووانست هلدینگ | دریافت درخواست ارزیابی کارآفرینی استانی {reference}'
            title = 'درخواست ارزیابی شرایط شما دریافت شد'
            intro = f'{assessment.full_name} عزیز، از اعتماد شما به نووانست هلدینگ سپاسگزاریم. درخواست ارزیابی اولیه شرایط شما برای برنامه کارآفرینی استانی کانادا با شماره پیگیری {reference} ثبت شد. تیم ما اطلاعات زیر را بررسی می‌کند و برای مراحل بعدی با شما تماس خواهد گرفت.'
            note = 'این ایمیل صرفاً تأیید دریافت درخواست است و به معنای احراز شرایط مهاجرتی، پذیرش یا رزرو قطعی زمان مشاوره نیست. برای پیگیری می‌توانید به همین ایمیل پاسخ دهید.'
        else:
            subject = f'[NovaNest Holding] Your Entrepreneur PNP assessment request was received {reference}'
            title = 'We received your eligibility assessment request'
            intro = f'Dear {assessment.full_name}, thank you for choosing NovaNest Holding. Your request for an initial Entrepreneur PNP eligibility assessment has been registered as {reference}. Our team will review the information below and contact you regarding the next steps.'
            note = 'This email confirms receipt only. It does not establish immigration eligibility, final approval or a confirmed consultation appointment. You may reply to this email to follow up.'
    else:
        raise ValueError('Unknown PNP assessment email role')

    plain, html = render_standard_email(
        title=title, intro=intro, rows=assessment_rows(assessment, language),
        note=note, language=language, preheader=subject,
    )
    email = EmailMultiAlternatives(
        subject=subject, body=plain, from_email=settings.DEFAULT_FROM_EMAIL,
        to=[recipient], reply_to=[reply_to],
    )
    email.attach_alternative(html, 'text/html')
    return email


def notify_assessment(assessment):
    """Serialize admin retries and send only roles not accepted previously."""
    for field, role in (('applicant_notified', 'applicant'), ('admin_notified', 'admin')):
        # A separate lock/transaction per role preserves the other delivery flag.
        with transaction.atomic():
            current = PnpAssessment.objects.select_for_update().get(pk=assessment.pk)
            if getattr(current, field):
                continue
            try:
                if build_assessment_email(current, role).send(fail_silently=False) != 1:
                    raise RuntimeError('Email provider did not accept PNP notification')
            except Exception:
                logger.exception('PNP assessment %s: %s notification failed', current.pk, role)
            else:
                setattr(current, field, True)
            current.notification_error = ','.join(name for name in ('applicant_notified', 'admin_notified') if not getattr(current, name))
            current.save(update_fields=[field, 'notification_error'])
    assessment.refresh_from_db()
    return assessment.applicant_notified and assessment.admin_notified


class PnpAssessmentThrottle(PublicFormThrottle):
    scope = 'pnp_assessment'


def assessment_response(assessment, duplicate=False):
    delivered = assessment.applicant_notified and assessment.admin_notified
    # Report persistence separately from notification acceptance. Replays
    # acknowledge the original request without implying that mail was resent.
    if assessment.submission_language == 'fa':
        if duplicate:
            message = ('درخواست ارزیابی PNP قبلاً ثبت شده است؛ ایمیل تکراری ارسال نشد.'
                       if delivered else
                       'درخواست ارزیابی PNP قبلاً ثبت شده است؛ برخی ایمیل‌ها همچنان در انتظار ارسال هستند. دوباره ثبت نکنید.')
        else:
            message = ('درخواست ارزیابی PNP ثبت شد و هر دو ایمیل پذیرفته شدند.'
                       if delivered else
                       'درخواست ارزیابی PNP ثبت شد؛ ارسال برخی ایمیل‌ها در انتظار است. دوباره ثبت نکنید.')
    elif duplicate:
        message = ('PNP assessment was already saved; no duplicate emails were sent.'
                   if delivered else
                   'PNP assessment was already saved; some notifications are still pending. Do not resubmit.')
    else:
        message = ('PNP assessment saved and both notifications accepted.'
                   if delivered else
                   'PNP assessment saved; some notifications are pending. Do not resubmit.')
    return Response({
        'reference': assessment.pk,
        'notifications_sent': delivered,
        'already_processed': duplicate,
        'message': message,
    }, status=status.HTTP_201_CREATED if delivered else status.HTTP_202_ACCEPTED)


class PnpAssessmentView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [PnpAssessmentThrottle]
    parser_classes = [JSONParser]
    http_method_names = ['post', 'options']

    def post(self, request):
        serializer = PnpAssessmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        fields = dict(serializer.validated_data)
        key = fields.pop('idempotency_key')
        fields['submission_language'] = fields.pop('language', 'en')
        digest = hashlib.sha256(json.dumps(fields, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest()
        # The record itself reserves the unique UUID; public retries never send mail.
        assessment, created = PnpAssessment.objects.get_or_create(
            idempotency_key=key, defaults={**fields, 'payload_digest': digest},
        )
        if not created:
            if assessment.payload_digest != digest:
                return Response({'idempotency_key': ['This key belongs to a different assessment.']}, status=status.HTTP_409_CONFLICT)
            return assessment_response(assessment, duplicate=True)
        notify_assessment(assessment)
        return assessment_response(assessment)
