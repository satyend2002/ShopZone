from django.conf import settings
from django.db import models
from Products.models import Product
from ecommerce.settings import AUTH_USER_MODEL



# Create your models here.
class Cart(models.Model):
    # connecting the user .............................................................................
    user =  models.OneToOneField(  # OneToOneField --- one customer/user should have one cart ..........
            settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True) # Saves the creation timestamp only once....
    updated_at = models.DateTimeField(auto_now=True) # Updates the timestamp whenever the cart is saved.....


class CartItem(models.Model):
    cart = models.ForeignKey(
        Cart,
        on_delete=models.CASCADE,
        related_name='items'
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='cart_items'
    )

    quantity = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['cart', 'product'],
                name='unique_product_per_cart'
            )
        ]
# Suppose a customer adds a Laptop twice....
"""Cart	Product	Quantity
    1	Laptop	2
The application will increase the existing quantity."""













