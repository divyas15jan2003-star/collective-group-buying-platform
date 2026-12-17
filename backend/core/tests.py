from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from .models import Category, Product, BuyingGroup, GroupMember

User = get_user_model()


class MarketplaceTests(TestCase):
    def setUp(self):
        self.buyer = User.objects.create_user(
            'buyer1', password='StrongPass123!', role='BUYER', city='Bengaluru'
        )
        self.category = Category.objects.create(name='Cars', slug='cars')
        self.product = Product.objects.create(
            category=self.category, brand='Hyundai', name='Creta'
        )
        self.group = BuyingGroup.objects.create(
            name='Creta Bengaluru', product=self.product, city='Bengaluru',
            owner=self.buyer, target_count=2, maximum_count=50
        )
        self.client = APIClient()

    def test_buyer_can_join_group_once(self):
        self.client.force_authenticate(self.buyer)
        first = self.client.post(f'/api/v1/groups/{self.group.id}/join/')
        second = self.client.post(f'/api/v1/groups/{self.group.id}/join/')
        self.assertEqual(first.status_code, 201)
        self.assertTrue(first.data['created'])
        self.assertEqual(second.status_code, 200)
        self.assertFalse(second.data['created'])
        self.assertEqual(self.group.members.count(), 1)

    def test_public_registration_cannot_create_admin(self):
        response = self.client.post('/api/v1/auth/register/', {
            'username': 'badadmin', 'email': 'x@example.com',
            'password': 'StrongPass123!', 'role': 'ADMIN'
        })
        self.assertEqual(response.status_code, 400)

    def test_duplicate_group_name_is_rejected_case_insensitively(self):
        self.client.force_authenticate(self.buyer)
        response = self.client.post('/api/v1/groups/', {
            'name': '  CRETA BENGALURU  ', 'product': self.product.id,
            'city': 'Bengaluru', 'target_count': 10, 'maximum_count': 50,
        }, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('name', response.data)

    def test_group_creator_is_added_as_first_member(self):
        second = User.objects.create_user(
            'buyer2', password='StrongPass123!', role='BUYER'
        )
        self.client.force_authenticate(second)
        response = self.client.post('/api/v1/groups/', {
            'name': 'New Group', 'product': self.product.id,
            'city': 'Bengaluru', 'target_count': 5, 'maximum_count': 10,
        }, format='json')
        self.assertEqual(response.status_code, 201)
        group = BuyingGroup.objects.get(pk=response.data['id'])
        self.assertTrue(group.members.filter(buyer=second).exists())

    def test_group_maximum_must_not_be_below_target(self):
        self.client.force_authenticate(self.buyer)
        response = self.client.post('/api/v1/groups/', {
            'name': 'Invalid Limit Group', 'product': self.product.id,
            'city': 'Bengaluru', 'target_count': 20, 'maximum_count': 10,
        }, format='json')
        self.assertEqual(response.status_code, 400)

    def test_join_respects_maximum_member_count(self):
        group = BuyingGroup.objects.create(
            name='Limited group', product=self.product, city='Bengaluru',
            owner=self.buyer, target_count=2, maximum_count=2
        )
        GroupMember.objects.create(group=group, buyer=self.buyer)
        second = User.objects.create_user(
            'buyer3', password='StrongPass123!', role='BUYER'
        )
        GroupMember.objects.create(group=group, buyer=second)
        third = User.objects.create_user(
            'buyer4', password='StrongPass123!', role='BUYER'
        )
        self.client.force_authenticate(third)
        response = self.client.post(f'/api/v1/groups/{group.id}/join/')
        self.assertEqual(response.status_code, 400)


class BuyerGroupLocationTests(TestCase):
    def setUp(self):
        self.buyer = User.objects.create_user('locationbuyer', password='StrongPass123!', role='BUYER')
        self.category = Category.objects.create(name='Electronics', slug='electronics')
        self.client = APIClient()
        self.client.force_authenticate(self.buyer)
        self.payload = {
            'name': 'Samsung Smartphones — Bengaluru buyers',
            'category': 'Electronics', 'product_type': 'Smartphones', 'brand': 'Samsung',
            'product_model': 'Galaxy S Series',
            'state': 'Karnataka', 'district': 'Bengaluru Urban', 'taluk': 'Bengaluru North',
            'state_code': '29', 'district_code': '572', 'taluk_code': '1234',
            'target_count': 5, 'maximum_count': 10,
        }

    def test_buyer_can_create_group_with_product_and_location_hierarchy(self):
        response = self.client.post('/api/v1/groups/', self.payload, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['location_state'], 'Karnataka')
        self.assertEqual(response.data['location_district'], 'Bengaluru Urban')
        self.assertEqual(response.data['location_taluk'], 'Bengaluru North')

    def test_matching_open_group_is_suggested_instead_of_duplicate(self):
        created = self.client.post('/api/v1/groups/', self.payload, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        second_payload = {**self.payload, 'name': 'Another group name'}
        response = self.client.post('/api/v1/groups/', second_payload, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('existing_group_id', response.data)

    def test_full_matching_group_allows_a_new_group(self):
        first = self.client.post('/api/v1/groups/', self.payload, format='json')
        self.assertEqual(first.status_code, 201, first.data)
        group = BuyingGroup.objects.get(pk=first.data['id'])
        group.maximum_count = 5
        group.save(update_fields=['maximum_count'])
        for index in range(4):
            extra = User.objects.create_user(f'fullmember{index}', password='StrongPass123!', role='BUYER')
            GroupMember.objects.create(group=group, buyer=extra)
        second_payload = {**self.payload, 'name': 'Samsung Smartphones — Bengaluru buyers'}
        response = self.client.post('/api/v1/groups/', second_payload, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertNotEqual(response.data['id'], group.id)
        self.assertIn('Group 2', response.data['name'])
