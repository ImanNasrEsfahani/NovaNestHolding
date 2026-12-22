"""Reliable notifications for public Investor/Jobs/Mentor/Trainee/Profile forms.

Persist before sending. Notifications are independent and retriable by re-calling
notify_registration(instance, kind); previously accepted roles are skipped.
A provider acceptance is not a guarantee that an inbox received the message.
"""
import logging
import os
from datetime import timezone

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.core.validators import validate_email
from django.db.models.fields.files import FieldFile

from .email_service import render_standard_email
from .profile_mentor_recipients import profile_mentor_recipient

log = logging.getLogger(__name__)
NOTIFICATION_FIELD_NAMES = {'id', 'created_at', 'createdAt', 'updatedAt',
    'submission_language', 'applicant_notified', 'admin_notified', 'mentor_notified', 'notification_error'}

LABELS = {
    'firstName': 'First name', 'lastName': 'Last name', 'phoneNumber': 'Phone',
    'countryOfResidence': 'Country of residence', 'cityOfResidence': 'City of residence',
    'provinceOfResidence': 'Province of residence', 'companyName': 'Company',
    'investmentCeiling': 'Maximum investment', 'preferredAreas': 'Preferred investment areas',
    'howDidYouKnowUs': 'How applicant heard about us', 'website': 'Website',
    'linkedin': 'LinkedIn', 'instagram': 'Instagram', 'ExpertiesAreas': 'Expertise areas',
    'typeOfCollaboration': 'Collaboration type', 'fieldOfExpert': 'Field of expertise',
    'fieldOfExpertOther': 'Other expertise', 'tellUsAboutYourself': 'About applicant',
    'educationLevel': 'Education level', 'educationField': 'Education field',
    'workHistorySummary': 'Work history', 'birthDate': 'Birth date', 'cvFile': 'CV file',
    'briefIntroduction': 'Introduction', 'message': 'Message', 'subject': 'Subject',
    'profileSlug': 'Contacted profile slug',
    'your_position': 'Position', 'type_of_contract': 'Contract type',
    'uni': 'University', 'your_first_name': 'First name',
    'your_last_name': 'Last name', 'phone_number': 'Phone',
    'your_field_of_study': 'Field of study', 'your_subfield': 'Specialization',
    'langLevel': 'Language proficiency',
}


