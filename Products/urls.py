from django.urls import path
from .views import (ProductCreateView, VendorProductListView, VendorProductDetailView, VendorProductUpdateView,
                    VendorProductDeleteView, PublicProductListView, AdminProductListView, AdminProductDetailView
                    , AdminProductUpdateView, AdminProductDeleteView)

urlpatterns = [
    path('create/', ProductCreateView.as_view(), name='Product_create_view'),
    path('my-products/',VendorProductListView.as_view(), name='my-products'),
    path('my-products/<int:pk>/', VendorProductDetailView.as_view(), name= 'vendor-product-detail'),
    path('my-products/<int:pk>/update/', VendorProductUpdateView.as_view(), name= 'vendor-product-update'),
    path('my-products/<int:pk>/delete/', VendorProductDeleteView.as_view(), name='vendor-product-delete'),
    path('all-products/', PublicProductListView.as_view(), name='Public-Product-List'),
    # Admin Product Management ......................................................
    path('admin/list/', AdminProductListView.as_view(), name='admin-product-list'),
    path('admin/detail/<int:pk>/', AdminProductDetailView.as_view(), name='admin-product-detail'),
    path('admin/update/<int:pk>/', AdminProductUpdateView.as_view(), name='admin-product-update'),
    path('admin/delete/<int:pk>/', AdminProductDeleteView.as_view(), name='admin-product-delete'),
]




