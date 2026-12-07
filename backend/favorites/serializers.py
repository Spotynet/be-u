from rest_framework import serializers
from django.conf import settings
from .models import Favorite
from users.models import ProfessionalProfile, PlaceProfile
from posts.models import Post


def _absolute_media_url(url, request=None):
    """Absolutize relative media paths; leave S3/http URLs unchanged."""
    if not url:
        return None
    image_url = str(url)
    if image_url.startswith("http"):
        return image_url
    if getattr(settings, "USE_S3", False):
        return image_url
    if request is not None:
        return request.build_absolute_uri(image_url)
    return image_url


class FavoriteSerializer(serializers.ModelSerializer):
    """Serializer for Favorite model"""
    
    favorite_name = serializers.ReadOnlyField()
    favorite_type = serializers.ReadOnlyField()
    favorite_specialty = serializers.ReadOnlyField()
    favorite_rating = serializers.ReadOnlyField()
    favorite_city = serializers.ReadOnlyField()
    favorite_caption = serializers.ReadOnlyField()
    favorite_author_name = serializers.ReadOnlyField()
    favorite_author_public_profile_id = serializers.ReadOnlyField()
    favorite_image = serializers.SerializerMethodField()
    favorite_author_photo = serializers.SerializerMethodField()
    content_object_id = serializers.SerializerMethodField()
    public_profile_id = serializers.SerializerMethodField()
    
    class Meta:
        model = Favorite
        fields = [
            'id',
            'user',
            'content_type',
            'object_id',
            'content_object_id',
            'public_profile_id',
            'favorite_name',
            'favorite_type',
            'favorite_specialty',
            'favorite_rating',
            'favorite_city',
            'favorite_image',
            'favorite_caption',
            'favorite_author_name',
            'favorite_author_photo',
            'favorite_author_public_profile_id',
            'created_at'
        ]
        read_only_fields = ['id', 'user', 'created_at']
    
    def get_content_object_id(self, obj):
        """Get the actual ID of the content object"""
        return obj.object_id

    def get_public_profile_id(self, obj):
        """Get the associated PublicProfile ID when available"""
        content_object = obj.content_object
        try:
            if getattr(obj, "favorite_type", None) == "POST":
                return obj.favorite_author_public_profile_id
            # If it's already a PublicProfile instance
            if hasattr(content_object, 'profile_type') and hasattr(content_object, 'user'):
                return content_object.id
            if hasattr(content_object, 'user') and hasattr(content_object.user, 'public_profile'):
                return content_object.user.public_profile.id
        except Exception:
            return None
        return None

    def get_favorite_image(self, obj):
        """Cover image URL (absolute when request is present)."""
        return _absolute_media_url(
            obj.favorite_image,
            self.context.get("request"),
        )

    def get_favorite_author_photo(self, obj):
        return _absolute_media_url(
            obj.favorite_author_photo,
            self.context.get("request"),
        )
    
    def create(self, validated_data):
        """Create a new favorite"""
        # Set the user from the request context
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            validated_data['user'] = request.user
        return super().create(validated_data)


class FavoriteCreateSerializer(serializers.Serializer):
    """Serializer for creating favorites"""
    
    content_type = serializers.ChoiceField(choices=[
        ('professionalprofile', 'Professional'),
        ('placeprofile', 'Place'),
        ('post', 'Post'),
    ])
    object_id = serializers.IntegerField()
    
    def validate(self, data):
        """Validate that the content object exists"""
        content_type = data['content_type']
        object_id = data['object_id']
        
        if content_type == 'professionalprofile':
            try:
                ProfessionalProfile.objects.get(id=object_id)
            except ProfessionalProfile.DoesNotExist:
                raise serializers.ValidationError("Professional not found")
        elif content_type == 'placeprofile':
            try:
                PlaceProfile.objects.get(id=object_id)
            except PlaceProfile.DoesNotExist:
                raise serializers.ValidationError("Place not found")
        elif content_type == 'post':
            try:
                Post.objects.get(id=object_id)
            except Post.DoesNotExist:
                raise serializers.ValidationError("Post not found")
        
        return data


class FavoriteStatsSerializer(serializers.Serializer):
    """Serializer for favorite statistics"""
    
    total_count = serializers.IntegerField()
    professionals_count = serializers.IntegerField()
    places_count = serializers.IntegerField()
    posts_count = serializers.IntegerField()
