from django.db.models import ProtectedError
from django.shortcuts import render
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from .serializers import RegisterSerializer, AdminUserSerializer
from.models import CustomUser
from .permissions import IsAdmin
from rest_framework import status
# Create your views here.


class RegisterView(generics.CreateAPIView):
    # queryset = CustomUser.objects.all() -for registration don't need model records ...
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]



# Admin Feature: View All Users ...............
class AdminUserListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        users = CustomUser.objects.all().order_by('-date_joined')
        serializer = AdminUserSerializer(users, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# Admin Feature: View Individual User Details ..............
class AdminUserDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request, user_id):
        user = CustomUser.objects.filter(
            id=user_id
        ).first()

        if not user:
            return Response(
                {"message": "User not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = AdminUserSerializer(user)
        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )



# Admin Feature: Activate / Deactivate User ........
class AdminUserStatusView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    #Updates only the account's active status.....
    def patch(self, request, user_id):
        user = CustomUser.objects.filter(
            id=user_id
        ).first()

        if not user:
            return Response(
                {"message": "User not found"},
                status=status.HTTP_404_NOT_FOUND
            )
        # Prevent admin from deactivating their own account
        if user_id == request.user.id:
            return Response(
            {"message": "You cannot change your own account status"},
                  status=status.HTTP_400_BAD_REQUEST
                )

        is_active = request.data.get('is_active')

        if not isinstance(is_active, bool): # isinstance(is_active, bool): Ensures the API receives a genuine Boolean, not a string such as "false".
            return Response(
                {"message": "is_active must be true or false"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if user.is_superuser: # Prevents this endpoint from disabling a superuser account.
            return Response(
                {"message": "Cannot change superuser status"},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.is_active = is_active # Django's built-in field controls whether the account is active....
        user.save(update_fields=['is_active']) # Saves only the changed field.....

        return Response(
            {
                "message": "User activated successfully"
                if is_active else "User deactivated successfully",
                "user_id": user.id,
                "username": user.username,
                "is_active": user.is_active
            },
            status=status.HTTP_200_OK
        )


# Admin Feature: Delete User .....................
# Admin Feature: Delete User

class AdminUserDeleteView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    def delete(self, request, user_id):
        user = CustomUser.objects.filter(
            id=user_id
        ).first()

        if not user:
            return Response(
                {"message": "User not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Prevent admin from deleting their own account ......
        if user.id == request.user.id:
            return Response(
                {"message": "You cannot delete your own account"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Protect staff and superuser accounts .......
        if user.is_superuser or user.is_staff:
            return Response(
                {"message": "Cannot delete administrator accounts"},
                status=status.HTTP_400_BAD_REQUEST
            )

        username = user.username

        try:
            user.delete()

        except ProtectedError:
            return Response(
                {
                    "message": "Cannot delete this user because related records exist. Deactivate the account instead."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response(
            {
                "message": "User deleted successfully",
                "username": username
            },
            status=status.HTTP_200_OK
        )

"""In your project, the Order model uses on_delete=models.PROTECT for its user relationship.
That means Django will prevent deletion of a customer who has existing orders."""