from django.shortcuts import render
from rest_framework.generics import CreateAPIView
from rest_framework.views import APIView
from django.middleware.csrf import get_token
from rest_framework.response import Response
from rest_framework.parsers import FormParser,MultiPartParser
from .throttles import PublicFormThrottle, StartupValidationThrottle, ContactUsThrottle
from rest_framework import status
from .models import StartUpsForm,ContactUs,PartnerMembership,InvestorRegistration, Entrepreneur
from .serializers import StartupFormSerializer,ContactUsSerializer,PartnerMembershipSerializer,InvestorRegistrationSerializer, EntrepreneurSerializer
from .partner_membership_notifications import notify_partner_membership
from .registration_notifications import notify_registration
from .contact_us_notifications import notify_contact_us
from .startup_validation_notifications import notify_startup_validation
from .idempotency import save_once, notifications_accepted, mark_replay
# Preserve the shared anonymous quota of the existing registration routes.
class RegistrationThrottle(PublicFormThrottle):
    scope = 'anon'

# Create your views here.

class StartUpsFormView(CreateAPIView):
    queryset = StartUpsForm.objects.all()
    serializer_class = StartupFormSerializer
    throttle_classes = [StartupValidationThrottle]
    parser_classes = [FormParser, MultiPartParser]
    http_method_names = ['post']

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        startup, created = save_once(request, StartUpsForm, serializer.validated_data, serializer.save)
        if created:
            notify_startup_validation(startup)
        accepted = notifications_accepted(startup)
        return mark_replay(Response({
            'reference': startup.pk,
            'notifications_sent': accepted,
            'message': ('Startup application saved; both email notifications accepted.'
                        if accepted else 'Startup application saved; email delivery pending. Do not resubmit.'),
        }, status=status.HTTP_201_CREATED if accepted else status.HTTP_202_ACCEPTED), created)

class ContactUsView(CreateAPIView):
    queryset = ContactUs.objects.all()
    serializer_class = ContactUsSerializer
    throttle_classes = [ContactUsThrottle]
    http_method_names = ['post']

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contact, created = save_once(request, ContactUs, serializer.validated_data, serializer.save)
        if created:
            notify_contact_us(contact)
        delivered = notifications_accepted(contact)
        return mark_replay(Response({
            'reference': contact.pk,
            'notifications_sent': delivered,
            'message': ('Message received. Both notifications sent.' if delivered
                        else 'Message saved. Email notifications pending; do not resubmit.'),
        }, status=status.HTTP_201_CREATED if delivered else status.HTTP_202_ACCEPTED), created)

class PartnerMembershipView(CreateAPIView):
    """The public Affiliate Registration endpoint (not partner-specific Apply)."""
    queryset = PartnerMembership.objects.all()
    throttle_classes = [RegistrationThrottle]
    serializer_class = PartnerMembershipSerializer
    parser_classes = [FormParser, MultiPartParser]
    http_method_names = ['post']

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        entry, created = save_once(request, PartnerMembership, serializer.validated_data, serializer.save)
        delivered = notify_partner_membership(entry) if created else notifications_accepted(entry)
        return mark_replay(Response({
            'reference': entry.pk,
            'notifications_sent': delivered,
            'message': ('Affiliate registration saved and notifications accepted.'
                        if delivered else
                        'Affiliate registration saved; email notifications pending. Do not resubmit.'),
        }, status=status.HTTP_201_CREATED if delivered else status.HTTP_202_ACCEPTED), created)

class InvestorRegistrationView(CreateAPIView):
    """Persist investor data and independently track the two email roles."""
    queryset = InvestorRegistration.objects.all()
    throttle_classes = [RegistrationThrottle]
    serializer_class = InvestorRegistrationSerializer
    parser_classes = [FormParser, MultiPartParser]
    http_method_names = ['post']

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        entry, created = save_once(request, InvestorRegistration, serializer.validated_data, serializer.save)
        delivered = notify_registration(entry, 'Investor Registration') if created else notifications_accepted(entry)
        return mark_replay(Response({
            'reference': entry.pk,
            'notifications_sent': delivered,
            'message': ('Investor registration saved.' if delivered else
                        'Investor registration saved; some notifications pending. Do not resubmit.'),
        }, status=status.HTTP_201_CREATED if delivered else status.HTTP_202_ACCEPTED), created)

class EntrepreneurView(CreateAPIView):
    queryset = Entrepreneur.objects.all()
    serializer_class = EntrepreneurSerializer
    throttle_classes = [RegistrationThrottle]
    http_method_names = ['post', 'options']

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        entry, created = save_once(request, Entrepreneur, serializer.validated_data, serializer.save)
        delivered = notify_registration(entry, 'Entrepreneur Registration') if created else notifications_accepted(entry)
        if entry.submission_language == 'fa':
            message = ('ثبت‌نام کارآفرین ذخیره شد.' if delivered else
                       'ثبت‌نام ذخیره شد؛ ارسال برخی ایمیل‌ها در انتظار است. دوباره ثبت نکنید.')
        else:
            message = ('Entrepreneur registration saved.' if delivered else
                       'Entrepreneur registration saved; some notifications pending. Do not resubmit.')
        return mark_replay(Response({'reference': entry.pk, 'notifications_sent': delivered,
                         'message': message},
                        status=status.HTTP_201_CREATED if delivered else status.HTTP_202_ACCEPTED), created)

# csrf token 
class CSRFTokenView(APIView):
    def get(self, request, format=None):
        token = get_token(request)
        return Response({'csrfToken': token})
