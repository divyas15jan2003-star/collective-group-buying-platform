from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import *
admin.site.register(User,UserAdmin)
for model in [SellerProfile,Category,Product,BuyingGroup,GroupMember,SellerInvitation,Quotation,GroupOffer,OfferResponse,Purchase,Notification]: admin.site.register(model)
