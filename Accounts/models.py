from django.db import models
from django.contrib.auth.models import AbstractUser
# Create your models here...................................

class CustomUser(AbstractUser):
# For defining the choices django provides TextChoices .....
# AbstractUser already provide id, username, email, first_name, last_name, we are extending it by adding our own fields ....
    class Role(models.TextChoices):
        VENDOR = 'vendor', 'Vendor'          ## 'vendor' - actual value stored in the database,  'Vendor' - Human-readable display label
        CUSTOMER = 'customer', 'Customer'

    role = models.CharField(max_length=10, choices=Role.choices, default=Role.CUSTOMER)
    phone = models.CharField(max_length=15, null=True, blank=True)

## I've allowed phone to be blank for now, so Django's built-in superuser creation won't require a phone number.

    def __str__(self):
        return self.username


"""We can use Django's built-in is_staff and is_superuser fields for administrator access. 
   This avoids unnecessarily changing your existing database schema. This restricts the admin APIs to superuser accounts."""
from rest_framework import permissions
class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.is_staff # is_staff:-  to identify users permitted to access the Django admin site ......
            and request.user.is_superuser
        )




