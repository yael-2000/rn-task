import { create } from "zustand";

import { storageService } from "../services/storage.service";
import type { BookmarkRecord } from "../services/storage.types";
import type { HackerNewsItem } from "../types/hackernews";

export const PAGE_SIZE = 20;

function itemsFromRecordString(
  itemsById: Record<string, HackerNewsItem>,
): Record<number, HackerNewsItem> {
  const out: Record<number, HackerNewsItem> = {};
  Object.entries(itemsById).forEach(([k, v]) => {
    const id = Number(k);
    if (Number.isFinite(id)) out[id] = v;
  });
  return out;
}

function toStringKeys(
  itemsById: Record<number, HackerNewsItem>,
): Record<string, HackerNewsItem> {
  const out: Record<string, HackerNewsItem> = {};
  Object.entries(itemsById).forEach(([k, v]) => {
    out[String(k)] = v;
  });
  return out;
}

export interface FeedStoreState {
  isHydrated: boolean;
  topStoryIds: number[];
  itemsById: Record<number, HackerNewsItem>;
  feedEndIndex: number;
  fetchSeq: number;
  isLoadingInitial: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  error: string | null;
  lastSource: "api" | "cache" | null;
  bookmarksById: Record<number, BookmarkRecord>;

  hydrateApp: () => Promise<void>;
  rehydrateFeedFromDisk: () => Promise<void>;
  beginFetch: () => number;
  isStaleFetch: (seq: number) => boolean;
  setFeedLoading: (
    patch: Partial<
      Pick<
        FeedStoreState,
        "isLoadingInitial" | "isRefreshing" | "isLoadingMore" | "error"
      >
    >,
  ) => void;
  replaceFeedFromApi: (payload: {
    topStoryIds: number[];
    items: HackerNewsItem[];
    feedEndIndex: number;
  }) => Promise<void>;
  appendPageFromApi: (payload: {
    items: HackerNewsItem[];
    feedEndIndex: number;
  }) => Promise<void>;
  advanceFeedWindowOffline: (nextEndIndex: number) => Promise<void>;
  toggleBookmark: (item: HackerNewsItem) => void;
}

export const useFeedStore = create<FeedStoreState>((set, get) => ({
  isHydrated: false,
  topStoryIds: [],
  itemsById: {},
  feedEndIndex: 0,
  fetchSeq: 0,
  isLoadingInitial: false,
  isRefreshing: false,
  isLoadingMore: false,
  error: null,
  lastSource: null,
  bookmarksById: {},

  hydrateApp: async () => {
    const [feed, bookmarkRows] = await Promise.all([
      storageService.loadFeedCache(),
      storageService.loadBookmarks(),
    ]);
    const bookmarksById = Object.fromEntries(
      bookmarkRows.map((b) => [b.id, b]),
    );
    if (feed) {
      const itemsById = itemsFromRecordString(feed.itemsById);
      const end =
        typeof feed.feedEndIndex === "number" && feed.feedEndIndex > 0
          ? Math.min(feed.feedEndIndex, feed.topStoryIds.length)
          : Math.min(PAGE_SIZE, feed.topStoryIds.length);
      set({
        isHydrated: true,
        topStoryIds: feed.topStoryIds,
        itemsById,
        feedEndIndex: end,
        lastSource: "cache",
        bookmarksById,
      });
    } else {
      set({
        isHydrated: true,
        bookmarksById,
        lastSource: null,
      });
    }
  },

  rehydrateFeedFromDisk: async () => {
    const feed = await storageService.loadFeedCache();
    if (!feed) return;
    const itemsById = itemsFromRecordString(feed.itemsById);
    const end =
      typeof feed.feedEndIndex === "number" && feed.feedEndIndex > 0
        ? Math.min(feed.feedEndIndex, feed.topStoryIds.length)
        : Math.min(PAGE_SIZE, feed.topStoryIds.length);
    set({
      topStoryIds: feed.topStoryIds,
      itemsById,
      feedEndIndex: end,
      lastSource: "cache",
    });
  },

  beginFetch: () => {
    const next = get().fetchSeq + 1;
    set({ fetchSeq: next });
    return next;
  },

  isStaleFetch: (seq: number) => get().fetchSeq !== seq,

  setFeedLoading: (patch) => set(patch),

  replaceFeedFromApi: async ({ topStoryIds, items, feedEndIndex }) => {
    const merged: Record<number, HackerNewsItem> = { ...get().itemsById };
    items.forEach((i) => {
      merged[i.id] = i;
    });
    set({
      topStoryIds,
      itemsById: merged,
      feedEndIndex,
      lastSource: "api",
      error: null,
    });
    await storageService.saveFeedCache({
      topStoryIds,
      itemsById: toStringKeys(merged),
      feedEndIndex,
    });
  },

  appendPageFromApi: async ({ items, feedEndIndex }) => {
    const merged: Record<number, HackerNewsItem> = { ...get().itemsById };
    items.forEach((i) => {
      merged[i.id] = i;
    });
    set({
      itemsById: merged,
      feedEndIndex,
      lastSource: "api",
      error: null,
    });
    const s = get();
    await storageService.saveFeedCache({
      topStoryIds: s.topStoryIds,
      itemsById: toStringKeys(s.itemsById),
      feedEndIndex: s.feedEndIndex,
    });
  },

  advanceFeedWindowOffline: async (nextEndIndex) => {
    set({ feedEndIndex: nextEndIndex, lastSource: "cache" });
    const s = get();
    await storageService.saveFeedCache({
      topStoryIds: s.topStoryIds,
      itemsById: toStringKeys(s.itemsById),
      feedEndIndex: s.feedEndIndex,
    });
  },

  toggleBookmark: (item) => {
    const state = get();
    const next = { ...state.bookmarksById };
    if (next[item.id]) delete next[item.id];
    else next[item.id] = { id: item.id, savedAt: Date.now(), item };
    set({ bookmarksById: next });
    void storageService.saveBookmarks(Object.values(next));
  },
}));
