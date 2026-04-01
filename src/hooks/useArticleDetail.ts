import { useMemo } from 'react';

import type { HackerNewsItem } from '../types/hackernews';
import { useFeedStore } from '../store/feedStore';

export function useArticleDetail(articleId: number): {
  article: HackerNewsItem | null;
  isBookmarked: boolean;
  toggleBookmark: () => void;
} {
  const article = useFeedStore((s) => {
    const byFeed = s.itemsById[articleId];
    if (byFeed) return byFeed;
    const bookmark = s.bookmarksById[articleId];
    return bookmark ? bookmark.item : null;
  });
  const isBookmarked = useFeedStore((s) => Boolean(s.bookmarksById[articleId]));
  const toggleBookmarkAction = useFeedStore((s) => s.toggleBookmark);

  const toggleBookmark = useMemo(
    () => () => {
      if (article) toggleBookmarkAction(article);
    },
    [article, toggleBookmarkAction],
  );

  return {
    article,
    isBookmarked,
    toggleBookmark,
  };
}
