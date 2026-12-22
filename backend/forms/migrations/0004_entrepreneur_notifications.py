from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('forms', '0003_pnpassessment')]

    operations = [
        migrations.AddField(model_name='entrepreneur', name='createdAt',
                            field=models.DateTimeField(null=True)),
        migrations.AlterField(model_name='entrepreneur', name='createdAt',
                              field=models.DateTimeField(auto_now_add=True, null=True)),
        migrations.AddField(model_name='entrepreneur', name='submission_language',
                            field=models.CharField(blank=True, choices=[('en', 'English'), ('fa', 'Persian')], default='', max_length=2),
                            preserve_default=False),
        migrations.AlterField(model_name='entrepreneur', name='submission_language',
                              field=models.CharField(blank=True, choices=[('en', 'English'), ('fa', 'Persian')], default='en', max_length=2)),
        migrations.AddField(model_name='entrepreneur', name='applicant_notified', field=models.BooleanField(default=False)),
        migrations.AddField(model_name='entrepreneur', name='admin_notified', field=models.BooleanField(default=False)),
        migrations.AddField(model_name='entrepreneur', name='notification_error',
                            field=models.CharField(blank=True, default='legacy_status_unknown', max_length=200), preserve_default=False),
        migrations.AlterField(model_name='entrepreneur', name='birthDate', field=models.DateField(blank=True, null=True)),
    ]
