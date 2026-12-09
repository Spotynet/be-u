import React, {useCallback, useEffect, useRef, useState} from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  FlatList,
  ActivityIndicator,
  Keyboard,
  Platform,
  Dimensions,
  Alert,
} from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {Gesture, GestureDetector, GestureHandlerRootView} from "react-native-gesture-handler";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Ionicons} from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {useThemeVariant} from "@/contexts/ThemeVariantContext";
import {postApi, tokenUtils} from "@/lib/api";
import {CommentRow} from "./CommentRow";
import {FeedComment} from "./commentTypes";

const {height: SCREEN_HEIGHT} = Dimensions.get("window");
const SHEET_HEIGHT = Math.min(SCREEN_HEIGHT * 0.78, 640);
const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 900;

type CurrentUser = {
  name?: string | null;
  avatar?: string | null;
} | null;

type Props = {
  visible: boolean;
  postId: number | null;
  initialCount?: number;
  authorName?: string;
  currentUser?: CurrentUser;
  onClose: () => void;
  onCommentsChange?: (postId: number, comments: FeedComment[], count: number) => void;
  onBlockedUser?: (userId: number) => void;
  onRequireAuth?: () => void;
};

export function CommentsSheet({
  visible,
  postId,
  initialCount = 0,
  authorName = "esta publicación",
  currentUser,
  onClose,
  onCommentsChange,
  onBlockedUser,
  onRequireAuth,
}: Props) {
  const {colors} = useThemeVariant();
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [total, setTotal] = useState(initialCount);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [mounted, setMounted] = useState(visible);
  const inputRef = useRef<TextInput>(null);
  const listRef = useRef<FlatList>(null);
  const loadedFor = useRef<number | null>(null);
  const translateY = useSharedValue(SHEET_HEIGHT);
  const backdrop = useSharedValue(0);
  const dragStartY = useSharedValue(0);
  const keyboardOffset = useSharedValue(0);

  const notifyParent = useCallback(
    (post: number, next: FeedComment[], count: number) => {
      onCommentsChange?.(post, next, count);
    },
    [onCommentsChange],
  );

  const closeSheet = useCallback(() => {
    translateY.value = withTiming(SHEET_HEIGHT, {duration: 260}, (finished) => {
      if (finished) runOnJS(onClose)();
    });
    backdrop.value = withTiming(0, {duration: 220});
  }, [backdrop, onClose, translateY]);

  const openSheet = useCallback(() => {
    translateY.value = withSpring(0, {damping: 22, stiffness: 220, mass: 0.9});
    backdrop.value = withTiming(1, {duration: 220});
  }, [backdrop, translateY]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      setDraft("");
      requestAnimationFrame(() => openSheet());
    } else if (mounted) {
      translateY.value = SHEET_HEIGHT;
      backdrop.value = 0;
      setMounted(false);
      loadedFor.current = null;
    }
  }, [visible, mounted, openSheet, translateY, backdrop]);

  const loadComments = useCallback(
    async (id: number) => {
      setLoading(true);
      try {
        const res = await postApi.getComments(id, {page: 1});
        const results: FeedComment[] = res.data.results || res.data || [];
        const count = Number.isFinite(res.data.count) ? res.data.count : results.length;
        setComments(results);
        setTotal(count);
        notifyParent(id, results, count);
      } catch {
        setComments([]);
      } finally {
        setLoading(false);
      }
    },
    [notifyParent],
  );

  useEffect(() => {
    if (!visible || postId == null) return;
    setTotal(initialCount);
    if (loadedFor.current === postId) return;
    loadedFor.current = postId;
    void loadComments(postId);
  }, [visible, postId, initialCount, loadComments]);

  useEffect(() => {
    if (visible && postId != null) {
      const t = setTimeout(() => inputRef.current?.focus(), 380);
      return () => clearTimeout(t);
    }
  }, [visible, postId]);

  useEffect(() => {
    if (!visible) {
      keyboardOffset.value = 0;
      return;
    }
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const onShow = Keyboard.addListener(showEvent, (e) => {
      const height = e.endCoordinates?.height ?? 0;
      keyboardOffset.value = withTiming(Math.max(0, height - insets.bottom), {
        duration: Platform.OS === "ios" ? e.duration || 250 : 180,
      });
    });
    const onHide = Keyboard.addListener(hideEvent, (e) => {
      keyboardOffset.value = withTiming(0, {
        duration: Platform.OS === "ios" ? (e as any).duration || 220 : 160,
      });
    });
    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, [visible, insets.bottom, keyboardOffset]);

  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetX([-24, 24])
    .onBegin(() => {
      dragStartY.value = translateY.value;
    })
    .onUpdate((e) => {
      const next = Math.max(0, dragStartY.value + e.translationY);
      translateY.value = next;
      backdrop.value = interpolate(
        next,
        [0, SHEET_HEIGHT],
        [1, 0],
        Extrapolation.CLAMP,
      );
    })
    .onEnd((e) => {
      const shouldClose =
        translateY.value > DISMISS_DISTANCE || e.velocityY > DISMISS_VELOCITY;
      if (shouldClose) {
        runOnJS(closeSheet)();
      } else {
        translateY.value = withSpring(0, {damping: 22, stiffness: 240});
        backdrop.value = withTiming(1, {duration: 160});
      }
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{translateY: translateY.value - keyboardOffset.value}],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(backdrop.value, [0, 1], [0, 1], Extrapolation.CLAMP),
  }));

  const submit = async () => {
    if (postId == null) return;
    const content = draft.trim();
    if (!content || sending) return;

    const token = await tokenUtils.getToken();
    if (!token) {
      onRequireAuth?.();
      return;
    }

    setSending(true);
    const tempId = `tmp-${Date.now()}`;
    const optimistic: FeedComment = {
      id: tempId,
      content,
      created_at: new Date().toISOString(),
      author_name: currentUser?.name || "Tú",
      author_photo: currentUser?.avatar || undefined,
      author: {
        username: currentUser?.name || "Tú",
        profile_image: currentUser?.avatar || undefined,
      },
      _optimistic: true,
    };

    setDraft("");
    setComments((prev) => {
      const next = [...prev, optimistic];
      const nextTotal = total + 1;
      setTotal(nextTotal);
      notifyParent(postId, next, nextTotal);
      return next;
    });

    if (Platform.OS === "ios") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({animated: true});
    });

    try {
      const res = await postApi.createComment(postId, content);
      const saved: FeedComment = res.data || {...optimistic, id: Date.now(), _optimistic: false};
      setComments((prev) => {
        const next = prev.map((c) => (c.id === tempId ? {...saved, _optimistic: false} : c));
        notifyParent(postId, next, Math.max(total + 1, next.length));
        return next;
      });
    } catch {
      setComments((prev) => {
        const next = prev.filter((c) => c.id !== tempId);
        const nextTotal = Math.max(0, total);
        setTotal(nextTotal);
        notifyParent(postId, next, nextTotal);
        return next;
      });
      Alert.alert("Error", "No se pudo publicar tu comentario");
    } finally {
      setSending(false);
    }
  };

  if (!mounted && !visible) return null;

  const canSend = draft.trim().length > 0 && !sending;
  const avatarLetter = (currentUser?.name || "U").charAt(0).toUpperCase();

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeSheet}>
      <GestureHandlerRootView style={styles.root}>
        <View style={styles.root}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeSheet}>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                backdropStyle,
                {backgroundColor: "rgba(0,0,0,0.45)"},
              ]}
            />
          </Pressable>

          <View style={styles.keyboardWrap} pointerEvents="box-none">
            <GestureDetector gesture={pan}>
              <Animated.View
                style={[
                  styles.sheet,
                  sheetStyle,
                  {
                    backgroundColor: colors.card,
                    height: SHEET_HEIGHT,
                    paddingBottom: Math.max(insets.bottom, 10),
                  },
                ]}>
                <View style={styles.handleHit}>
                  <View style={[styles.handle, {backgroundColor: colors.border}]} />
                </View>

                <View style={[styles.header, {borderBottomColor: colors.divider}]}>
                  <Text style={[styles.title, {color: colors.textPrimary}]}>Comentarios</Text>
                  {total > 0 ? (
                    <Text style={[styles.count, {color: colors.textTertiary}]}>{total}</Text>
                  ) : null}
                  <Pressable
                    onPress={closeSheet}
                    hitSlop={12}
                    style={[styles.closeBtn, {backgroundColor: colors.muted}]}
                    accessibilityLabel="Cerrar comentarios">
                    <Ionicons name="close" size={18} color={colors.textSecondary} />
                  </Pressable>
                </View>

                <FlatList
                  ref={listRef}
                  data={comments}
                  keyExtractor={(item) => String(item.id)}
                  style={styles.list}
                  contentContainerStyle={
                    comments.length === 0 ? styles.listEmptyContent : styles.listContent
                  }
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="interactive"
                  ListEmptyComponent={
                    loading ? (
                      <View style={styles.loadingWrap}>
                        <ActivityIndicator size="small" color={colors.primary} />
                      </View>
                    ) : (
                      <View style={styles.emptyWrap}>
                        <Ionicons name="chatbubbles-outline" size={36} color={colors.textTertiary} />
                        <Text style={[styles.emptyTitle, {color: colors.textPrimary}]}>
                          Sin comentarios aún
                        </Text>
                        <Text style={[styles.emptySubtitle, {color: colors.textTertiary}]}>
                          Sé el primero en comentar
                        </Text>
                      </View>
                    )
                  }
                  renderItem={({item}) => (
                    <CommentRow
                      comment={item}
                      animateIn={!!item._optimistic}
                      onBlockedUser={onBlockedUser}
                    />
                  )}
                />

                <View style={[styles.composer, {borderTopColor: colors.divider}]}>
                  <View style={[styles.composerAvatar, {backgroundColor: colors.muted}]}>
                    {currentUser?.avatar ? (
                      <Image source={{uri: currentUser.avatar}} style={styles.composerAvatarImg} />
                    ) : (
                      <Text style={[styles.composerAvatarLetter, {color: colors.textSecondary}]}>
                        {avatarLetter}
                      </Text>
                    )}
                  </View>
                  <View style={[styles.inputShell, {backgroundColor: colors.muted}]}>
                    <TextInput
                      ref={inputRef}
                      style={[styles.input, {color: colors.textPrimary}]}
                      placeholder={`Responder a ${authorName}…`}
                      placeholderTextColor={colors.textTertiary}
                      value={draft}
                      onChangeText={setDraft}
                      multiline
                      maxLength={2000}
                      returnKeyType="send"
                      blurOnSubmit={false}
                      onSubmitEditing={() => {
                        if (canSend) void submit();
                      }}
                    />
                    <Pressable
                      onPress={() => void submit()}
                      disabled={!canSend}
                      hitSlop={8}
                      style={[
                        styles.sendBtn,
                        {
                          backgroundColor: canSend ? colors.primary : "transparent",
                          opacity: canSend ? 1 : 0.35,
                        },
                      ]}
                      accessibilityLabel="Publicar comentario">
                      <Ionicons
                        name="arrow-up"
                        size={18}
                        color={canSend ? colors.primaryForeground : colors.textTertiary}
                      />
                    </Pressable>
                  </View>
                </View>
              </Animated.View>
            </GestureDetector>
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  keyboardWrap: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 16,
  },
  handleHit: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  count: {
    fontSize: 14,
    fontWeight: "500",
  },
  closeBtn: {
    marginLeft: "auto",
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingTop: 4,
    paddingBottom: 12,
  },
  listEmptyContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  loadingWrap: {
    paddingVertical: 48,
    alignItems: "center",
  },
  emptyWrap: {
    alignItems: "center",
    paddingHorizontal: 32,
    paddingVertical: 40,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  composerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  composerAvatarImg: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  composerAvatarLetter: {
    fontSize: 13,
    fontWeight: "700",
  },
  inputShell: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: 22,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 4,
    minHeight: 42,
    gap: 6,
  },
  input: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    maxHeight: 100,
    paddingVertical: 8,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
});
