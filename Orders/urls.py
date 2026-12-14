from django.urls import path
from .views import PlaceOrderView

from django.urls import path
from .views import PlaceOrderView, OrderHistoryView, OrderDetailView, OrderCancellationView, AdminOrderListView, AdminOrderStatusView,VendorOrderStatusUpdateView, VendorOrderListView, VendorDashboardView, OrderItemDiagnosticView,  VendorAccountDiagnosticView, AdminAccountDiagnosticView

urlpatterns = [
    path('place/', PlaceOrderView.as_view(), name='place-order'),
    path('history/', OrderHistoryView.as_view(), name='order-history'),
    path('order_detail/<int:order_id>/',OrderDetailView.as_view(),name='order-detail'),
    path('cancel-order/<int:order_id>/',OrderCancellationView.as_view(),name='order-cancel'),
    path('admin/admin-order-list/',AdminOrderListView.as_view(),name='admin-order-list'),
    path('admin/status/<int:order_id>/',AdminOrderStatusView.as_view(),name='admin-order-status'),
path(
    'vendor/orders/',
    VendorOrderListView.as_view(),
    name='vendor-orders'
),

path(
    'vendor/update-item-status/<int:pk>/',
    VendorOrderStatusUpdateView.as_view(),
    name='vendor-update-item-status'
),
path(
    'vendor/dashboard/',
    VendorDashboardView.as_view(),
    name='vendor-dashboard'
),
path(
    'diagnostic-order-items/',
    OrderItemDiagnosticView.as_view(),
    name='diagnostic-order-items'
),
path(
    'diagnostic-vendor/',
    VendorAccountDiagnosticView.as_view(),
    name='diagnostic-vendor'
),
path(
    'diagnostic-admin/',
    AdminAccountDiagnosticView.as_view(),
    name='diagnostic-admin'
),
]



