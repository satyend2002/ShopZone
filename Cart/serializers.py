from rest_framework import serializers
from.models import CartItem

class CartItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = CartItem
        fields = ['id','product', 'quantity', 'created_at']
        extra_kwargs = {'id':{'read_only': True}, 'created_at': {'read_only': True}}
        # or-  read_only_fields = ['id', 'created_at'] .............................


