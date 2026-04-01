import { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { FeedArticleRow, FEED_ROW_HEIGHT } from '../components/FeedArticleRow';
import { useFeed, type FeedRow } from '../hooks/useFeed';
import type { AppNavigationProp } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

const keyExtractor = (item: FeedRow) => `story-${item.id}`;

export default function FeedScreen() {
  const navigation = useNavigation<AppNavigationProp<'Feed'>>();
  const {
    rows,
    hasMore,
    isHydrated,
    isLoadingInitial,
    isRefreshing,
    isLoadingMore,
    error,
    isOffline,
    refresh,
    loadMore,
    shouldAnimateFeed,
    feedAnimationKey,
  } = useFeed();

  const showInitialSpinner = isLoadingInitial && rows.length === 0;

  const onRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  const onEndReached = useCallback(() => {
    if (hasMore && !isLoadingMore) void loadMore();
  }, [hasMore, isLoadingMore, loadMore]);
  const onOpenDetail = useCallback(
    (articleId: number) => {
      navigation.navigate('Detail', { articleId });
    },
    [navigation],
  );

  const renderItem = useCallback<ListRenderItem<FeedRow>>(({ item, index }) => {
    return (
      <FeedArticleRow
        story={item.item}
        index={index}
        onPress={onOpenDetail}
        shouldAnimate={shouldAnimateFeed}
        animationKey={feedAnimationKey}
      />
    );
  }, [feedAnimationKey, onOpenDetail, shouldAnimateFeed]);

  const getItemLayout = useCallback(
    (_data: ArrayLike<FeedRow> | null | undefined, index: number) => ({
      length: FEED_ROW_HEIGHT,
      offset: FEED_ROW_HEIGHT * index,
      index,
    }),
    [],
  );

  const listFooter = useMemo(
    () =>
      isLoadingMore ? (
        <View style={styles.footer}>
          <ActivityIndicator />
        </View>
      ) : null,
    [isLoadingMore],
  );

  const listEmpty = useMemo(
    () =>
      !showInitialSpinner ? (
        <View style={styles.centered}>
          <Text style={styles.hint}>
            {isOffline ? 'No cached stories. Connect once to load the feed.' : 'No stories to show.'}
          </Text>
        </View>
      ) : null,
    [isOffline, showInitialSpinner],
  );

  if (!isHydrated) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={onRefresh}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}
      {showInitialSpinner ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
          {isOffline ? (
            <Text style={styles.hint}>No cached feed yet. Connect to load stories.</Text>
          ) : null}
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          ListFooterComponent={listFooter}
          ListEmptyComponent={listEmpty}
          contentContainerStyle={rows.length === 0 ? styles.emptyList : undefined}
          windowSize={8}
          maxToRenderPerBatch={10}
          initialNumToRender={12}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyList: {
    flexGrow: 1,
  },
  errorBanner: {
    backgroundColor: '#fef2f2',
    padding: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorText: {
    color: '#b91c1c',
    textAlign: 'center',
    ...typography.caption,
  },
  hint: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    textAlign: 'center',
    ...typography.caption,
  },
  footer: {
    paddingVertical: spacing.lg,
  },
  retryBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#fecaca',
    backgroundColor: '#fff1f2',
  },
  retryText: {
    color: '#b91c1c',
    ...typography.caption,
    fontWeight: '600',
  },
});
