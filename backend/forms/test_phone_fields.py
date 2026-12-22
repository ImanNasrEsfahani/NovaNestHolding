from django.test import SimpleTestCase
from rest_framework.exceptions import ValidationError
from .serializers import (StartupFormSerializer, ContactUsSerializer,
                          PartnerMembershipSerializer, InvestorRegistrationSerializer)
from .public_form_views import (JoinOurTeamSerializer, MentorRegistrationSerializer,
    TraineeRegistrationSerializer, ProfileContactSerializer, WorkWithUsSerializer)
from .affiliate_applications import AffiliateApplicationSerializer
from .affiliate_inquiries import AffiliateInquirySerializer
from .consultation_requests import ConsultationRequestSerializer
from .pnp_assessments import PnpAssessmentSerializer


class FreeFormPhoneTests(SimpleTestCase):
    contracts = [(StartupFormSerializer, 'phoneNumber'), (ContactUsSerializer, 'number'),
        (PartnerMembershipSerializer, 'phoneNumber'), (InvestorRegistrationSerializer, 'phoneNumber'),
        (JoinOurTeamSerializer, 'phoneNumber'), (MentorRegistrationSerializer, 'phoneNumber'),
        (TraineeRegistrationSerializer, 'phoneNumber'), (ProfileContactSerializer, 'phoneNumber'),
        (WorkWithUsSerializer, 'phone_number'), (AffiliateApplicationSerializer, 'phone_number'),
        (AffiliateInquirySerializer, 'phone_number'), (ConsultationRequestSerializer, 'phone_number'),
        (PnpAssessmentSerializer, 'phone_number')]

    def test_all_phone_fields_preserve_input(self):
        for serializer, name in self.contracts:
            field = serializer().fields[name]
            for value in ('123', '09121234567', '۰۹۱۲۱۲۳۴۵۶۷', '  (604) 555-0123 ext 9  ',
                          '+1 604 555 0123', 'office / mobile', '1' * 250):
                with self.subTest(serializer=serializer.__name__, value=value):
                    self.assertEqual(field.run_validation(value), value)
            for value in ('', '   ', '1' * 251):
                with self.subTest(serializer=serializer.__name__, invalid=value):
                    with self.assertRaises(ValidationError):
                        field.run_validation(value)

    def test_optional_legacy_phone(self):
        field = WorkWithUsSerializer().fields['phoneNumber']
        self.assertFalse(field.required)
        self.assertEqual(field.run_validation(''), '')
