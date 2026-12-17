from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.utils.text import slugify
from .models import *
User = get_user_model()
GROUP_CREATION_CATEGORIES = {
    'Electronics', 'Automobiles', 'Home & Living', 'Fashion & Lifestyle',
    'Sports & Fitness', 'Office & Technology', 'Building & Construction',
    'Agriculture & Garden', 'Others',
}

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id','username','email','first_name','last_name','role','phone','city']

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    business_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    class Meta:
        model = User
        fields = ['username','email','password','first_name','last_name','role','phone','city','business_name']
    def validate(self, data):
        role = data.get('role', 'BUYER')
        business = (data.get('business_name') or '').strip()
        if role == 'ADMIN':
            raise serializers.ValidationError({'role':'Public registration cannot create administrators.'})
        if role == 'SELLER' and not business:
            raise serializers.ValidationError({'business_name':'Business name is required for sellers.'})
        return data
    def create(self, validated_data):
        business = (validated_data.pop('business_name', '') or '').strip()
        user = User.objects.create_user(**validated_data)
        if user.role == 'SELLER':
            SellerProfile.objects.create(user=user, business_name=business)
        return user

class CategorySerializer(serializers.ModelSerializer):
    class Meta: model = Category; fields = '__all__'
class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    product_name = serializers.SerializerMethodField()
    def get_product_name(self, obj): return str(obj)
    class Meta: model = Product; fields = ['id','category','category_name','brand','name','product_name','description','image_url','attributes']
