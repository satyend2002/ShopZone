
from rest_framework import serializers
from .models import Order, OrderItem
from django.contrib.auth import get_user_model
User = get_user_model()

# Include customer information alongside order details.................
class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'phone']
        read_only_fields = fields


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            'id',
            'product',
            'product_name',
            'quantity',
            'price',
            'status'
        ]
        read_only_fields = fields

class VendorOrderItemSerializer(serializers.ModelSerializer):
    order_id = serializers.IntegerField(source='order.id', read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            'id',
            'order_id',
            'product',
            'product_name',
            'quantity',
            'price',
            'status'
        ]
        read_only_fields = fields



class VendorOrderItemStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['status']

    def validate_status(self, value):

        current_status = self.instance.status

        allowed_transitions = {
            'pending': ['confirmed', 'cancelled'],
            'confirmed': ['shipped', 'cancelled'],
            'shipped': ['delivered'],
            'delivered': [],
            'cancelled': []
        }

        if value not in allowed_transitions[current_status]:
            raise serializers.ValidationError(
                f"Cannot change status from "
                f"{current_status} to {value}."
            )

        return value


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True) # becoz one order can contain multiple orderItem ...

    class Meta:
        model = Order
        fields = ['id', 'total_amount', 'status', 'created_at','items']
        read_only_fields = fields



class AdminOrderSerializer(serializers.ModelSerializer):
    user = CustomerSerializer(read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = ['id', 'user', 'total_amount', 'status', 'created_at', 'items']


"""Your existing OrderSerializer is used by customers for their order history and details. We don't need to change that response.
   The new AdminOrderSerializer provides additional customer information specifically for administrators."""