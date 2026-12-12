from django.shortcuts import render
# Create your views here.

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from django.shortcuts import get_object_or_404
from django.db import transaction

from .models import Cart, CartItem
from .serializers import CartItemSerializer
from Products.models import Product
from Accounts.permissions import IsCustomer


class AddToCartView(generics.CreateAPIView):

    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    @transaction.atomic # Keep database changes within one transaction ...........
    def post(self, request, *args, **kwargs):

        # Step 1: Get or create customer's cart
        Cart.objects.get_or_create(user=request.user)
        cart = Cart.objects.select_for_update().get(
            user=request.user
        )

        # Step 2: Extract request data ...............
        product_id = request.data.get('product')
        quantity = request.data.get('quantity')


        # Step 3: Validate quantity ..................
        try:
            quantity = int(quantity)
            if quantity <= 0:
                return Response(
                    {"message": "Quantity must be greater than zero"},
                    status=status.HTTP_400_BAD_REQUEST
                )
        except (TypeError, ValueError):
            return Response(
                {"message": "Enter a valid quantity"},
                status=status.HTTP_400_BAD_REQUEST
            )


        # Step 4: Retrieve product ..................
        product = Product.objects.select_for_update().filter(
            id=product_id
        ).first()

        if not product:
            return Response(
                {"message": "Product not found"},
                status=status.HTTP_404_NOT_FOUND
            )


        # Step 5: Check existing cart item ......
        cart_item = CartItem.objects.select_for_update().filter(
            cart=cart,
            product=product
        ).first()


        # Step 6: Calculate total quantity .............
        # calculates the final quantity before checking stock.
        total_quantity = quantity
        if cart_item:
            total_quantity += cart_item.quantity


        # Step 7: Validate available stock ............
        if total_quantity > product.stock:
            return Response(
                {
                    "message": "Insufficient stock",
                    "available_stock": product.stock
                },
                status=status.HTTP_400_BAD_REQUEST
            )


        # Step 8: Update or create cart item .........
        if cart_item:
            cart_item.quantity = total_quantity
            cart_item.save()
        else:
            cart_item = CartItem.objects.create(
                cart=cart,
                product=product,
                quantity=quantity
            )


        # Step 9: Return response ....................
        serializer = CartItemSerializer(cart_item)
        return Response(
            {
                "message": "Product added to cart successfully",
                "data": serializer.data # Convert model instance into JSON-compatible data
            },
            status=status.HTTP_200_OK
        )



## list all customer cart Items ........................
class ViewCartView(generics.ListAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return CartItem.objects.filter(
            cart__user = self.request.user
        ).select_related('product')


"""Understand this query:---
------------------------
- CartItem.objects – accesses cart items    .......
- cart__user – follows the ForeignKey from CartItem to Cart, then accesses its user  ........
- self.request.user – gets the currently logged-in customer    .........
- select_related('product') – fetches related product data efficiently."""

## customer updating the  item inside his card ....
class UpdateCartItemView(generics.UpdateAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated, IsCustomer]
    lookup_url_kwarg = 'pk'

    def get_queryset(self):
        return CartItem.objects.filter(
            cart__user = self.request.user
        )


    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        quantity = request.data.get('quantity')

        # Step 1: Validate quantity .................
        if quantity is None:
            return Response(
                {"message": "Quantity is required"},
                status=status.HTTP_400_BAD_REQUEST
            )


        # Step 2: Validate positive quantity .....
        try:
            quantity = int(quantity)
        except (ValueError, TypeError):
            return Response(
                {"message": "Quantity must be a valid integer"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if quantity <= 0:
            return Response(
                {"message": "Quantity must be greater than zero"},
                status=status.HTTP_400_BAD_REQUEST
            )


        # Step 3: Validate product stock ......
        if quantity > instance.product.stock:
            return Response(
                {"message": "Insufficient stock"},
                status=status.HTTP_400_BAD_REQUEST
            )


        # Step 4: Update CartItem ........
        serializer = self.get_serializer(
            instance,
            data=request.data,
            partial=partial
        )

        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

# A customer should be able to remove an individual product from their cart......

class DeleteCartItemView(generics.DestroyAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated, IsCustomer]
    lookup_url_kwarg = 'pk'

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):

        # Step 1: Lock customer's cart
        cart = Cart.objects.select_for_update().filter(
            user=request.user
        ).first()

        if not cart:
            return Response(
                {"message": "Cart item not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Step 2: Retrieve and lock cart item
        cart_item = CartItem.objects.select_for_update().filter(
            cart=cart,
            id=kwargs.get('pk')
        ).first()

        if not cart_item:
            return Response(
                {"message": "Cart item not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Step 3: Delete cart item
        cart_item.delete()

        return Response(
            {"message": "Cart item removed successfully"},
            status=status.HTTP_200_OK
        )



# deleting all cartItems from the card by customer - deleting all card related items at once - APIView ....
from rest_framework.views import APIView
class ClearCartView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    @transaction.atomic
    def delete(self, request):

        # Step 1: Lock customer's cart
        cart = Cart.objects.select_for_update().filter(
            user=request.user
        ).first()

        if not cart:
            return Response(
                {"message": "Cart is already empty"},
                status=status.HTTP_200_OK
            )

        # Step 2: Delete all cart items
        cart.items.all().delete()
        return Response(
            {"message": "Cart cleared successfully"},
            status=status.HTTP_200_OK
        )