class GroupSerializer(serializers.ModelSerializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all(), required=False)
    city = serializers.CharField(required=False, allow_blank=True)
    requirements = serializers.JSONField(required=False)
    product_name = serializers.SerializerMethodField()
    owner_name = serializers.CharField(source='owner.username', read_only=True)
    interested_count = serializers.IntegerField(read_only=True)
    verified_count = serializers.IntegerField(read_only=True)
    joined = serializers.SerializerMethodField()
    category = serializers.CharField(write_only=True, required=False, max_length=100)
    product_type = serializers.CharField(write_only=True, required=False, max_length=160)
    brand = serializers.CharField(write_only=True, required=False, max_length=100)
    product_model = serializers.CharField(write_only=True, required=False, allow_blank=True, max_length=160)
    state = serializers.CharField(write_only=True, required=False, max_length=100)
    district = serializers.CharField(write_only=True, required=False, max_length=100)
    taluk = serializers.CharField(write_only=True, required=False, max_length=100)
    state_code = serializers.CharField(write_only=True, required=False)
    district_code = serializers.CharField(write_only=True, required=False)
    taluk_code = serializers.CharField(write_only=True, required=False)
    location_state = serializers.CharField(source='requirements.location.state', read_only=True)
    location_district = serializers.CharField(source='requirements.location.district', read_only=True)
    location_taluk = serializers.CharField(source='requirements.location.taluk', read_only=True)

    class Meta:
        model = BuyingGroup
        fields = ['id','name','product','product_name','category','product_type','brand','product_model',
                  'city','state','district','taluk','state_code','district_code','taluk_code',
                  'location_state','location_district','location_taluk','requirements',
                  'target_count','maximum_count','deadline','status','owner','owner_name',
                  'interested_count','verified_count','joined','created_at','updated_at']
        read_only_fields = ['owner','status','created_at','updated_at','location_state','location_district','location_taluk']

    def get_product_name(self, obj):
        details = obj.requirements or {}
        label = ' '.join(x for x in [details.get('brand'), details.get('product_model') or details.get('product_type'), obj.product.name if not details.get('product_type') else ''] if x)
        return label or str(obj.product)

    def validate_name(self, value):
        normalized = ' '.join(value.split())
        if not normalized:
            raise serializers.ValidationError('Group name is required.')
        matches = BuyingGroup.objects.filter(name__iexact=normalized)
        if self.instance:
            matches = matches.exclude(pk=self.instance.pk)
        # Preserve the legacy API's duplicate-name rejection. The new buyer
        # wizard may create another same-product group when the prior one is full;
        # create() then assigns a unique display suffix.
        if matches.exists() and ('product' in self.initial_data or self.instance):
            raise serializers.ValidationError('A buying group with this name already exists. Please choose a different name.')
        return normalized

    def validate(self, attrs):
        target = attrs.get('target_count', getattr(self.instance, 'target_count', 10))
        maximum = attrs.get('maximum_count', getattr(self.instance, 'maximum_count', 50))
        if target > maximum:
            raise serializers.ValidationError({'maximum_count': 'Maximum buyers cannot be lower than the target.'})
        if maximum > 500:
            raise serializers.ValidationError({'maximum_count': 'Maximum buyers cannot exceed 500.'})
        if self.instance is None and not attrs.get('product'):
            required = ['category','product_type','brand','state','district','taluk','state_code','district_code','taluk_code']
            missing = [key for key in required if not str(attrs.get(key, '')).strip()]
            if missing:
                raise serializers.ValidationError({key: 'This field is required.' for key in missing})
            category_name = attrs['category'].strip()
            product_type = attrs['product_type'].strip()
            brand = attrs['brand'].strip()
            if category_name not in GROUP_CREATION_CATEGORIES:
                raise serializers.ValidationError({'category': 'Please select a category from the COLLECTIVE catalogue.'})
            if not product_type or not brand:
                raise serializers.ValidationError({'product_type': 'Product type and brand are required.'})
            category, _ = Category.objects.get_or_create(
                slug=slugify(category_name),
                defaults={'name': category_name, 'active': True}
            )
            if not category.active:
                raise serializers.ValidationError({'category': 'This product category is currently unavailable.'})
            product_lookup_name = str(attrs.get('product_model', '')).strip() or product_type
            product = Product.objects.filter(category=category, brand__iexact=brand, name__iexact=product_lookup_name, active=True).first()
            if product:
                candidates = BuyingGroup.objects.filter(product=product, status__in=['FORMING','NEGOTIATION','OFFERS']).order_by('-created_at')
                loc = {'state_code': str(attrs['state_code']), 'district_code': str(attrs['district_code']), 'taluk_code': str(attrs['taluk_code'])}
                for group in candidates:
                    saved = (group.requirements or {}).get('location', {})
                    saved_model = str((group.requirements or {}).get('product_model', '')).strip().casefold()
                    requested_model = str(attrs.get('product_model', '')).strip().casefold()
                    if all(str(saved.get(k, '')) == v for k, v in loc.items()) and saved_model == requested_model:
                        members = group.members.count()
                        if members < group.maximum_count:
                            raise serializers.ValidationError({
                                'detail': 'A group for this product and exact location already exists. Join the existing group instead.',
                                'existing_group_id': group.id,
                                'existing_group_name': group.name,
                                'existing_group_members': members,
                                'existing_group_capacity': group.maximum_count,
                            })
            attrs['_resolved_category'] = category
        return attrs

    def create(self, validated_data):
        if '_resolved_category' in validated_data:
            category = validated_data.pop('_resolved_category')
            product_type = validated_data.pop('product_type').strip()
            brand = validated_data.pop('brand').strip()
            product_model = validated_data.pop('product_model', '').strip()
            state = validated_data.pop('state').strip()
            district = validated_data.pop('district').strip()
            taluk = validated_data.pop('taluk').strip()
            state_code = str(validated_data.pop('state_code'))
            district_code = str(validated_data.pop('district_code'))
            taluk_code = str(validated_data.pop('taluk_code'))
            validated_data.pop('category', None)
            product_catalog_name = product_model or product_type
            product, _ = Product.objects.get_or_create(
                category=category, brand__iexact=brand, name__iexact=product_catalog_name,
                defaults={'category': category, 'brand': brand, 'name': product_catalog_name,
                    'description': f'Buyer-requested group product type: {product_type}',
                    'attributes': {'catalog_source': 'buyer_group_creation', 'product_type': product_type}}
            )
            location = {'state': state, 'district': district, 'taluk': taluk,
                'state_code': state_code, 'district_code': district_code, 'taluk_code': taluk_code}
            requested_model = product_model.casefold()
            for existing_group in BuyingGroup.objects.filter(
                product=product, status__in=['FORMING','NEGOTIATION','OFFERS']
            ).order_by('-created_at'):
                saved = (existing_group.requirements or {}).get('location', {})
                saved_model = str((existing_group.requirements or {}).get('product_model', '')).strip().casefold()
                if (all(str(saved.get(k, '')) == str(location[k]) for k in ['state_code','district_code','taluk_code'])
                    and saved_model == requested_model):
                    members = existing_group.members.count()
                    if members < existing_group.maximum_count:
                        raise serializers.ValidationError({
                            'detail': 'A group for this product and exact location already exists. Join the existing group instead.',
                            'existing_group_id': existing_group.id,
                            'existing_group_name': existing_group.name,
                            'existing_group_members': members,
                            'existing_group_capacity': existing_group.maximum_count,
                        })
            requirements = validated_data.pop('requirements', {}) or {}
            requirements.update({
                'product_type': product_type, 'brand': brand, 'product_model': product_model,
                'location': location
            })
            validated_data['product'] = product
            validated_data['city'] = taluk
            validated_data['requirements'] = requirements
        # Keep the existing case-insensitive unique-name feature while allowing a
        # second group for a full product/location group by suffixing its display name.
        base_name = validated_data.get('name', 'Buying group')
        candidate = base_name
        suffix = 2
        while BuyingGroup.objects.filter(name__iexact=candidate).exists():
            candidate = f'{base_name} — Group {suffix}'
            suffix += 1
        validated_data['name'] = candidate
        return super().create(validated_data)

    def get_joined(self, obj):
        request = self.context.get('request')
        return bool(request and request.user.is_authenticated and obj.members.filter(buyer=request.user).exists())

