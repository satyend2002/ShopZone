
from django.core.management.base import BaseCommand
from django.db import connection
from django.db.models import Count

from Products.models import Product
from Accounts.models import CustomUser
from Orders.models import OrderItem


class Command(BaseCommand):
    help = "Check production database connection and vendor details"

    def handle(self, *args, **options):
        self.stdout.write("Checking database connection...")

        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()

            self.stdout.write(
                self.style.SUCCESS("Database connection: SUCCESS")
            )

            self.stdout.write(f"Database engine: {connection.vendor}")
            self.stdout.write(f"Database name: {connection.settings_dict['NAME']}")
            self.stdout.write(f"Products: {Product.objects.count()}")
            self.stdout.write(f"Users: {CustomUser.objects.count()}")

            self.stdout.write("\n--- PRODUCTION VENDORS ---")

            vendors = CustomUser.objects.filter(
                role="vendor"
            ).annotate(
                product_count=Count("Products", distinct=True)
            )

            for vendor in vendors:
                order_count = OrderItem.objects.filter(
                    vendor_id=vendor.id
                ).count()

                self.stdout.write(
                    f"ID: {vendor.id} | "
                    f"Username: {vendor.username} | "
                    f"Active: {vendor.is_active} | "
                    f"Products: {vendor.product_count} | "
                    f"Order Items: {order_count}"
                )

            self.stdout.write("\n--- ORDER ITEM STATUS SUMMARY ---")

            for item in OrderItem.objects.values(
                "vendor_id", "status"
            ).annotate(
                total=Count("id")
            ).order_by("vendor_id", "status"):

                self.stdout.write(
                    f"Vendor ID: {item['vendor_id']} | "
                    f"Status: {item['status']} | "
                    f"Count: {item['total']}"
                )

            self.stdout.write(
                self.style.SUCCESS("\nProduction diagnostic completed.")
            )

        except Exception as error:
            self.stderr.write(
                self.style.ERROR(f"Database check failed: {error}")
            )
            raise
