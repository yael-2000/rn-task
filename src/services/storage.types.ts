import type { HackerNewsItem } from "../types/hackernews";

export const FEED_CACHE_SCHEMA_VERSION = 1 as const;

export interface FeedCachePayload {
  schemaVersion: typeof FEED_CACHE_SCHEMA_VERSION;
  topStoryIds: number[];
  itemsById: Record<string, HackerNewsItem>;
  cachedAt: number;
  feedEndIndex?: number;
}

export interface BookmarkRecord {
  id: number;
  savedAt: number;
  item: HackerNewsItem;
}
