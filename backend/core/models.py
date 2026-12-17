from django.db import models
from django.contrib.auth.models import AbstractUser
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
from django.db.models.functions import Lower

class User(AbstractUser):
    ROLE_CHOICES=[('BUYER','Buyer'),('SELLER','Seller'),('ADMIN','Admin')]
    role=models.CharField(max_length=10,choices=ROLE_CHOICES,default='BUYER',db_index=True)
    phone=models.CharField(max_length=20,blank=True)
    city=models.CharField(max_length=100,blank=True)

class SellerProfile(models.Model):
    user=models.OneToOneField(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name='seller_profile')
    business_name=models.CharField(max_length=180)
    business_type=models.CharField(max_length=80,default='Dealership')
    address=models.TextField(blank=True)
    gstin=models.CharField(max_length=20,blank=True)
    verified=models.BooleanField(default=False)
    created_at=models.DateTimeField(auto_now_add=True)
    def __str__(self): return self.business_name

class Category(models.Model):
    name=models.CharField(max_length=100,unique=True)
    slug=models.SlugField(unique=True)
    icon=models.CharField(max_length=40,default='package')
    active=models.BooleanField(default=True)
    def __str__(self): return self.name

class Product(models.Model):
    category=models.ForeignKey(Category,on_delete=models.PROTECT,related_name='products')
    brand=models.CharField(max_length=100)
    name=models.CharField(max_length=160)
    description=models.TextField(blank=True)
    image_url=models.URLField(blank=True)
    attributes=models.JSONField(default=dict,blank=True)
    active=models.BooleanField(default=True)
    created_at=models.DateTimeField(auto_now_add=True)
    class Meta: ordering=['brand','name']
    def __str__(self): return f'{self.brand} {self.name}'

class BuyingGroup(models.Model):
    STATUS=[('FORMING','Forming'),('NEGOTIATION','Seller negotiation'),('OFFERS','Offers published'),('COMPLETED','Completed'),('EXPIRED','Expired'),('CANCELLED','Cancelled')]
    name=models.CharField(max_length=180)
    product=models.ForeignKey(Product,on_delete=models.PROTECT,related_name='groups')
    city=models.CharField(max_length=100,db_index=True)
    requirements=models.JSONField(default=dict,blank=True)
    target_count=models.PositiveIntegerField(default=10,validators=[MinValueValidator(2)])
    maximum_count=models.PositiveIntegerField(default=50,validators=[MinValueValidator(2)])
    deadline=models.DateField(null=True,blank=True)
    status=models.CharField(max_length=20,choices=STATUS,default='FORMING',db_index=True)
    owner=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.PROTECT,related_name='owned_groups')
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at=models.DateTimeField(auto_now=True)
    class Meta:
        constraints = [
            models.UniqueConstraint(Lower('name'), name='unique_buying_group_name_ci'),
            models.CheckConstraint(condition=models.Q(target_count__lte=models.F('maximum_count')), name='group_target_lte_maximum'),
        ]
        indexes = [
            models.Index(fields=['city', 'status'], name='group_city_status_idx'),
            models.Index(fields=['product', 'status'], name='group_product_status_idx'),
        ]
    @property
    def interested_count(self): return self.members.count()
    @property
    def verified_count(self): return self.members.filter(contact_verified=True).count()
    def __str__(self): return self.name

class GroupMember(models.Model):
    group=models.ForeignKey(BuyingGroup,on_delete=models.CASCADE,related_name='members')
    buyer=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name='group_memberships')
    contact_verified=models.BooleanField(default=False)
    purchase_ready=models.BooleanField(default=False)
    joined_at=models.DateTimeField(auto_now_add=True)
    class Meta:
        constraints=[models.UniqueConstraint(fields=['group','buyer'],name='unique_group_buyer')]

