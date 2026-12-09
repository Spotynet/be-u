import React, {useEffect, useRef} from "react";
import {View, Text, Image, StyleSheet, Animated, Pressable} from "react-native";
import {useThemeVariant} from "@/contexts/ThemeVariantContext";
import {ContentActionsButton} from "@/components/moderation/ContentActionsButton";
import {
  FeedComment,
  commentAvatarUrl,
  commentBody,
  commentDisplayName,
  formatCommentTime,
} from "./commentTypes";

type Props = {
  comment: FeedComment;
  onBlockedUser?: (userId: number) => void;
  compact?: boolean;
  animateIn?: boolean;
};

export function CommentRow({comment, onBlockedUser, compact = false, animateIn = false}: Props) {
  const {colors} = useThemeVariant();
  const opacity = useRef(new Animated.Value(animateIn || comment._optimistic ? 0 : 1)).current;
  const translateY = useRef(new Animated.Value(animateIn || comment._optimistic ? 8 : 0)).current;

  useEffect(() => {
    if (!animateIn && !comment._optimistic) return;
    Animated.parallel([
      Animated.timing(opacity, {toValue: 1, duration: 220, useNativeDriver: true}),
      Animated.spring(translateY, {toValue: 0, friction: 9, tension: 120, useNativeDriver: true}),
    ]).start();
  }, [animateIn, comment._optimistic, opacity, translateY]);

  const name = commentDisplayName(comment);
  const avatar = commentAvatarUrl(comment);
  const body = commentBody(comment);
  const time = formatCommentTime(comment.created_at);
  const size = compact ? 28 : 36;

  return (
    <Animated.View
      style={[
        styles.row,
        compact && styles.rowCompact,
        {
          opacity: comment._optimistic
            ? opacity.interpolate({inputRange: [0, 1], outputRange: [0, 0.75]})
            : opacity,
          transform: [{translateY}],
        },
      ]}>
      <View style={[styles.avatar, {width: size, height: size, borderRadius: size / 2, backgroundColor: colors.muted}]}>
        {avatar ? (
          <Image source={{uri: avatar}} style={{width: size, height: size, borderRadius: size / 2}} />
        ) : (
          <Text style={[styles.avatarLetter, {color: colors.textSecondary, fontSize: compact ? 11 : 13}]}>
            {name.charAt(0).toUpperCase()}
          </Text>
        )}
      </View>

      <View style={styles.body}>
        <Text style={[styles.textBlock, {color: colors.textPrimary}]}>
          <Text style={styles.name}>{name} </Text>
          <Text style={styles.content}>{body}</Text>
        </Text>
        {!compact && (
          <View style={styles.meta}>
            {time ? (
              <Text style={[styles.time, {color: colors.textTertiary}]}>{time}</Text>
            ) : null}
          </View>
        )}
      </View>

      {!compact && typeof comment.id === "number" ? (
        <ContentActionsButton
          targetType="comment"
          targetId={comment.id}
          authorUserId={comment.author?.id}
          color={colors.iconMuted}
          size={16}
          onBlocked={(userId) => onBlockedUser?.(userId)}
        />
      ) : (
        <View style={{width: 16}} />
      )}
    </Animated.View>
  );
}

/** Instagram-style one-line preview (name + text). */
export function CommentPreviewLine({comment, onPress}: {comment: FeedComment; onPress?: () => void}) {
  const {colors} = useThemeVariant();
  const name = commentDisplayName(comment);
  const body = commentBody(comment);
  if (!body) return null;

  return (
    <Pressable onPress={onPress} style={styles.previewLine}>
      <Text style={[styles.previewText, {color: colors.textPrimary}]} numberOfLines={2}>
        <Text style={styles.name}>{name} </Text>
        {body}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  rowCompact: {
    paddingVertical: 4,
    paddingHorizontal: 0,
    gap: 8,
  },
  avatar: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: {
    fontWeight: "700",
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  textBlock: {
    fontSize: 14,
    lineHeight: 19,
  },
  name: {
    fontWeight: "700",
  },
  content: {
    fontWeight: "400",
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 12,
  },
  time: {
    fontSize: 12,
    fontWeight: "500",
  },
  previewLine: {
    paddingVertical: 1,
  },
  previewText: {
    fontSize: 13,
    lineHeight: 18,
  },
});
