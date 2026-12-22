"""One rate policy for public form submissions; preserve existing cache scopes."""
from rest_framework.settings import api_settings
from rest_framework.throttling import AnonRateThrottle


class PublicFormThrottle(AnonRateThrottle):
    """Limit anonymous POSTs using the centrally configured public form rate.

    Existing scope names are retained so the protection does not become weaker
    by splitting a previously shared quota across multiple endpoints.
    A specific scope can override the public_form rate in REST_FRAMEWORK.
    Safe methods, including CORS preflight, do not consume the POST quota.
    """

    def get_rate(self):
        rates = api_settings.DEFAULT_THROTTLE_RATES
        return rates.get(self.scope, rates['public_form'])

    def allow_request(self, request, view):
        if request.method != 'POST':
            return True
        return super().allow_request(request, view)


class StartupValidationThrottle(PublicFormThrottle):
    scope = 'startup_validation'


class ContactUsThrottle(PublicFormThrottle):
    scope = 'contact_us'
