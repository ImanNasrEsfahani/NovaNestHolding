"""Free-form phone input; no country, digit or formatting rules."""
from rest_framework import serializers

PHONE_MAX_LENGTH = 250


class PhoneTextField(serializers.CharField):
    def __init__(self, **kwargs):
        kwargs.setdefault('max_length', PHONE_MAX_LENGTH)
        kwargs.setdefault('trim_whitespace', False)
        super().__init__(**kwargs)

    def run_validation(self, data=serializers.empty):
        if isinstance(data, str) and not data.strip():
            if self.allow_blank:
                return data
            self.fail('blank')
        return super().run_validation(data)
