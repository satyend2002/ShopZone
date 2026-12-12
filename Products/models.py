from django.conf import settings
from django.db import models

from ecommerce.settings import AUTH_USER_MODEL


# Create your models here.
from django.db import models
from django.conf import settings


class Product(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    stock = models.PositiveIntegerField()

    vendor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='Products'
    )

    created_at = models.DateTimeField(auto_now_add=True)