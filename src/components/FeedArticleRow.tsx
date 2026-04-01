import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { useFeedStore } from "../store/feedStore";
import { colors } from "../theme/colors";
import type { HackerNewsItem } from "../types/hackernews";
import { formatRelativeTime } from "../utils/time";

export const FEED_ROW_HEIGHT = 100;

const STAGGER_MS = 40;
const MAX_STAGGER_MS = 400;
const ENTRANCE_DURATION_MS = 340;
const TRANSLATE_FROM = 12;
const SCALE_FROM = 0.98;

function extractDomain(url: string | undefined): string {
  if (!url) return "news.ycombinator.com";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "link";
  }
}

type FeedArticleRowProps = {
  story: HackerNewsItem;
  index: number;
  onPress: (id: number) => void;
  shouldAnimate: boolean;
  animationKey: number;
};

function useReducedMotionEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (mounted) setEnabled(v);
      })
      .catch(() => {
        if (mounted) setEnabled(false);
      });

    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (v) => {
        setEnabled(v);
      },
    );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return enabled;
}

function FeedArticleRowComponent({
  story,
  index,
  onPress,
  shouldAnimate,
  animationKey,
}: FeedArticleRowProps) {
  const bookmarked = useFeedStore((s) => Boolean(s.bookmarksById[story.id]));
  const toggleBookmark = useFeedStore((s) => s.toggleBookmark);
  const reducedMotionEnabled = useReducedMotionEnabled();
  const lastAnimatedCycleRef = useRef(-1);

  const opacity = useSharedValue(1);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!shouldAnimate) return;
    if (animationKey === lastAnimatedCycleRef.current) return;
    lastAnimatedCycleRef.current = animationKey;

    const stagger = Math.min(index * STAGGER_MS, MAX_STAGGER_MS);
    const easing = Easing.out(Easing.cubic);

    if (reducedMotionEnabled) {
      opacity.value = 0;
      opacity.value = withDelay(
        stagger,
        withTiming(1, { duration: 120, easing }),
      );
      translateY.value = 0;
      scale.value = 1;
      return;
    }

    opacity.value = 0;
    translateY.value = TRANSLATE_FROM;
    scale.value = SCALE_FROM;

    opacity.value = withDelay(
      stagger,
      withTiming(1, { duration: ENTRANCE_DURATION_MS, easing }),
    );
    translateY.value = withDelay(
      stagger,
      withTiming(0, { duration: ENTRANCE_DURATION_MS, easing }),
    );
    scale.value = withDelay(
      stagger,
      withTiming(1, { duration: ENTRANCE_DURATION_MS, easing }),
    );
  }, [animationKey, index, reducedMotionEnabled, shouldAnimate]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  const onToggle = useCallback(() => {
    toggleBookmark(story);
  }, [story, toggleBookmark]);
  const onOpen = useCallback(() => {
    onPress(story.id);
  }, [onPress, story.id]);

  const title = story.title ?? "(untitled)";
  const domain = extractDomain(story.url);

  return (
    <Animated.View style={[styles.row, animatedStyle]}>
      <View style={styles.rowMain}>
        <Pressable onPress={onOpen}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.meta}>
            {domain} · {story.score ?? 0} pts · {story.descendants ?? 0}{" "}
            comments · {formatRelativeTime(story.time)}
          </Text>
        </Pressable>
      </View>
      <Pressable
        onPress={onToggle}
        accessibilityLabel={bookmarked ? "Remove bookmark" : "Add bookmark"}
        style={styles.bookmarkBtn}
        hitSlop={8}
      >
        <Text style={styles.bookmarkIcon}>{bookmarked ? "★" : "☆"}</Text>
      </Pressable>
    </Animated.View>
  );
}

export const FeedArticleRow = memo(
  FeedArticleRowComponent,
  (prev, next) =>
    prev.story === next.story &&
    prev.index === next.index &&
    prev.onPress === next.onPress &&
    prev.shouldAnimate === next.shouldAnimate &&
    prev.animationKey === next.animationKey,
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    height: FEED_ROW_HEIGHT,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowMain: {
    flex: 1,
    paddingRight: 8,
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
    lineHeight: 22,
  },
  meta: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  bookmarkBtn: {
    padding: 8,
  },
  bookmarkIcon: {
    fontSize: 20,
  },
});
