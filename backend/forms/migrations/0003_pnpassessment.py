from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('forms', '0002_profilecontact_mentor_notified')]

    operations = [
        migrations.CreateModel(
            name='PnpAssessment',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('submission_language', models.CharField(choices=[('en', 'English'), ('fa', 'Persian')], default='en', max_length=2)),
                ('applicant_notified', models.BooleanField(default=False)),
                ('admin_notified', models.BooleanField(default=False)),
                ('notification_error', models.CharField(blank=True, max_length=200)),
                ('idempotency_key', models.UUIDField(editable=False, unique=True)),
                ('payload_digest', models.CharField(editable=False, max_length=64)),
                ('full_name', models.CharField(max_length=180)),
                ('phone_number', models.CharField(max_length=16)),
                ('email', models.EmailField(max_length=254)),
                ('position', models.CharField(choices=[('owner', 'Owner'), ('owner_ceo', 'Owner & CEO'), ('ceo', 'CEO'), ('senior_manager', 'Senior Manager'), ('other', 'Other')], max_length=20)),
                ('years_of_experience', models.CharField(choices=[('under_5', 'Less than 5 years'), ('5_10', '5–10 years'), ('10_20', '10–20 years'), ('20_plus', '20+ years')], max_length=20)),
                ('industry_field', models.CharField(max_length=180)),
                ('education_degree', models.CharField(choices=[('high_school', 'High school'), ('bachelor', 'Bachelor'), ('master', 'Master'), ('phd', 'PhD')], max_length=20)),
                ('language_level', models.CharField(choices=[('none', 'None'), ('basic', 'Basic'), ('intermediate', 'Intermediate'), ('advanced', 'Advanced')], max_length=20)),
                ('assets_range', models.CharField(choices=[('under_300k', 'Less than US$300,000'), ('300k_500k', 'US$300,000–US$500,000'), ('500k_1m', 'US$500,000–US$1 million'), ('1m_plus', 'US$1 million or more')], max_length=20)),
                ('traveled_to_canada', models.BooleanField()),
                ('visa_rejected', models.BooleanField()),
            ],
            options={'ordering': ['-created_at']},
        ),
    ]
