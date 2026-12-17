
from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from core.views import (
    CategoryViewSet,
    ProductViewSet,
    GroupViewSet,
    SellerInvitationViewSet,
    QuotationViewSet,
    OfferViewSet,
    PurchaseViewSet,
    NotificationViewSet,
    DashboardView,
    RegisterView,
    MeView,
    SellerProfileViewSet,
    SellerOpportunityViewSet,
)

router = DefaultRouter()

router.register('categories', CategoryViewSet)
router.register('products', ProductViewSet)
router.register('groups', GroupViewSet)
router.register('admin/sellers', SellerProfileViewSet, basename='admin-sellers')
router.register('seller/invitations', SellerInvitationViewSet, basename='invitations')
router.register('seller/quotations', QuotationViewSet, basename='quotations')
router.register('seller/opportunities', SellerOpportunityViewSet, basename='seller-opportunities')
router.register('offers', OfferViewSet, basename='offers')
router.register('purchases', PurchaseViewSet, basename='purchases')
router.register('notifications', NotificationViewSet, basename='notifications')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/auth/register/', RegisterView.as_view()),
    path('api/v1/auth/login/', TokenObtainPairView.as_view()),
    path('api/v1/auth/refresh/', TokenRefreshView.as_view()),
    path('api/v1/me/', MeView.as_view()),
    path('api/v1/dashboard/', DashboardView.as_view()),
    path('api/v1/', include(router.urls)),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/schema/swagger-ui/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
]
