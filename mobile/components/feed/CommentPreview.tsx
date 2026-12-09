import React from "react";
import {View, Text, StyleSheet, Pressable} from "react-native";
import {useThemeVariant} from "@/contexts/ThemeVariantContext";
import {CommentPreviewLine} from "./CommentRow";
import {FeedComment} from "./commentTypes";

const PREVIEW_LINES = 2;

type Props = {
  comments?: FeedComment[];
  totalCount: number;
  onPress: () => void;
};

/**
 * Instagram-style under-card comments teaser:
 * optional 1–2 name+text lines + “Ver los X comentarios”.
 */
export function CommentPreview({comments = [], totalCount, onPress}: Props) {
  const {colors} = useThemeVariant();
  const preview = comments.filter((c) => (c.content || c.text || "").trim()).slice(0, PREVIEW_LINES);
  const hasCount = totalCount > 0;

  if (!hasCount && preview.length === 0) return null;

  const remaining = Math.max(totalCount, preview.length);
  const viewLabel =
    remaining === 1
      ? "Ver 1 comentario"
      : `Ver los ${remaining} comentarios`;

  return (
    <Pressable onPress={onPress} style={styles.wrap} accessibilityRole="button">
      {hasCount ? (
        <Text style={[styles.viewAll, {color: colors.textTertiary}]}>{viewLabel}</Text>
      ) : null}
      {preview.map((c) => (
        <CommentPreviewLine key={String(c.id)} comment={c} onPress={onPress} />
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 4,
    paddingTop: 6,
    paddingBottom: 2,
    gap: 2,
  },
  viewAll: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 2,
  },
});
