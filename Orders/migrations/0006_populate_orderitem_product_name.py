
from django.db import migrations


def populate_product_name(apps, schema_editor):

    OrderItem = apps.get_model('Orders', 'OrderItem')

    db_alias = schema_editor.connection.alias

    order_items = OrderItem.objects.using(db_alias).all()

    for item in order_items:

        if item.product_id:

            item.product_name = item.product.name

        else:

            item.product_name = "Product no longer available"

        item.save(update_fields=['product_name'])


class Migration(migrations.Migration):
    dependencies = [
        ('Orders', '0005_alter_order_id_alter_orderitem_id'),
    ]

    operations = [
        migrations.RunPython(
            populate_product_name,
            migrations.RunPython.noop
        ),
    ]
