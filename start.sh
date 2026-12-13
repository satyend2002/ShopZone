
#!/bin/sh
set -e

echo "Starting ShopZone deployment..."

echo "Running database migrations..."
python manage.py migrate --noinput

echo "Starting Gunicorn..."
exec gunicorn ecommerce.wsgi:application --bind 0.0.0.0:8000
