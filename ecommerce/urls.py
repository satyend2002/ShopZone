"""
URL configuration for ecommerce project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

import logging
import os
from django.conf import settings
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse
from django.db import connection

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView
)

logger = logging.getLogger(__name__)



def database_diagnostic(request):
    database_config = settings.DATABASES['default']

    diagnostics = {
        "database_url_present": bool(os.getenv("DATABASE_URL")),
        "configured_engine": database_config.get("ENGINE"),
        "database_host_configured": bool(database_config.get("HOST")),
    }

    try:
        connection.ensure_connection()

        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()

        return JsonResponse({
            "status": "success",
            "database": connection.vendor,
            "diagnostics": diagnostics,
            "message": "Database connection successful."
        })

    except Exception:
        logger.exception("ShopZone database diagnostic failed.")

        return JsonResponse({
            "status": "error",
            "diagnostics": diagnostics,
            "message": "Database connection failed."
        }, status=503)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('Accounts/', include('Accounts.urls')),
    path('Products/', include('Products.urls')),
    path('Cart/', include('Cart.urls')),
    path('Orders/', include('Orders.urls')),
    path('api/Token/', TokenObtainPairView.as_view(), name='Pair_view'),
    path('api/Token/Refresh/', TokenRefreshView.as_view(), name='Token_refresh'),

    # Temporary diagnostic endpoint
    path('__diagnostics__/', database_diagnostic),
]

