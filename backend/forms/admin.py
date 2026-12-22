from django.contrib import admin
from django.db import transaction
from .models import InvestorRegistration, StartUpsForm, PartnerMembership, ContactUs, AffiliateApplication, AffiliateInquiry, ConsultationRequest
from .models import PnpAssessment, Entrepreneur
from .models import (JoinOurTeamApplication, MentorRegistration, TraineeRegistration,
                     ProfileContact, WorkWithUsRegistration)
from .pnp_assessments import notify_assessment
from .affiliate_applications import notify_application
from .affiliate_inquiries import notify_inquiry
from .contact_us_notifications import notify_contact_us
from .startup_validation_notifications import notify_startup_validation
from .consultation_requests import notify_consultation
from .partner_membership_notifications import notify_partner_membership
from .registration_notifications import notify_registration


@admin.register(InvestorRegistration)
class InvestorRegistrationAdmin(admin.ModelAdmin):
    """Review investor submissions and retry only emails not yet accepted."""
    list_display = ('id', 'createdAt', 'firstName', 'lastName', 'email',
                    'applicant_notified', 'admin_notified')
    list_filter = ('submission_language', 'applicant_notified', 'admin_notified', 'createdAt')
    search_fields = ('firstName', 'lastName', 'email', 'phoneNumber', 'companyName')
    readonly_fields = [field.name for field in InvestorRegistration._meta.fields]
    actions = ['retry_pending_emails']

    def has_add_permission(self, request):
        return False

    @admin.action(description='Retry only pending Investor Registration emails')
    def retry_pending_emails(self, request, queryset):
        complete = sum(1 for entry in queryset if notify_registration(entry, 'Investor Registration'))
        self.message_user(request,
            f'Both emails accepted for {complete} of {queryset.count()} selected investor registrations.')


@admin.register(PartnerMembership)
class PartnerMembershipAdmin(admin.ModelAdmin):
    """Public Affiliate Registration only; not partner-specific Apply forms."""
    list_display = ('id', 'createdAt', 'firstName', 'lastName', 'email',
                    'applicant_notified', 'admin_notified')
    list_filter = ('submission_language', 'applicant_notified', 'admin_notified', 'createdAt')
    search_fields = ('firstName', 'lastName', 'email', 'phoneNumber', 'companyName')
    readonly_fields = [field.name for field in PartnerMembership._meta.fields]
    actions = ['retry_pending_emails']

    def has_add_permission(self, request):
        return False

    @admin.action(description='Retry only pending public Affiliate Registration emails')
    def retry_pending_emails(self, request, queryset):
        complete = sum(1 for entry in queryset if notify_partner_membership(entry))
        self.message_user(request,
            f'Both emails accepted for {complete} of {queryset.count()} selected affiliate registrations.')


@admin.register(StartUpsForm)
class StartUpsFormAdmin(admin.ModelAdmin):
    list_display = ('id', 'createdAt', 'firstName', 'lastName', 'email', 'productName',
                    'submission_language', 'applicant_notified', 'admin_notified')
    list_filter = ('submission_language', 'applicant_notified', 'admin_notified', 'createdAt')
    search_fields = ('firstName', 'lastName', 'email', 'productName')
    readonly_fields = [field.name for field in StartUpsForm._meta.fields]
    actions = ['retry_failed_startup_emails']

    def has_add_permission(self, request):
        return False

    @admin.action(description='Retry only failed Startup Validation email notifications')
    def retry_failed_startup_emails(self, request, queryset):
        completed = sum(1 for startup in queryset if notify_startup_validation(startup))
        self.message_user(request,
            f'Both notifications accepted for {completed} of {queryset.count()} selected startup applications.')


@admin.register(ContactUs)
class ContactUsAdmin(admin.ModelAdmin):
    list_display = ('id', 'createdAt', 'name', 'email', 'number',
                    'visitor_notified', 'admin_notified')
    list_filter = ('visitor_notified', 'admin_notified', 'createdAt')
    search_fields = ('name', 'email', 'number', 'subject', 'message')
    readonly_fields = [field.name for field in ContactUs._meta.fields]
    actions = ['retry_failed_contact_emails']

    def has_add_permission(self, request):
        return False

    @admin.action(description='Retry unsent Contact Us emails only')
    def retry_failed_contact_emails(self, request, queryset):
        complete = sum(1 for contact in queryset if notify_contact_us(contact))
        self.message_user(
            request, f'Both email notifications complete for {complete} of {queryset.count()} selected contacts.'
        )


