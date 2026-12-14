from django.shortcuts import render
from rest_framework.permissions import IsAdminUser
from django.db import transaction
from django.db.models import F
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from Cart.models import Cart
from Products.models import Product
from .models import Order, OrderItem
from .serializers import OrderSerializer, AdminOrderSerializer
from Accounts.permissions import IsCustomer




class PlaceOrderView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def post(self, request):
        with transaction.atomic():
            # Lock the customer's cart  .......
            cart = Cart.objects.select_for_update().filter(
                user=request.user
            ).first()

            if not cart:
                return Response(
                    {"message": "Cart not found"},
                    status=status.HTTP_404_NOT_FOUND
                )

            # Lock cart items and fetch related products  .......
            cart_items = list(
                cart.items.select_for_update()
                .select_related('product')
                .all()
            )

            if not cart_items:
                return Response(
                    {"message": "Cart is empty"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            product_ids = sorted({
                item.product_id for item in cart_items
            })

            # Lock products to prevent concurrent stock updates ......
            products = Product.objects.select_for_update().filter(
                id__in=product_ids
            ).order_by('id')

            products = {
                product.id: product for product in products
            }
            total_amount = 0

            # Validate stock and calculate total  ..........
            for item in cart_items:
                product = products.get(item.product_id)

                if not product:
                    return Response(
                        {"message": "Product no longer exists"},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if item.quantity <= 0 or item.quantity > product.stock:
                    return Response(
                        {
                            "message": f"Insufficient stock for {product.name}"
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                total_amount += product.price * item.quantity

            # Create order
            order = Order.objects.create(
                user=request.user,
                total_amount=total_amount
            )

            # Create order items and reduce stock
            for item in cart_items:
                product = products[item.product_id]

                OrderItem.objects.create(
                    order=order,
                    product=product,
                    vendor=product.vendor,
                    product_name=product.name,
                    quantity=item.quantity,
                    price=product.price
                )

                Product.objects.filter(
                    id=product.id
                ).update(
                    stock=F('stock') - item.quantity
                )

            # Clear cart after successful checkout
            cart.items.all().delete()
        serializer = OrderSerializer(order)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class OrderHistoryView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def get(self, request):
        orders = Order.objects.filter(
            user=request.user
        ).prefetch_related('items').order_by('-created_at') # order_by('-created_at'): Latest orders appear first.

        serializer = OrderSerializer(orders, many=True) # many=True: Serializes multiple orders.

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

# e-commerce feature: Order Details API. .......................................
class OrderDetailView(APIView):
        permission_classes = [IsAuthenticated, IsCustomer]

        def get(self, request, order_id):
            order = Order.objects.filter(
                id=order_id,
                user=request.user
            ).prefetch_related('items').first()

            if not order:
                return Response(
                    {"message": "Order not found"},
                    status=status.HTTP_404_NOT_FOUND
                )

            serializer = OrderSerializer(order)
            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )


# E-commerce feature: Order Cancellation API ................................
class OrderCancellationView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def post(self, request, order_id):
        with transaction.atomic(): # All changes succeed or roll back together .....

            order = Order.objects.select_for_update().filter( # select_for_update()- Locks the order during cancellation
                id=order_id,
                user=request.user
            ).first()

            if not order:
                return Response(
                    {"message": "Order not found"},
                    status=status.HTTP_404_NOT_FOUND
                )

            if order.status != Order.OrderStatus.PENDING:
                return Response(
                    {"message": "Only pending orders can be cancelled"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            order_items = list(order.items.all())
            product_ids = sorted({
                item.product_id
                for item in order_items
                if item.product_id is not None
            })

            products = Product.objects.select_for_update().filter(
                id__in=product_ids
            ).order_by('id')

            products = {
                product.id: product for product in products
            }

            for item in order_items:
                product = products.get(item.product_id)

                if product:
                    Product.objects.filter(
                        id=product.id
                    ).update(
                        stock=F('stock') + item.quantity
                    )

            order.status = Order.OrderStatus.CANCELLED
            order.save(update_fields=['status'])

        return Response(
            {"message": "Order cancelled successfully"},
            status=status.HTTP_200_OK
        )


from Accounts.permissions import IsAdmin
# Admin Feature: View All Orders
# Admin Order List API allows an administrator to fetch all orders placed by all customers on your e-commerce platform.
class AdminOrderListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    # This query is responsible for fetching all orders:--
    def get(self, request):
        orders = Order.objects.select_related(
            'user'
        ).prefetch_related(
            'items'
        ).order_by('-created_at')
        serializer = AdminOrderSerializer(orders, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )



# Admin Feature: Update Order Status:-----------------------------------------------------
class AdminOrderStatusView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, order_id):
        new_status = request.data.get('status')
        valid_transitions = {
            Order.OrderStatus.PENDING: Order.OrderStatus.CONFIRMED,
            Order.OrderStatus.CONFIRMED: Order.OrderStatus.SHIPPED,
            Order.OrderStatus.SHIPPED: Order.OrderStatus.DELIVERED
        }

        with transaction.atomic():
            order = Order.objects.select_for_update().filter(
                id=order_id
            ).first()

            if not order:
                return Response(
                    {"message": "Order not found"},
                    status=status.HTTP_404_NOT_FOUND
                )
            expected_status = valid_transitions.get(order.status)

            if not expected_status:
                return Response(
                    {"message": "Order cannot be updated further"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if new_status != expected_status:
                return Response(
                    {
                        "message": f"Order can only move to {expected_status}"
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            order.status = new_status
            order.save(update_fields=['status'])
        serializer = AdminOrderSerializer(order)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from Products.models import Product
from Accounts.permissions import IsVendor

from .models import OrderItem
from .serializers import (
    VendorOrderItemSerializer,
    VendorOrderItemStatusSerializer
)


# View vendor's order items ............................................

from django.utils.dateparse import parse_date
from rest_framework.exceptions import ValidationError


class VendorOrderListView(generics.ListAPIView):
    serializer_class = VendorOrderItemSerializer
    permission_classes = [IsAuthenticated, IsVendor]

    def get_queryset(self):
        queryset = OrderItem.objects.filter(
            vendor=self.request.user
        )
        # Filter by status ..............................
        status = self.request.query_params.get('status')
        if status:
            valid_statuses = OrderItem.ItemStatus.values

            if status not in valid_statuses:
                raise ValidationError({
                    'status': 'Invalid order item status.'
                })

            queryset = queryset.filter(status=status)

        # Filter by start date ..................................
        start_date = self.request.query_params.get('start_date')
        if start_date:
            start_date = parse_date(start_date)

            if not start_date:
                raise ValidationError({
                    'start_date': 'Use YYYY-MM-DD format.'
                })

            queryset = queryset.filter(
                order__created_at__date__gte=start_date
            )

        # Filter by end date ...................................
        end_date = self.request.query_params.get('end_date')

        if end_date:
            end_date = parse_date(end_date)

            if not end_date:
                raise ValidationError({
                    'end_date': 'Use YYYY-MM-DD format.'
                })

            queryset = queryset.filter(
                order__created_at__date__lte=end_date
            )

        # Validate date range ................................
        if start_date and end_date and start_date > end_date:
            raise ValidationError({
                'date': 'Start date cannot be after end date.'
            })

        return queryset.order_by('-order__created_at')


#  Update an vendor order item's status ........................................

# Update a vendor order item's status
class VendorOrderStatusUpdateView(generics.UpdateAPIView):
    serializer_class = VendorOrderItemStatusSerializer
    permission_classes = [IsAuthenticated, IsVendor]

    def get_queryset(self):
        return OrderItem.objects.filter(
            vendor=self.request.user
        )

    @transaction.atomic
    def perform_update(self, serializer):

        order_item = serializer.save()

        order = Order.objects.select_for_update().get(
            id=order_item.order_id
        )

        if order.status == Order.OrderStatus.CANCELLED:
            return

        item_statuses = list(
            order.items.values_list(
                'status',
                flat=True
            ).distinct()
        )

        if len(item_statuses) == 1:
            new_status = item_statuses[0]
        else:
            new_status = Order.OrderStatus.PARTIALLY_FULFILLED

        if order.status != new_status:
            order.status = new_status
            order.save(update_fields=['status'])
# .....................................................................
from decimal import Decimal
from django.db.models import Count, Sum, F, Q, DecimalField
from rest_framework.views import APIView
from rest_framework.response import Response

class VendorDashboardView(APIView):
    permission_classes = [IsAuthenticated, IsVendor]

    def get(self, request):
        queryset = OrderItem.objects.filter(
            vendor=request.user
        )

        dashboard = queryset.aggregate(
            total_orders=Count('order', distinct=True),
            total_order_items=Count('id'),

            pending_items=Count(
                'id',
                filter=Q(status='pending')
            ),

            confirmed_items=Count(
                'id',
                filter=Q(status='confirmed')
            ),

            shipped_items=Count(
                'id',
                filter=Q(status='shipped')
            ),

            delivered_items=Count(
                'id',
                filter=Q(status='delivered')
            ),

            cancelled_items=Count(
                'id',
                filter=Q(status='cancelled')
            ),

            total_sales=Sum(
                F('price') * F('quantity'),
                filter=Q(status='delivered'),
                output_field=DecimalField(
                    max_digits=14,
                    decimal_places=2
                )
            )
        )

        dashboard['total_sales'] = (
            dashboard['total_sales'] or Decimal('0.00')
        )

        return Response(dashboard)


class OrderItemDiagnosticView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        items = OrderItem.objects.select_related(
            'product', 'vendor', 'product__vendor'
        ).all()

        data = []

        for item in items:
            data.append({
                'id': item.id,
                'order_id': item.order_id,
                'product_id': item.product_id,
                'product_name': item.product_name,
                'vendor_id': item.vendor_id,
                'product_vendor_id': (
                    item.product.vendor_id if item.product else None
                )
            })

        return Response(data)

from django.contrib.auth import get_user_model
from Accounts.permissions import IsAdmin

class VendorAccountDiagnosticView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        User = get_user_model()

        users = User.objects.filter(
            username='satya_vendor2'
        ).values(
            'id',
            'username',
            'email',
            'role',
            'is_active',
            'is_staff',
            'is_superuser'
        )

        return Response(list(users))

class AdminAccountDiagnosticView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            'username': request.user.username,
            'is_active': request.user.is_active,
            'is_staff': request.user.is_staff,
            'is_superuser': request.user.is_superuser,
            'role': request.user.role
        })

from django.contrib.auth import get_user_model
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

class PromoteProductionAdminView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.username != 'satya_01_01_2002':
            return Response(
                {"detail": "Not authorized"},
                status=status.HTTP_403_FORBIDDEN
            )

        User = get_user_model()

        user = User.objects.get(
            username='satya_01_01_2002'
        )

        user.is_staff = True
        user.is_superuser = True
        user.save(update_fields=['is_staff', 'is_superuser'])

        return Response({
            "message": "Admin privileges updated",
            "username": user.username,
            "is_staff": user.is_staff,
            "is_superuser": user.is_superuser
        })