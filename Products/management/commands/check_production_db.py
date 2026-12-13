from django.core.management.base import BaseCommand
from django.db import connection
from Products.models import Product
from Accounts.models import CustomUser


class Command(BaseCommand):
    help = "Check production database connection and record counts"

    def handle(self, *args, **options):
        self.stdout.write("Checking database connection...")

        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()

            self.stdout.write(self.style.SUCCESS("Database connection: SUCCESS"))

            self.stdout.write(
                f"Database engine: {connection.vendor}"
            )

            self.stdout.write(
                f"Products: {Product.objects.count()}"
            )

            self.stdout.write(
                f"Users: {CustomUser.objects.count()}"
            )

        except Exception as error:
            self.stderr.write(
                self.style.ERROR(f"Database check failed: {error}")
            )
            raise