from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from core.models import Category, Product, SellerProfile, BuyingGroup, GroupMember, SellerInvitation, Notification
User = get_user_model()

class Command(BaseCommand):
    help = 'Create local demo accounts, products, buying groups and seller invitations.'
    def handle(self, *args, **opts):
        password = 'CollectiveDemo!2026'
        admin, _ = User.objects.get_or_create(username='admin', defaults={'email':'admin@collective.local','role':'ADMIN','is_staff':True,'is_superuser':True,'city':'Bengaluru'})
        admin.email='admin@collective.local'; admin.role='ADMIN'; admin.is_staff=True; admin.is_superuser=True; admin.set_password(password); admin.save()
        buyer, _ = User.objects.get_or_create(username='buyer', defaults={'email':'buyer@collective.local','role':'BUYER','city':'Bengaluru'})
        buyer.email='buyer@collective.local'; buyer.role='BUYER'; buyer.city='Bengaluru'; buyer.set_password(password); buyer.save()
        seller, _ = User.objects.get_or_create(username='seller', defaults={'email':'seller@collective.local','role':'SELLER','city':'Bengaluru'})
        seller.email='seller@collective.local'; seller.role='SELLER'; seller.city='Bengaluru'; seller.set_password(password); seller.save()
        profile, _ = SellerProfile.objects.get_or_create(user=seller, defaults={'business_name':'Bengaluru Auto Hub','verified':True})
        profile.verified=True; profile.save()
        launch_categories = [
            ('Electronics','electronics'), ('Automobiles','automobiles'),
            ('Home & Living','home-living'), ('Fashion & Lifestyle','fashion-lifestyle'),
            ('Sports & Fitness','sports-fitness'), ('Office & Technology','office-technology'),
            ('Building & Construction','building-construction'),
            ('Agriculture & Garden','agriculture-garden'), ('Others','others'),
        ]
        for category_name, slug in launch_categories:
            Category.objects.get_or_create(slug=slug, defaults={'name': category_name})

        samples = [
            ('Cars','cars',[('Hyundai','Creta'),('Tata','Nexon'),('Maruti Suzuki','Brezza')]),
            ('Electronics','electronics',[('Apple','iPhone 16'),('Dell','Inspiron 14')]),
            ('Home appliances','home-appliances',[('LG','Washing Machine')]),
            ('Furniture','furniture',[('Wakefit','Queen Bed')]),
        ]
        for category_name, slug, products in samples:
            category, _ = Category.objects.get_or_create(slug=slug, defaults={'name':category_name})
            for brand, name in products:
                Product.objects.get_or_create(category=category, brand=brand, name=name)
        for product in Product.objects.all()[:7]:
            group, _ = BuyingGroup.objects.get_or_create(
                name=f'{product.brand} {product.name} — Bengaluru buyers', product=product, city='Bengaluru',
                defaults={'owner':buyer,'target_count':15,'maximum_count':50,'requirements':{'timeline':'Within 30 days'}}
            )
            GroupMember.objects.get_or_create(group=group, buyer=buyer, defaults={'contact_verified':True,'purchase_ready':True})
            SellerInvitation.objects.get_or_create(group=group, seller=profile)
        Notification.objects.get_or_create(user=buyer,title='Welcome to COLLECTIVE',defaults={'message':'Explore a group and combine your buying power.'})
        self.stdout.write(self.style.SUCCESS('Demo data ready. Demo password: ' + password))
        self.stdout.write('Accounts: admin / buyer / seller')
