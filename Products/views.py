from rest_framework import generics
from rest_framework.permissions import AllowAny
from Products.serializers import ProductSerializer, AdminProductSerializer
from Products.models import Product
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from Accounts.permissions import IsVendor, IsAdmin


# Create your views here.
class ProductCreateView(generics.CreateAPIView):
    queryset = Product.objects.all()
    serializer_class =  ProductSerializer
    permission_classes = [IsVendor]

   ## Currently, your view allows vendors to access the creation endpoint, but how will the product know which vendor created it?
    # Remember, we made vendor read-only in the serializer.

    def perform_create(self, serializer):
        serializer.save(vendor = self.request.user) ## assigning logged-in user as vendor and saving the product with its vendor in db....



class VendorProductListView(generics.ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsVendor]

    def get_queryset(self):
        # we want only products belonging to the logged-in vendor. ...
       return Product.objects.filter(vendor = self.request.user)



class VendorProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsVendor]
    lookup_url_kwarg = 'pk'

    def get_queryset(self):
        return Product.objects.filter(vendor = self.request.user)


class VendorProductUpdateView(generics.UpdateAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsVendor]
    lookup_url_kwarg = 'pk'

    def get_queryset(self):
        return Product.objects.filter(vendor = self.request.user)



class VendorProductDeleteView(generics.DestroyAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsVendor]
    lookup_url_kwarg = 'pk'

    def get_queryset(self):
        return Product.objects.filter(vendor = self.request.user)


## Customer can access all product from all vendors - means both authenticated and unauthenticated users - AllowAny....
class PublicProductListView(generics.ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return Product.objects.filter(stock__gt=0) # This ensures out-of-stock products aren't displayed in the public product listing.


# Admin Feature: View All Products .......
class AdminProductListView(generics.ListAPIView):
    serializer_class = AdminProductSerializer
    permission_classes = [IsAuthenticated, IsAdmin]

    def get_queryset(self):
        return Product.objects.select_related(
            'vendor'
        ).all().order_by('-created_at') # newly created order will be fetch first ....



# Admin Feature: View Individual Product Details  ................................................
class AdminProductDetailView(generics.RetrieveAPIView):
    queryset = Product.objects.select_related('vendor').all()
    serializer_class = AdminProductSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    lookup_url_kwarg = 'pk'



# Admin Feature: Update Any Product  ................................................................
class AdminProductUpdateView(generics.UpdateAPIView):
    queryset = Product.objects.all()
    serializer_class = AdminProductSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    lookup_url_kwarg = 'pk'



# Admin Feature: Delete Any Product  ...................................................................
class AdminProductDeleteView(generics.DestroyAPIView):
    queryset = Product.objects.all()
    serializer_class = AdminProductSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    lookup_url_kwarg = 'pk'