@admin.register(AffiliateApplication)
class AffiliateApplicationAdmin(admin.ModelAdmin):
    list_display = ('id', 'created_at', 'affiliate_slug', 'full_name', 'email',
                    'admin_notified', 'partner_notified', 'applicant_notified')
    list_filter = ('affiliate_slug', 'admin_notified', 'partner_notified',
                   'applicant_notified', 'created_at')
    search_fields = ('full_name', 'email', 'affiliate_slug')
    readonly_fields = [field.name for field in AffiliateApplication._meta.fields]
    actions = ['retry_failed_notifications']

    def has_add_permission(self, request):
        return False

    @admin.action(description='Retry unsent email notifications')
    def retry_failed_notifications(self, request, queryset):
        delivered = 0
        for application in queryset:
            if notify_application(application):
                delivered += 1
        self.message_user(request, f'Email delivery complete for {delivered} of {queryset.count()} selected applications.')


@admin.register(AffiliateInquiry)
class AffiliateInquiryAdmin(admin.ModelAdmin):
    list_display = ('id', 'created_at', 'affiliate_slug', 'first_name', 'last_name',
                    'email', 'admin_notified', 'partner_notified', 'applicant_notified')
    list_filter = ('affiliate_slug', 'admin_notified', 'partner_notified',
                   'applicant_notified', 'created_at')
    search_fields = ('full_name', 'email', 'affiliate_slug')
    readonly_fields = [field.name for field in AffiliateInquiry._meta.fields]
    actions = ['retry_failed_inquiry_notifications']

    def has_add_permission(self, request):
        return False

    @admin.action(description='Retry unsent affiliate inquiry notifications')
    def retry_failed_inquiry_notifications(self, request, queryset):
        complete = 0
        for inquiry in queryset:
            if notify_inquiry(inquiry):
                complete += 1
        self.message_user(
            request,
            f'Email delivery complete for {complete} of {queryset.count()} selected inquiries.'
        )


@admin.register(ConsultationRequest)
class ConsultationRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'created_at', 'service', 'first_name', 'last_name', 'email',
                    'visitor_notified', 'admin_notified')
    list_filter = ('service', 'submission_language', 'visitor_notified', 'admin_notified', 'created_at')
    search_fields = ('first_name', 'last_name', 'email', 'phone_number')
    readonly_fields = [field.name for field in ConsultationRequest._meta.fields]
    actions = ['retry_pending_emails']

    def has_add_permission(self, request):
        return False

    @admin.action(description='Retry only unsent consultation email notifications')
    def retry_pending_emails(self, request, queryset):
        complete = sum(1 for item in queryset if notify_consultation(item))
        self.message_user(request, f'All emails accepted for {complete} of {queryset.count()} selected consultation requests.')


@admin.register(PnpAssessment)
class PnpAssessmentAdmin(admin.ModelAdmin):
    list_display = ('id', 'created_at', 'full_name', 'email', 'position',
                    'submission_language', 'applicant_notified', 'admin_notified')
    list_filter = ('submission_language', 'position', 'applicant_notified', 'admin_notified', 'created_at')
    search_fields = ('full_name', 'email', 'phone_number')
    readonly_fields = [field.name for field in PnpAssessment._meta.fields]
    exclude = ('idempotency_key', 'payload_digest')
    actions = ['retry_pending_emails']

    def has_add_permission(self, request):
        return False

    @admin.action(description='Retry only unsent PNP assessment emails')
    def retry_pending_emails(self, request, queryset):
        if not self.has_change_permission(request):
            return
        complete = sum(1 for item in queryset if notify_assessment(item))
        self.message_user(request, f'Both emails accepted for {complete} of {queryset.count()} selected PNP assessments.')


