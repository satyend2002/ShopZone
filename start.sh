#!/bin/sh
set -e

echo "Starting ShopZone deployment..."

echo "Running database migrations..."
python manage.py migrate --noinput

if [ "$RUN_DB_DIAGNOSTIC" = "true" ]; then
    echo "Running production database diagnostic..."
    python manage.py check_production_db
fi

if [ "$RUN_PROMOTE_ADMIN" = "true" ]; then
    echo "Promoting production admin account..."
    python manage.py promote_admin
fi

echo "Collecting static files..."
python manage.py collectstatic --noinput

echo "Starting Gunicorn..."
exec gunicorn ecommerce.wsgi:application --bind 0.0.0.0:8000