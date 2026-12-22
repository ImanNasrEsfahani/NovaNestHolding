from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("forms", "0004_entrepreneur_notifications")]
    operations = [
        migrations.AlterField(model_name="startupsform", name="phoneNumber", field=models.CharField(max_length=250, blank=True)),
        migrations.AlterField(model_name="partnermembership", name="phoneNumber", field=models.CharField(max_length=250, blank=True)),
        migrations.AlterField(model_name="investorregistration", name="phoneNumber", field=models.CharField(max_length=250, blank=True)),
        migrations.AlterField(model_name="affiliateapplication", name="phone_number", field=models.CharField(max_length=250)),
        migrations.AlterField(model_name="affiliateinquiry", name="phone_number", field=models.CharField(max_length=250)),
        migrations.AlterField(model_name="consultationrequest", name="phone_number", field=models.CharField(max_length=250)),
        migrations.AlterField(model_name="joinourteamapplication", name="phoneNumber", field=models.CharField(max_length=250)),
        migrations.AlterField(model_name="mentorregistration", name="phoneNumber", field=models.CharField(max_length=250)),
        migrations.AlterField(model_name="traineeregistration", name="phoneNumber", field=models.CharField(max_length=250)),
        migrations.AlterField(model_name="profilecontact", name="phoneNumber", field=models.CharField(max_length=250)),
        migrations.AlterField(model_name="workwithusregistration", name="phone_number", field=models.CharField(max_length=250)),
        migrations.AlterField(model_name="workwithusregistration", name="phoneNumber", field=models.CharField(max_length=250, blank=True)),
        migrations.AlterField(model_name="pnpassessment", name="phone_number", field=models.CharField(max_length=250)),
    ]
