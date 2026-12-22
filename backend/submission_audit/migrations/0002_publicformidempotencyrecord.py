from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('submission_audit', '0001_initial')]

    operations = [
        migrations.CreateModel(
            name='PublicFormIdempotencyRecord',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('form_key', models.CharField(max_length=60, editable=False)),
                ('key', models.UUIDField(editable=False)),
                ('payload_digest', models.CharField(max_length=64, editable=False)),
                ('record_id', models.PositiveBigIntegerField(null=True, editable=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={'constraints': [models.UniqueConstraint(fields=['form_key', 'key'], name='unique_public_form_retry_key')]},
        ),
    ]
