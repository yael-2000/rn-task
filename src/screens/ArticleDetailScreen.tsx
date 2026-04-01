import { RouteProp, useRoute } from '@react-navigation/native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { useArticleDetail } from '../hooks/useArticleDetail';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { formatRelativeTime } from '../utils/time';

type DetailRoute = RouteProp<AppStackParamList, 'Detail'>;

function getDomain(url: string | undefined): string {
  if (!url) return 'news.ycombinator.com';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'link';
  }
}

function formatDateTime(unixSeconds: number | undefined): string {
  if (unixSeconds === undefined || !Number.isFinite(unixSeconds)) return 'Unknown date';
  return new Date(unixSeconds * 1000).toLocaleString();
}

export default function ArticleDetailScreen() {
  const route = useRoute<DetailRoute>();
  const { articleId } = route.params;
  const { article, isBookmarked, toggleBookmark } = useArticleDetail(articleId);

  if (!article) {
    return (
      <View style={styles.centered}>
        <Text style={styles.empty}>Article not found in cache.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.metaWrap}>
        <Text style={styles.title}>{article.title ?? '(untitled)'}</Text>
        <Text style={styles.meta}>
          {article.by ?? 'unknown'} | {article.score ?? 0} pts | {formatRelativeTime(article.time)} |{' '}
          {getDomain(article.url)}
        </Text>
        <Text style={styles.meta}>{formatDateTime(article.time)}</Text>
        <Pressable style={styles.bookmarkBtn} onPress={toggleBookmark}>
          <Text style={styles.bookmarkLabel}>{isBookmarked ? 'Remove bookmark' : 'Save bookmark'}</Text>
        </Pressable>
      </View>

      {article.url ? (
        <WebView
          source={{ uri: article.url }}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loader}>
              <ActivityIndicator />
            </View>
          )}
        />
      ) : (
        <View style={styles.centered}>
          <Text style={styles.empty}>This story has no external URL.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  metaWrap: {
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  meta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  bookmarkBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  bookmarkLabel: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
