from django.contrib import admin
from .models import Booking, User
from .models import Room, OccupiedDate,RoomImage
# Register your models here.

admin.site.register(Room)
admin.site.register(User)
admin.site.register(OccupiedDate)
admin.site.register(RoomImage)
admin.site.register(Booking)