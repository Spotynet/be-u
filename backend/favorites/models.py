from django.db import models
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.conf import settings
from users.models import ClientProfile, ProfessionalProfile, PlaceProfile, PublicProfile


def _post_model():
    """Lazy import to avoid circular imports with posts app."""
    from posts.models import Post
    return Post


class Favorite(models.Model):
    """Model for user favorites (professionals, places, and posts)"""
    
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites")
    
    # Can be Professional, Place, or Post
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveIntegerField()
    content_object = GenericForeignKey('content_type', 'object_id')
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['user', 'content_type', 'object_id']
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'content_type']),
            models.Index(fields=['created_at']),
        ]
    
    def __str__(self):
        return f"{self.user.username} favorited {self.content_object}"

    def _is_post(self):
        return self.content_type.model == 'post'
    
    @property
    def favorite_name(self):
        """Get the name of the favorited item"""
        Post = _post_model()
        obj = self.content_object
        if isinstance(obj, Post):
            caption = (obj.content or "").strip()
            if caption:
                return caption[:80] + ("…" if len(caption) > 80 else "")
            author = getattr(obj, "author", None)
            if author is not None:
                name = f"{author.first_name or ''} {author.last_name or ''}".strip()
                return name or author.username or "Publicación"
            return "Publicación"
        if isinstance(obj, ProfessionalProfile):
            return f"{obj.name} {obj.last_name}"
        if isinstance(obj, PlaceProfile):
            return obj.name
        if isinstance(obj, PublicProfile):
            return obj.name
        if hasattr(obj, 'name'):
            return obj.name
        return "Unknown"
    
    @property
    def favorite_type(self):
        """Get the type of the favorited item"""
        if self.content_type.model == 'professionalprofile':
            return 'PROFESSIONAL'
        elif self.content_type.model == 'placeprofile':
            return 'PLACE'
        elif self.content_type.model == 'post':
            return 'POST'
        return 'UNKNOWN'
    
    @property
    def favorite_specialty(self):
        """Get the specialty/description of the favorited item"""
        Post = _post_model()
        obj = self.content_object
        if isinstance(obj, Post):
            caption = (obj.content or "").strip()
            return caption[:120] if caption else ""
        if isinstance(obj, ProfessionalProfile):
            return obj.bio or "Profesional"
        if isinstance(obj, PlaceProfile):
            return obj.description or obj.bio or "Establecimiento"
        if isinstance(obj, PublicProfile):
            if obj.profile_type == 'PROFESSIONAL':
                return obj.bio or obj.description or "Profesional"
            return obj.description or obj.bio or "Establecimiento"
        return "Servicio"
    
    @property
    def favorite_rating(self):
        """Get the rating of the favorited item"""
        Post = _post_model()
        if isinstance(self.content_object, Post):
            return 0.0
        if isinstance(self.content_object, ProfessionalProfile):
            return float(self.content_object.rating)
        if isinstance(self.content_object, PlaceProfile):
            try:
                return float(self.content_object.user.public_profile.rating)
            except Exception:
                return 0.0
        if isinstance(self.content_object, PublicProfile):
            return float(self.content_object.rating)
        return 0.0

    @property
    def favorite_city(self):
        """City for the favorited professional/place when available."""
        Post = _post_model()
        obj = self.content_object
        if obj is None or isinstance(obj, Post):
            return None
        try:
            city = getattr(obj, "city", None)
            if city:
                return city
            user = getattr(obj, "user", None)
            if user is None:
                return None
            public = getattr(user, "public_profile", None)
            if public is not None and getattr(public, "city", None):
                return public.city
            return getattr(user, "city", None) or None
        except Exception:
            return None

    @property
    def favorite_image(self):
        """Cover/avatar URL for the favorited item (gallery first, then user image)."""
        Post = _post_model()
        obj = self.content_object
        if obj is None:
            return None
        try:
            if isinstance(obj, Post):
                media = list(obj.media.all())
                for m in media:
                    if m.media_type == "image" and m.media_file:
                        return m.media_file.url
                for m in media:
                    if m.media_file:
                        return m.media_file.url
                return None

            if isinstance(obj, PublicProfile):
                for img in obj.images or []:
                    if img:
                        return img
                user = getattr(obj, "user", None)
                if user and getattr(user, "image", None):
                    return user.image.url
                return None

            user = getattr(obj, "user", None)
            if user is None:
                return None
            public = getattr(user, "public_profile", None)
            if public is not None:
                for img in getattr(public, "images", None) or []:
                    if img:
                        return img
            if getattr(user, "image", None):
                return user.image.url
        except Exception:
            return None
        return None

    @property
    def favorite_caption(self):
        """Post caption when favorited item is a post."""
        Post = _post_model()
        obj = self.content_object
        if isinstance(obj, Post):
            return (obj.content or "").strip() or None
        return None

    @property
    def favorite_author_name(self):
        """Author display name for favorited posts."""
        Post = _post_model()
        obj = self.content_object
        if not isinstance(obj, Post):
            return None
        author = getattr(obj, "author", None)
        if author is None:
            return None
        name = f"{author.first_name or ''} {author.last_name or ''}".strip()
        return name or author.username or None

    @property
    def favorite_author_photo(self):
        """Author avatar URL for favorited posts."""
        Post = _post_model()
        obj = self.content_object
        if not isinstance(obj, Post):
            return None
        try:
            author = getattr(obj, "author", None)
            if author and getattr(author, "image", None):
                return author.image.url
        except Exception:
            return None
        return None

    @property
    def favorite_author_public_profile_id(self):
        """Author public profile id for favorited posts."""
        Post = _post_model()
        obj = self.content_object
        if not isinstance(obj, Post):
            return None
        try:
            author = getattr(obj, "author", None)
            if author is None:
                return None
            public = getattr(author, "public_profile", None)
            return public.id if public is not None else None
        except Exception:
            return None
