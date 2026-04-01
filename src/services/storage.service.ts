import AsyncStorage from "@react-native-async-storage/async-storage";

import type { FeedCachePayload, BookmarkRecord } from "./storage.types";
import { FEED_CACHE_SCHEMA_VERSION } from "./storage.types";

const KEYS = {
  feedCache: "@readit/feed_cache_v1",
  bookmarks: "@readit/bookmarks_v1",
} as const;

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const defaultAdapter: StorageAdapter = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: (key) => AsyncStorage.removeItem(key),
};

function parseJson<T>(raw: string | null): T | null {
  if (raw == null || raw === "") return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export interface StorageService {
  saveFeedCache(
    payload: Omit<FeedCachePayload, "schemaVersion" | "cachedAt">,
  ): Promise<void>;
  loadFeedCache(): Promise<FeedCachePayload | null>;
  clearFeedCache(): Promise<void>;

  saveBookmarks(bookmarks: BookmarkRecord[]): Promise<void>;
  loadBookmarks(): Promise<BookmarkRecord[]>;
  clearBookmarks(): Promise<void>;
}

function isFeedCachePayload(value: unknown): value is FeedCachePayload {
  if (value === null || typeof value !== "object") return false;
  const v = value as FeedCachePayload;
  const feedEndOk =
    v.feedEndIndex === undefined ||
    (typeof v.feedEndIndex === "number" && Number.isFinite(v.feedEndIndex));
  return (
    v.schemaVersion === FEED_CACHE_SCHEMA_VERSION &&
    Array.isArray(v.topStoryIds) &&
    typeof v.itemsById === "object" &&
    v.itemsById !== null &&
    typeof v.cachedAt === "number" &&
    feedEndOk
  );
}

function createStorageService(
  adapter: StorageAdapter = defaultAdapter,
): StorageService {
  return {
    async saveFeedCache(payload) {
      const full: FeedCachePayload = {
        schemaVersion: FEED_CACHE_SCHEMA_VERSION,
        topStoryIds: payload.topStoryIds,
        itemsById: payload.itemsById,
        cachedAt: Date.now(),
        ...(payload.feedEndIndex !== undefined
          ? { feedEndIndex: payload.feedEndIndex }
          : {}),
      };
      await adapter.setItem(KEYS.feedCache, JSON.stringify(full));
    },

    async loadFeedCache() {
      const raw = await adapter.getItem(KEYS.feedCache);
      const parsed = parseJson<unknown>(raw);
      if (!isFeedCachePayload(parsed)) return null;
      return parsed;
    },

    async clearFeedCache() {
      await adapter.removeItem(KEYS.feedCache);
    },

    async saveBookmarks(bookmarks: BookmarkRecord[]) {
      await adapter.setItem(KEYS.bookmarks, JSON.stringify(bookmarks));
    },

    async loadBookmarks() {
      const raw = await adapter.getItem(KEYS.bookmarks);
      const parsed = parseJson<unknown>(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (row): row is BookmarkRecord =>
          row !== null &&
          typeof row === "object" &&
          typeof (row as BookmarkRecord).id === "number" &&
          typeof (row as BookmarkRecord).savedAt === "number" &&
          typeof (row as BookmarkRecord).item === "object" &&
          (row as BookmarkRecord).item !== null &&
          typeof (row as BookmarkRecord).item.id === "number",
      );
    },

    async clearBookmarks() {
      await adapter.removeItem(KEYS.bookmarks);
    },
  };
}

export const storageService = createStorageService();

export { createStorageService, KEYS as STORAGE_KEYS };
