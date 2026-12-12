

from django.urls import path
from .views import AddToCartView, ViewCartView, UpdateCartItemView, DeleteCartItemView, ClearCartView

urlpatterns = [
    path('add-to-cart/', AddToCartView.as_view(), name='Add Item to Card'),
    path('view-cart/', ViewCartView.as_view(), name='View Card Items'),
    path('update-cart/<int:pk>/', UpdateCartItemView.as_view(), name='Update Card Items'),
    path('delete-cart/<int:pk>/',DeleteCartItemView.as_view(),name='delete-cart'),
    path('clear-cart/',ClearCartView.as_view(),name='clear-cart'),
]