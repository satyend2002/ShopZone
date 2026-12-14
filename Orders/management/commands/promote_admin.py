
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from django.db import connection


class Command(BaseCommand):
    help = 'Promote an existing account to superuser'

    def handle(self, *args, **kwargs):
        if connection.vendor != 'postgresql':
            raise CommandError(
                f'Refusing to run: expected PostgreSQL, got {connection.vendor}'
            )

        User = get_user_model()

        try:
            user = User.objects.get(username='satya_01_01_2002')
        except User.DoesNotExist:
            raise CommandError('Admin account not found')

        if not user.is_active:
            raise CommandError('Account is inactive. Aborting.')

        if user.is_staff and user.is_superuser:
            self.stdout.write('Account is already a superuser. No changes made.')
            return

        user.is_staff = True
        user.is_superuser = True
        user.save(update_fields=['is_staff', 'is_superuser'])

        self.stdout.write(
            self.style.SUCCESS(f'{user.username} promoted successfully')
        )