def registration_rows(instance):
    """Read every persisted public column, including future model field additions."""
    rows = [('Reference', f'#{instance.pk}')]
    if hasattr(instance, 'created_at'):
        moment = instance.created_at
    else:
        moment = getattr(instance, 'createdAt', None)
    if moment:
        rows.append(('Submitted at (UTC)', moment.astimezone(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')))
    for field in instance._meta.concrete_fields:
        if field.name in NOTIFICATION_FIELD_NAMES:
            continue
        value = getattr(instance, field.name)
        if isinstance(value, FieldFile):
            value = value.name or ''
        elif value is None:
            value = ''
        rows.append((LABELS.get(field.name, field.verbose_name.title()), str(value)))
    return rows


def admin_recipients():
    """The current company inbox is mandatory for ALL public registrations."""
    recipients = ['info@novanestholding.com']
    for extra in os.getenv('REGISTRATION_ADMIN_EMAILS', '').split(','):
        address = extra.strip()
        if not address or address.lower().endswith('@novanestventure.com'):
            continue
        try:
            validate_email(address)
        except Exception:
            log.warning('Skipping invalid additional registration admin recipient')
            continue
        if address.lower() not in [item.lower() for item in recipients]:
            recipients.append(address)
    return recipients



# Investor emails use the same approved NovaNest HTML template, but their
# applicant/admin copy is deliberately distinct, short, and locale-aware.
INVESTOR_FA_LABELS = {
    'Reference': 'شماره پیگیری',
    'Submitted at (UTC)': 'زمان ثبت (UTC)',
    'First name': 'نام',
    'Last name': 'نام خانوادگی',
    'Email': 'ایمیل',
    'Phone': 'شماره تماس',
    'Birth date': 'تاریخ تولد',
    'Country of residence': 'کشور محل اقامت',
    'Province of residence': 'استان محل اقامت',
    'Company': 'نام شرکت',
    'Maximum investment': 'سقف سرمایه‌گذاری',
    'Preferred investment areas': 'حوزه‌های مورد علاقه برای سرمایه‌گذاری',
    'How applicant heard about us': 'نحوه آشنایی با ما',
}


def investor_email_content(instance, role, kind='Investor Registration'):
    """Return concise role-specific wording and every nonempty saved input."""
    if role not in ('admin', 'applicant'):
        raise ValueError('Unknown registration email role')
    entrepreneur = kind == 'Entrepreneur Registration'
    noun = 'entrepreneur' if entrepreneur else 'investor'
    noun_fa = 'کارآفرین' if entrepreneur else 'سرمایه‌گذار'
    reference = f'#{instance.pk}'
    language = 'fa' if instance.submission_language == 'fa' else 'en'
    fa = language == 'fa'
    full_name = f'{instance.firstName} {instance.lastName}'.strip()
    rows = [
        (INVESTOR_FA_LABELS.get(label, label) if fa else label, value)
        for label, value in registration_rows(instance)
        if str(value).strip()
    ]
    if role == 'admin':
        if fa:
            subject = f'[NovaNest Holding] درخواست جدید ثبت {noun_fa} {reference}'
            title = f'ثبت‌نام جدید {noun_fa}'
            intro = f'یک ثبت‌نام {noun_fa} دریافت شد. مشخصات ثبت‌شده در ادامه آمده است.'
            note = 'فقط برای بررسی داخلی.'
        else:
            subject = f'[NovaNest Holding] New {noun} registration {reference}'
            title = f'New {noun} registration'
            intro = f'A new {noun} registration was received. Submitted details follow.'
            note = 'For internal review only.'
        reply_to = [instance.email]
    else:
        if fa:
            subject = f'نووانست هلدینگ | تأیید دریافت ثبت‌نام {noun_fa} {reference}'
            title = f'ثبت‌نام {noun_fa} دریافت شد'
            intro = f'{full_name} گرامی، درخواست شما با شماره پیگیری {reference} ثبت شد و بررسی خواهد شد.'
            note = 'این پیام صرفاً تأیید دریافت درخواست است و به معنی تأیید نهایی نیست.'
        else:
            subject = f'NovaNest Holding | {noun.capitalize()} registration received {reference}'
            title = f'{noun.capitalize()} registration received'
            intro = f'Dear {full_name}, we received your registration ({reference}) and will review it.'
            note = 'This confirms receipt only, not approval.'
        reply_to = ['info@novanestholding.com']
    return subject, title, intro, note, language, reply_to, rows


def build_registration_email(instance, kind, role, recipients):
    reference = f'#{instance.pk}'
    first = (getattr(instance, 'your_first_name', '') or getattr(instance, 'firstName', '')).strip()
    if role == 'admin':
        subject = f'[NovaNest Holding] New {kind} {reference}'
        title = f'New {kind}'
        intro = 'A new submission has been saved in the NovaNest Holding database. All recorded form fields are listed below.'
        note = 'For internal review. Handle personal data and attached CVs confidentially.'
        language = 'en'
        reply_to = [instance.email]
    elif role == 'mentor' and kind == 'Profile contact inquiry':
        mentor = profile_mentor_recipient(instance.profileSlug)
        if mentor is None:
            raise ValueError('Profile contact has no configured mentor email')
        mentor_name, _ = mentor
        language = 'fa' if instance.submission_language == 'fa' else 'en'
        full_name = f'{instance.firstName} {instance.lastName}'.strip()
        if language == 'fa':
            subject = f'[NovaNest Holding] پیام جدید پروفایل {mentor_name} {reference}'
            title = 'پیام جدید از صفحه پروفایل شما'
            intro = f'یک پیام جدید از طرف {full_name} برای {mentor_name} ثبت شده است. اطلاعات فرستنده و پیام در ادامه آمده است.'
            note = 'برای پاسخ مستقیم به متقاضی، روی Reply بزنید.'
        else:
            subject = f'[NovaNest Holding] New profile message for {mentor_name} {reference}'
            title = 'New message from your NovaNest profile'
            intro = f'{full_name} has sent you a message through your NovaNest profile. Their contact details and message follow.'
            note = 'Use Reply to respond directly to the sender.'
        reply_to = [instance.email]
    elif instance.submission_language == 'fa':
        subject = f'نووانست هلدینگ | دریافت درخواست {reference}'
        title = 'درخواست شما دریافت شد'
        intro = f'{first} عزیز، درخواست شما با شماره پیگیری {reference} ثبت شده و در انتظار بررسی است.'
        note = 'این پیام صرفاً تأیید دریافت اطلاعات است و به معنی تأیید یا پذیرش نهایی نیست.'
        language = 'fa'
        reply_to = ['info@novanestholding.com']
    else:
        subject = f'[NovaNest Holding] Your {kind} was received {reference}'
        title = 'We received your submission'
        intro = f'Dear {first}, we have recorded your {kind} submission as {reference}. Our team will review it.'
        note = 'This confirms receipt only, not acceptance or an appointment booking.'
        language = 'en'
        reply_to = ['info@novanestholding.com']
    # Investor and Entrepreneur registrations share localized, role-specific copy.
    # Other public forms retain their existing email content and recipients.
    if kind in ('Investor Registration', 'Entrepreneur Registration'):
        subject, title, intro, note, language, reply_to, rows = investor_email_content(instance, role, kind)
    else:
        rows = registration_rows(instance)
    plain, html = render_standard_email(title=title, intro=intro, rows=rows,
                                       note=note, language=language, preheader=subject)
    mail = EmailMultiAlternatives(subject=subject, body=plain,
                                  from_email=settings.DEFAULT_FROM_EMAIL, to=recipients,
                                  reply_to=reply_to)
    mail.attach_alternative(html, 'text/html')
    # A CV submitted by a job/trainee applicant is stored privately in media
    # and attached to the *admin* notification only, never to public previews.
    cv_file = getattr(instance, 'cvFile', None)
    if role == 'admin' and cv_file and cv_file.name:
        try:
            cv_file.open('rb')
            try:
                mail.attach(os.path.basename(cv_file.name), cv_file.read(), 'application/octet-stream')
            finally:
                cv_file.close()
        except Exception:
            log.exception('Unable to attach CV to %s notification %s', kind, reference)
            raise
    return mail


def notify_registration(instance, kind):
    if kind in ('Entrepreneur Registration', 'Join Our Team application',
                'Mentor registration', 'Trainee registration',
                'Profile contact inquiry', 'Work With Us application'):
        # Serialize initial sends and retries; refresh flags under the row lock.
        # The API has already persisted the submission before entering this block.
        from django.db import transaction
        with transaction.atomic():
            current = type(instance).objects.select_for_update().get(pk=instance.pk)
            if kind == 'Entrepreneur Registration' and current.createdAt is None:
                return False  # Historical records must never trigger mail.
            result = _notify_registration(current, kind)
            instance.refresh_from_db()
            return result
    return _notify_registration(instance, kind)


def _notify_registration(instance, kind):
    try:
        administrators = admin_recipients()
    except Exception:
        log.exception('Invalid REGISTRATION_ADMIN_EMAILS for %s %s', kind, instance.pk)
        administrators = []
    failed = []
    tasks = [
        ('admin_notified', 'admin', administrators),
        ('applicant_notified', 'applicant', [instance.email]),
    ]
    if kind == 'Profile contact inquiry':
        # Destination is read from a server-owned allowlist, never form input.
        mentor = profile_mentor_recipient(instance.profileSlug)
        tasks.append(('mentor_notified', 'mentor', [mentor[1]] if mentor else []))
    for column, role, addresses in tasks:
        if getattr(instance, column):
            continue
        try:
            if not addresses:
                raise ValueError('No destination for registration notification')
            count = build_registration_email(instance, kind, role, addresses).send(fail_silently=False)
            if count != 1:
                raise RuntimeError('Provider did not accept the registration email')
            setattr(instance, column, True)
            instance.save(update_fields=[column])
        except Exception:
            log.exception('%s %s: %s email failed', kind, instance.pk, role)
            failed.append(column)
    instance.notification_error = ','.join(failed)
    instance.save(update_fields=['notification_error'])
    return not failed
