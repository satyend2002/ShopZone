from django.urls import path
from .views import RegisterView, AdminUserListView, AdminUserDetailView, AdminUserStatusView, AdminUserDeleteView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('admin/users/', AdminUserListView.as_view(), name='admin-user-list'),
    path('admin/users/<int:user_id>/', AdminUserDetailView.as_view(), name='admin-user-detail'),
    path('admin/users/<int:user_id>/status/',AdminUserStatusView.as_view(),name='admin-user-status'),
    path( 'admin/users/<int:user_id>/delete/',AdminUserDeleteView.as_view(),name='admin-user-delete'),
]