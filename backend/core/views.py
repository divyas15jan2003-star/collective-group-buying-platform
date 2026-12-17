from django.db import transaction
from django.db.models import Count, Q
from django.contrib.auth import get_user_model
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.exceptions import PermissionDenied, ValidationError
from .models import *
from .serializers import *
from .permissions import IsAdmin
User=get_user_model()
class RegisterView(APIView):
 permission_classes=[AllowAny]
 def post(self,request):
  s=RegisterSerializer(data=request.data); s.is_valid(raise_exception=True); user=s.save(); return Response(UserSerializer(user).data,status=201)
class MeView(APIView):
 permission_classes=[IsAuthenticated]
 def get(self,request): return Response(UserSerializer(request.user).data)
class CategoryViewSet(viewsets.ReadOnlyModelViewSet): queryset=Category.objects.filter(active=True); serializer_class=CategorySerializer; permission_classes=[AllowAny]
class ProductViewSet(viewsets.ReadOnlyModelViewSet): queryset=Product.objects.filter(active=True).select_related('category'); serializer_class=ProductSerializer; permission_classes=[AllowAny]; search_fields=['name','brand','category__name']; filterset_fields=['category__slug','brand']
class GroupViewSet(viewsets.ModelViewSet):
 queryset = BuyingGroup.objects.select_related('product', 'owner').annotate(_members=Count('members')).all()
 serializer_class = GroupSerializer
 filterset_fields = ['city', 'status', 'product']
 search_fields = ['name', 'product__name', 'product__brand', 'city']
 ordering_fields = ['created_at', 'target_count']

 def get_permissions(self):
  if self.action in ['list', 'retrieve']:
   return [AllowAny()]
  if self.action == 'invite_sellers':
   return [IsAdmin()]
  return [IsAuthenticated()]

 def perform_create(self, serializer):
  if self.request.user.role != 'BUYER':
   raise PermissionDenied('Only buyers can create buying groups.')
  with transaction.atomic():
   category = serializer.validated_data.get('_resolved_category')
   if category:
    # Serialize group creation within a category so two simultaneous requests
    # cannot both pass the exact-product/location duplicate check.
    Category.objects.select_for_update().get(pk=category.pk)
   group = serializer.save(owner=self.request.user)
   GroupMember.objects.get_or_create(group=group, buyer=self.request.user)

 def perform_update(self, serializer):
  group = self.get_object()
  if self.request.user.role != 'ADMIN' and group.owner_id != self.request.user.id:
   raise PermissionDenied('Only the group creator or an administrator can edit this group.')
  if group.status != 'FORMING':
   raise ValidationError('Only groups in FORMING status can be edited.')
  serializer.save()

 def perform_destroy(self, instance):
  if self.request.user.role != 'ADMIN' and instance.owner_id != self.request.user.id:
   raise PermissionDenied('Only the group creator or an administrator can cancel this group.')
  if instance.status != 'FORMING':
   raise ValidationError('Only groups in FORMING status can be cancelled.')
  instance.status = 'CANCELLED'
  instance.save(update_fields=['status', 'updated_at'])

 @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
 def join(self, request, pk=None):
  if request.user.role != 'BUYER':
   raise PermissionDenied('Only buyer accounts can join buying groups.')
  with transaction.atomic():
   group = BuyingGroup.objects.select_for_update().get(pk=pk)
   if group.status != 'FORMING':
    raise ValidationError('This group is no longer accepting members.')
   existing = GroupMember.objects.filter(group=group, buyer=request.user).first()
   if existing:
    return Response({'joined': True, 'created': False, 'member_id': existing.id})
   if GroupMember.objects.filter(group=group).count() >= group.maximum_count:
    raise ValidationError({'detail': 'This group has reached its maximum number of buyers.'})
   member = GroupMember.objects.create(group=group, buyer=request.user)
  return Response({'joined': True, 'created': True, 'member_id': member.id}, status=status.HTTP_201_CREATED)

 @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
 def leave(self, request, pk=None):
  if request.user.role != 'BUYER':
   raise PermissionDenied('Only buyers can leave buying groups.')
  with transaction.atomic():
   group = BuyingGroup.objects.select_for_update().get(pk=pk)
   if group.status != 'FORMING':
    raise ValidationError('Membership is locked after a group enters negotiation.')
   membership = GroupMember.objects.filter(group=group, buyer=request.user).first()
   if not membership:
    raise ValidationError('You are not a member of this group.')
   if group.owner_id == request.user.id:
    raise ValidationError('The creator cannot leave their own group. Cancel it or transfer ownership.')
   membership.delete()
  return Response({'left': True})

 @action(detail=True, methods=['get'], permission_classes=[IsAuthenticated])
 def offers(self, request, pk=None):
  group = self.get_object()
  if request.user.role != 'ADMIN' and not group.members.filter(buyer=request.user).exists():
   raise PermissionDenied('Join this group to view its offers.')
  return Response(OfferSerializer(group.offers.filter(active=True).select_related('quotation__invitation__seller'), many=True).data)

 @action(detail=True, methods=['post'], permission_classes=[IsAdmin])
 def invite_sellers(self, request, pk=None):
  group = self.get_object()
  if group.status not in ['FORMING', 'NEGOTIATION']:
   raise ValidationError('Sellers can only be invited while a group is forming or negotiating.')
  ids = request.data.get('seller_ids', [])
  if not isinstance(ids, list) or not ids:
   raise ValidationError({'seller_ids': 'Provide at least one seller ID.'})
  created = []
  for seller in SellerProfile.objects.filter(id__in=ids, verified=True):
   obj, was_created = SellerInvitation.objects.get_or_create(group=group, seller=seller)
   created.append(obj.id)
  if created:
   group.status = 'NEGOTIATION'
   group.save(update_fields=['status', 'updated_at'])
  return Response({'invitation_ids': created})


class SellerOpportunityViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = GroupSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.role != 'SELLER':
            return BuyingGroup.objects.none()

        seller = SellerProfile.objects.filter(
            user=user,
            verified=True
        ).first()

        if not seller:
            return BuyingGroup.objects.none()

        return BuyingGroup.objects.filter(
            status__in=['FORMING', 'NEGOTIATION']
        ).select_related(
            'product',
            'owner'
        ).annotate(
            _members=Count('members')
        ).order_by('-created_at')

    
    @action(detail=True, methods=['post'])
    def interest(self, request, pk=None):
        if request.user.role != 'SELLER':
            raise PermissionDenied('Only sellers can express interest.')

        seller = SellerProfile.objects.filter(
            user=request.user,
            verified=True
        ).first()

        if not seller:
            raise PermissionDenied(
                'Your seller account must be verified first.'
            )

        with transaction.atomic():
            group = BuyingGroup.objects.select_for_update().get(pk=pk)

            if group.status not in ['FORMING', 'NEGOTIATION']:
                raise ValidationError(
                    'This buying group is no longer accepting seller interest.'
                )

            invitation, created = SellerInvitation.objects.get_or_create(
                group=group,
                seller=seller,
                defaults={'status': 'INVITED'}
            )

            if not created and invitation.status in ['DECLINED', 'EXPIRED']:
                raise ValidationError(
                    'You have already closed your participation in this group.'
                )

            notification_title = 'A seller is interested in your group'
            notification_message = (
                f'{seller.business_name} has expressed interest in supplying '
                f'your buying group: {group.name}. '
                'You will be notified when the seller submits a quotation.'
            )

            # Notify every buyer who is currently a member of this group.
            for member in group.members.select_related('buyer'):
                Notification.objects.get_or_create(
                    user=member.buyer,
                    title=notification_title,
                    message=notification_message
                )

        return Response({
            'interested': True,
            'created': created,
            'invitation_id': invitation.id,
            'notified_buyers': group.members.count(),
            'message': (
                'Your interest has been recorded. '
                'The buying group members have been notified. '
                'You can now submit a quotation.'
            )
        }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

class SellerProfileViewSet(viewsets.ReadOnlyModelViewSet):
 serializer_class=SellerProfileSerializer
 permission_classes=[IsAdmin]
 queryset=SellerProfile.objects.select_related('user').all()
 @action(detail=True,methods=['post'])
 def verify(self,request,pk=None):
  seller=self.get_object(); seller.verified=bool(request.data.get('verified',True)); seller.save(update_fields=['verified']); return Response(SellerProfileSerializer(seller).data)

class SellerInvitationViewSet(viewsets.ReadOnlyModelViewSet):
 serializer_class=InvitationSerializer; permission_classes=[IsAuthenticated]
 def get_queryset(self):
  if self.request.user.role=='ADMIN': return SellerInvitation.objects.select_related('group','seller')
  if self.request.user.role=='SELLER': return SellerInvitation.objects.filter(seller__user=self.request.user).select_related('group','seller')
  return SellerInvitation.objects.none()
 @action(detail=True,methods=['post'])
 def decline(self,request,pk=None):
  obj=self.get_object(); obj.status='DECLINED'; obj.save(update_fields=['status']); return Response({'status':obj.status})
class QuotationViewSet(viewsets.ModelViewSet):
 serializer_class=QuotationSerializer; permission_classes=[IsAuthenticated]; http_method_names=['get','post','patch','head','options']
 def get_queryset(self):
  qs=Quotation.objects.select_related('invitation__group','invitation__seller__user')
  if self.request.user.role=='ADMIN': return qs
  if self.request.user.role=='SELLER': return qs.filter(invitation__seller__user=self.request.user)
  return qs.none()
 def perform_create(self,serializer):
  if self.request.user.role!='SELLER': raise PermissionDenied()
  invitation=serializer.validated_data['invitation']
  if invitation.seller.user_id!=self.request.user.id: raise PermissionDenied()
  if invitation.status in ['DECLINED','EXPIRED']: raise ValidationError('Invitation is closed.')
  quotation=serializer.save(); invitation.status='QUOTED'; invitation.save(update_fields=['status'])
 def perform_update(self,serializer):
  obj=self.get_object()
  if self.request.user.role!='ADMIN' and obj.invitation.seller.user_id!=self.request.user.id: raise PermissionDenied()
  if obj.status!='SUBMITTED' and self.request.user.role!='ADMIN': raise ValidationError('Only submitted quotations can be edited.')
  serializer.save(version=obj.version+1)
 @action(detail=True,methods=['post'],permission_classes=[IsAdmin])
 def review(self,request,pk=None):
  q=self.get_object(); decision=request.data.get('decision')
  if decision not in ['APPROVED','REJECTED','REVISION']: raise ValidationError('Invalid decision.')
  q.status=decision; q.save(update_fields=['status']); return Response(QuotationSerializer(q).data)
 @action(detail=True,methods=['post'],permission_classes=[IsAdmin])
 def publish(self,request,pk=None):
  q=self.get_object()
  if q.status!='APPROVED': raise ValidationError('Only approved quotations can be published.')
  with transaction.atomic():
   offer,created=GroupOffer.objects.get_or_create(quotation=q,group=q.invitation.group,defaults={'published_by':request.user})
   group=q.invitation.group; group.status='OFFERS'; group.save(update_fields=['status'])
   for member in group.members.select_related('buyer'):
    Notification.objects.get_or_create(user=member.buyer,title='A group offer is available',defaults={'message':f'A seller offer is available for {group.name}.'})
  return Response(OfferSerializer(offer).data,status=201 if created else 200)
class OfferViewSet(viewsets.ReadOnlyModelViewSet):
 serializer_class=OfferSerializer; permission_classes=[IsAuthenticated]
 def get_queryset(self):
  qs=GroupOffer.objects.filter(active=True).select_related('quotation__invitation__seller','group')
  if self.request.user.role=='ADMIN': return qs
  if self.request.user.role=='SELLER': return qs.filter(quotation__invitation__seller__user=self.request.user)
  return qs.filter(group__members__buyer=self.request.user).distinct()
 @action(detail=True,methods=['post'])
 def respond(self,request,pk=None):
  offer=self.get_object(); user=request.user
  if user.role!='BUYER' or not offer.group.members.filter(buyer=user).exists(): raise PermissionDenied()
  choice=request.data.get('status')
  if choice not in ['ACCEPTED','REJECTED']: raise ValidationError('Choose ACCEPTED or REJECTED.')
  with transaction.atomic():
   response,_=OfferResponse.objects.update_or_create(offer=offer,buyer=user,defaults={'status':choice})
   if choice=='ACCEPTED': Purchase.objects.get_or_create(response=response)
  return Response({'response_id':response.id,'status':response.status})
class PurchaseViewSet(viewsets.ReadOnlyModelViewSet):
 serializer_class=PurchaseSerializer; permission_classes=[IsAuthenticated]
 def get_queryset(self):
  qs=Purchase.objects.select_related('response__buyer','response__offer__group','response__offer__quotation__invitation__seller')
  if self.request.user.role=='ADMIN': return qs
  if self.request.user.role=='SELLER': return qs.filter(response__offer__quotation__invitation__seller__user=self.request.user)
  return qs.filter(response__buyer=self.request.user)
 @action(detail=True,methods=['post'],permission_classes=[IsAdmin])
 def update_status(self,request,pk=None):
  obj=self.get_object(); new=request.data.get('status')
  if new not in dict(Purchase.STATUS): raise ValidationError('Invalid purchase status.')
  obj.status=new; obj.cancellation_reason=request.data.get('cancellation_reason',''); obj.save(); return Response(PurchaseSerializer(obj).data)
class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
 serializer_class=NotificationSerializer; permission_classes=[IsAuthenticated]
 def get_queryset(self): return Notification.objects.filter(user=self.request.user)
 @action(detail=True,methods=['post'])
 def mark_read(self,request,pk=None):
  obj=self.get_object(); obj.read=True; obj.save(update_fields=['read']); return Response({'read':True})
class DashboardView(APIView):
 permission_classes=[IsAuthenticated]
 def get(self,request):
  u=request.user
  if u.role=='ADMIN': data={'buyers':User.objects.filter(role='BUYER').count(),'sellers':SellerProfile.objects.count(),'pending_sellers':SellerProfile.objects.filter(verified=False).count(),'groups':BuyingGroup.objects.count(),'active_groups':BuyingGroup.objects.filter(status__in=['FORMING','NEGOTIATION']).count(),'quotations':Quotation.objects.count(),'purchases':Purchase.objects.count()}
  elif u.role=='SELLER': data={'invitations':SellerInvitation.objects.filter(seller__user=u).count(),'quotations':Quotation.objects.filter(invitation__seller__user=u).count(),'purchases':Purchase.objects.filter(response__offer__quotation__invitation__seller__user=u).count()}
  else: data={'groups':GroupMember.objects.filter(buyer=u).count(),'active_groups':GroupMember.objects.filter(buyer=u,group__status__in=['FORMING','NEGOTIATION']).count(),'accepted_offers':OfferResponse.objects.filter(buyer=u,status='ACCEPTED').count(),'purchases':Purchase.objects.filter(response__buyer=u).count()}
  return Response({'role':u.role,'metrics':data})
