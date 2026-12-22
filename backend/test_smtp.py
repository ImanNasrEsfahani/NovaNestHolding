"""Run the configured relay diagnostic, with an explicit controlled recipient."""
import os
from django.core.management import execute_from_command_line

if __name__ == '__main__':
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    recipient = os.environ.get('TEST_EMAIL_TO')
    if not recipient:
        raise SystemExit('Set TEST_EMAIL_TO to your controlled mailbox.')
    execute_from_command_line(['manage.py', 'test_google_workspace_email', '--to', recipient])