class SellerInvitation(models.Model):
    STATUS=[('INVITED','Invited'),('VIEWED','Viewed'),('QUOTED','Quotation submitted'),('DECLINED','Declined'),('EXPIRED','Expired')]
    group=models.ForeignKey(BuyingGroup,on_delete=models.CASCADE,related_name='invitations')
    seller=models.ForeignKey(SellerProfile,on_delete=models.CASCADE,related_name='invitations')
    status=models.CharField(max_length=20,choices=STATUS,default='INVITED')
    deadline=models.DateTimeField(null=True,blank=True)
    created_at=models.DateTimeField(auto_now_add=True)
    class Meta: constraints=[models.UniqueConstraint(fields=['group','seller'],name='unique_group_seller_invitation')]

class Quotation(models.Model):
    STATUS=[('SUBMITTED','Submitted'),('APPROVED','Approved'),('REJECTED','Rejected'),('REVISION','Revision requested')]
    invitation=models.OneToOneField(SellerInvitation,on_delete=models.CASCADE,related_name='quotation')
    base_price=models.DecimalField(max_digits=13,decimal_places=2,validators=[MinValueValidator(0)])
    group_discount=models.DecimalField(max_digits=13,decimal_places=2,default=0,validators=[MinValueValidator(0)])
    taxes=models.DecimalField(max_digits=13,decimal_places=2,default=0,validators=[MinValueValidator(0)])
    insurance=models.DecimalField(max_digits=13,decimal_places=2,default=0,validators=[MinValueValidator(0)])
    registration=models.DecimalField(max_digits=13,decimal_places=2,default=0,validators=[MinValueValidator(0)])
    other_charges=models.DecimalField(max_digits=13,decimal_places=2,default=0,validators=[MinValueValidator(0)])
    benefits=models.TextField(blank=True)
    minimum_buyers=models.PositiveIntegerField(default=1)
    maximum_quantity=models.PositiveIntegerField(default=100)
    validity_until=models.DateField(null=True,blank=True)
    delivery_timeline=models.CharField(max_length=120,blank=True)
    terms=models.TextField(blank=True)
    status=models.CharField(max_length=12,choices=STATUS,default='SUBMITTED')
    version=models.PositiveIntegerField(default=1)
    created_at=models.DateTimeField(auto_now_add=True)
    @property
    def final_price(self): return self.base_price-self.group_discount+self.taxes+self.insurance+self.registration+self.other_charges

class GroupOffer(models.Model):
    quotation=models.ForeignKey(Quotation,on_delete=models.PROTECT,related_name='offers')
    group=models.ForeignKey(BuyingGroup,on_delete=models.CASCADE,related_name='offers')
    published_by=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.PROTECT)
    published_at=models.DateTimeField(auto_now_add=True)
    active=models.BooleanField(default=True)

class OfferResponse(models.Model):
    STATUS=[('ACCEPTED','Accepted'),('REJECTED','Rejected'),('WITHDRAWN','Withdrawn')]
    offer=models.ForeignKey(GroupOffer,on_delete=models.CASCADE,related_name='responses')
    buyer=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name='offer_responses')
    status=models.CharField(max_length=12,choices=STATUS)
    responded_at=models.DateTimeField(auto_now=True)
    class Meta: constraints=[models.UniqueConstraint(fields=['offer','buyer'],name='unique_offer_buyer_response')]

class Purchase(models.Model):
    STATUS=[('LEAD','Lead created'),('CONTACTED','Seller contacted'),('CONFIRMED','Purchase confirmed'),('COMPLETED','Purchased'),('CANCELLED','Cancelled')]
    response=models.OneToOneField(OfferResponse,on_delete=models.PROTECT,related_name='purchase')
    status=models.CharField(max_length=12,choices=STATUS,default='LEAD')
    cancellation_reason=models.TextField(blank=True)
    updated_at=models.DateTimeField(auto_now=True)
    created_at=models.DateTimeField(auto_now_add=True)

class Notification(models.Model):
    user=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name='notifications')
    title=models.CharField(max_length=180)
    message=models.TextField()
    read=models.BooleanField(default=False)
    created_at=models.DateTimeField(auto_now_add=True)
    class Meta: ordering=['-created_at']
