from rest_framework import serializers
from .models import CustomUser

# Our registration API should allow two types of users: Vendor, Customer ...
## 1st approach .................................
# class RegisterSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = CustomUser
#         fields = ['id', 'email', 'username', 'password', 'role', 'phone']
#         extra_kwargs = {'email': {'required': True},
#                         'password': {'write_only': True}
#                         }
#
#     def create(self, validated_data): # customizing user creation ....
#         user = CustomUser(
#             username = validated_data('username'),
#             role = validated_data.get('role'),
#             phone = validated_data.get('phone'),
#         )
#         user.set_password(validated_data('password'))
#         user.save()
#         return user


## 2nd approach ......
class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(min_length=8, write_only=True)
    ## min_length=8: Password must contain at least 8 characters.
    ## write_only=True: Password is accepted in POST requests during registration but never included in the serialized response.
    class Meta:
        model = CustomUser
        fields = ['id', 'email', 'username', 'password', 'role', 'phone']
        extra_kwargs = {'email': {'required': True}}

    def create(self, validated_data): # customizing user creation ....
        password = validated_data.pop('password') # removing password from validate data and returns .....
        user = CustomUser(**validated_data) ## unpacking the dict key-value pairs as keyword arguments.....
        user.set_password(password)
        user.save()
        return user



class AdminUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = [
            'id',
            'username',
            'email',
            'role',
            'phone',
            'is_active',
            'date_joined'
        ]
        read_only_fields = fields



"""RegisterSerializer	 -   Register new customers/vendors
AdminUserSerializer   - 	Display user information to admin"""