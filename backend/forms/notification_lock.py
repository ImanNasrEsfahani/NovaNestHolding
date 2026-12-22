"""Serialize notification attempts for the same persisted submission."""
from functools import wraps

from django.db import router, transaction


def lock_notification(func):
    """Read fresh delivery flags under a row lock, including on admin retry.

    SMTP acceptance and database commit cannot be atomic across systems.
    A process crash between them can still cause a duplicate on retry.
    """
    @wraps(func)
    def wrapped(instance, *args, **kwargs):
        model = type(instance)
        alias = instance._state.db or router.db_for_write(model, instance=instance)
        with transaction.atomic(using=alias):
            current = model._base_manager.using(alias).select_for_update().get(pk=instance.pk)
            result = func(current, *args, **kwargs)
            instance.refresh_from_db(using=alias)
            return result
    return wrapped