class InvitationSerializer(serializers.ModelSerializer):
    group_name = serializers.CharField(source='group.name',read_only=True)
    seller_name = serializers.CharField(source='seller.business_name',read_only=True)
    class Meta: model = SellerInvitation; fields = ['id','group','group_name','seller','seller_name','status','deadline','created_at']
class QuotationSerializer(serializers.ModelSerializer):
    seller_name = serializers.CharField(source='invitation.seller.business_name',read_only=True)
    group_name = serializers.CharField(source='invitation.group.name',read_only=True)
    final_price = serializers.DecimalField(max_digits=13,decimal_places=2,read_only=True)
    class Meta:
        model = Quotation
        fields = ['id','invitation','seller_name','group_name','base_price','group_discount','taxes','insurance','registration','other_charges','benefits','minimum_buyers','maximum_quantity','validity_until','delivery_timeline','terms','status','version','final_price','created_at']
        read_only_fields = ['status','version']
    def validate(self,data):
        base=data.get('base_price',getattr(self.instance,'base_price',0)); discount=data.get('group_discount',getattr(self.instance,'group_discount',0))
        if discount > base: raise serializers.ValidationError({'group_discount':'Discount cannot exceed base price.'})
        return data
class OfferSerializer(serializers.ModelSerializer):
    seller_name = serializers.CharField(source='quotation.invitation.seller.business_name',read_only=True)
    final_price = serializers.DecimalField(source='quotation.final_price',max_digits=13,decimal_places=2,read_only=True)
    group_name = serializers.CharField(source='group.name',read_only=True)
    class Meta: model=GroupOffer; fields=['id','group','group_name','quotation','seller_name','final_price','published_at','active']
class PurchaseSerializer(serializers.ModelSerializer):
    buyer = serializers.CharField(source='response.buyer.username',read_only=True)
    seller = serializers.CharField(source='response.offer.quotation.invitation.seller.business_name',read_only=True)
    group = serializers.CharField(source='response.offer.group.name',read_only=True)
    class Meta: model=Purchase; fields=['id','buyer','seller','group','status','cancellation_reason','created_at','updated_at']
class NotificationSerializer(serializers.ModelSerializer):
    class Meta: model=Notification; fields='__all__'


class SellerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = SellerProfile
        fields = [
            'id',
            'user',
            'business_name',
            'business_type',
            'address',
            'gstin',
            'verified',
            'created_at',
        ]
        read_only_fields = ['id', 'user', 'verified', 'created_at']
