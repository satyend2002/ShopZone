from rest_framework import serializers
from .models import Product
class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ['id', 'name', 'description', 'vendor', 'price', 'stock', 'created_at']
        extra_kwargs = {'vendor': {'read_only': True},
                        'created_at': {'read_only': True}}


# Admin Product Serializer ..............................
class AdminProductSerializer(serializers.ModelSerializer):
    vendor_username = serializers.CharField(
        source='vendor.username',
        read_only=True)

    vendor_email = serializers.EmailField(
        source='vendor.email',
        read_only=True)

    class Meta:
        model = Product
        fields = [ 'id','name', 'description', 'vendor', 'vendor_username', 'vendor_email', 'price', 'stock', 'created_at']
        read_only_fields = ['id', 'created_at']

