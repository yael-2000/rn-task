import { useMemo } from 'react';

import type { BookmarkRecord } from '../services/storage.types';
import type { HackerNewsItem } from '../types/hackernews';
import { useFeedStore } from '../store/feedStore';

export function useBookmarks(): {
  records: BookmarkRecord[];
  toggleBookmark: (item: HackerNewsItem) => void;
} {
  const bookmarksById = useFeedStore((s) => s.bookmarksById);
  const toggleBookmark = useFeedStore((s) => s.toggleBookmark);
  const records = useMemo(
    () => Object.values(bookmarksById).sort((a, b) => b.savedAt - a.savedAt),
    [bookmarksById],
  );
  return { records, toggleBookmark };
}
