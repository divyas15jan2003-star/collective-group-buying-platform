from rest_framework.permissions import BasePermission, SAFE_METHODS
class IsRole(BasePermission):
    allowed=[]
    def has_permission(self,request,view): return bool(request.user and request.user.is_authenticated and (request.user.is_superuser or request.user.role in self.allowed))
class IsAdmin(IsRole): allowed=['ADMIN']
class IsSeller(IsRole): allowed=['SELLER']
class IsBuyer(IsRole): allowed=['BUYER']