@admin.register(Entrepreneur)
class EntrepreneurAdmin(admin.ModelAdmin):
    list_display = ('id', 'createdAt', 'firstName', 'lastName', 'email',
                    'submission_language', 'applicant_notified', 'admin_notified')
    list_filter = ('submission_language', 'applicant_notified', 'admin_notified', 'createdAt')
    search_fields = ('firstName', 'lastName', 'email', 'companyName')
    readonly_fields = [field.name for field in Entrepreneur._meta.fields]
    actions = ['retry_pending_emails']

    def has_add_permission(self, request):
        return False

    @admin.action(description='Retry pending Entrepreneur Registration emails (new records only)')
    def retry_pending_emails(self, request, queryset):
        if not self.has_change_permission(request):
            return
        eligible = queryset.filter(createdAt__isnull=False)
        skipped = queryset.count() - eligible.count()
        complete = sum(1 for entry in eligible if notify_registration(entry, 'Entrepreneur Registration'))
        self.message_user(request, f'Both emails accepted for {complete} of {eligible.count()} eligible registrations; {skipped} historical records skipped.')


class PublicRegistrationAdmin(admin.ModelAdmin):
    """Inspect saved submissions and retry only outstanding notification roles."""
    name_fields = ('firstName', 'lastName')
    phone_field = 'phoneNumber'
    notification_fields = ('applicant_notified', 'admin_notified')
    email_kind = None
    ordering = ('-created_at', '-pk')
    actions = ['retry_pending_emails']

    def get_list_display(self, request):
        return ('id', 'created_at', *self.name_fields, 'email',
                'submission_language', *self.notification_fields, 'notification_error')

    def get_list_filter(self, request):
        return ('submission_language', *self.notification_fields, 'created_at')

    def get_search_fields(self, request):
        return (*self.name_fields, 'email', self.phone_field, '=id')

    def get_readonly_fields(self, request, obj=None):
        return tuple(field.name for field in self.model._meta.fields)

    def has_add_permission(self, request):
        return False

    @admin.action(permissions=['change'], description='Retry pending email notifications only')
    def retry_pending_emails(self, request, queryset):
        if not self.has_change_permission(request):
            return
        complete = pending = skipped = 0
        for pk in queryset.values_list('pk', flat=True).iterator():
            # Refresh under a row lock so concurrent admin retries cannot use
            # stale notification flags. The existing service owns mail routing.
            with transaction.atomic():
                entry = self.model.objects.select_for_update().filter(pk=pk).first()
                if entry is None or not self.has_change_permission(request, entry):
                    skipped += 1
                    continue
                if all(getattr(entry, field) for field in self.notification_fields):
                    skipped += 1
                    continue
                if notify_registration(entry, self.email_kind):
                    complete += 1
                else:
                    pending += 1
        self.message_user(request, f'Notifications complete: {complete}; still pending: {pending}; skipped: {skipped}.')


@admin.register(JoinOurTeamApplication)
class JoinOurTeamApplicationAdmin(PublicRegistrationAdmin):
    email_kind = 'Join Our Team application'


@admin.register(MentorRegistration)
class MentorRegistrationAdmin(PublicRegistrationAdmin):
    email_kind = 'Mentor registration'


@admin.register(TraineeRegistration)
class TraineeRegistrationAdmin(PublicRegistrationAdmin):
    email_kind = 'Trainee registration'


@admin.register(ProfileContact)
class ProfileContactAdmin(PublicRegistrationAdmin):
    email_kind = 'Profile contact inquiry'
    notification_fields = (*PublicRegistrationAdmin.notification_fields, 'mentor_notified')

    def get_list_display(self, request):
        return (*super().get_list_display(request), 'profileSlug')

    def get_search_fields(self, request):
        return (*super().get_search_fields(request), 'profileSlug', 'subject')


@admin.register(WorkWithUsRegistration)
class WorkWithUsRegistrationAdmin(PublicRegistrationAdmin):
    email_kind = 'Work With Us application'
    name_fields = ('your_first_name', 'your_last_name')
    phone_field = 'phone_number'
