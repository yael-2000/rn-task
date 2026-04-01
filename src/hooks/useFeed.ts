import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { fetchItemsParallel, fetchTopStoryIds } from "../api/hnClient";
import {
  fetchNetworkStatus,
  useNetworkStatus,
} from "../services/network.service";
import { PAGE_SIZE, useFeedStore } from "../store/feedStore";
import type { HackerNewsItem } from "../types/hackernews";

export interface FeedRow {
  id: number;
  item: HackerNewsItem;
}

let sessionInitialOnlineFeedStarted = false;

export function useFeed() {
  const { isOnline, isOffline } = useNetworkStatus();

  const isHydrated = useFeedStore((s) => s.isHydrated);
  const topStoryIds = useFeedStore((s) => s.topStoryIds);
  const itemsById = useFeedStore((s) => s.itemsById);
  const feedEndIndex = useFeedStore((s) => s.feedEndIndex);
  const isLoadingInitial = useFeedStore((s) => s.isLoadingInitial);
  const isRefreshing = useFeedStore((s) => s.isRefreshing);
  const isLoadingMore = useFeedStore((s) => s.isLoadingMore);
  const error = useFeedStore((s) => s.error);
  const lastSource = useFeedStore((s) => s.lastSource);

  const beginFetch = useFeedStore((s) => s.beginFetch);
  const isStaleFetch = useFeedStore((s) => s.isStaleFetch);
  const setFeedLoading = useFeedStore((s) => s.setFeedLoading);
  const replaceFeedFromApi = useFeedStore((s) => s.replaceFeedFromApi);
  const appendPageFromApi = useFeedStore((s) => s.appendPageFromApi);
  const advanceFeedWindowOffline = useFeedStore(
    (s) => s.advanceFeedWindowOffline,
  );
  const rehydrateFeedFromDisk = useFeedStore((s) => s.rehydrateFeedFromDisk);

  const loadMoreTokenRef = useRef(0);
  const initialFetchTokenRef = useRef(0);
  const refreshRequestedRef = useRef(false);
  const hasTriggeredInitialAnimationRef = useRef(false);
  const [feedAnimationKey, setFeedAnimationKey] = useState(0);
  const [shouldAnimateFeed, setShouldAnimateFeed] = useState(false);

  const runInitialOnline = useCallback(async () => {
    const token = ++initialFetchTokenRef.current;
    setFeedLoading({ isLoadingInitial: true, error: null });
    try {
      const net = await fetchNetworkStatus();
      if (!net.isConnected || net.isInternetReachable === false) {
        if (token === initialFetchTokenRef.current)
          setFeedLoading({ isLoadingInitial: false });
        return;
      }
      const ids = await fetchTopStoryIds();
      if (token !== initialFetchTokenRef.current) return;
      const slice = ids.slice(0, PAGE_SIZE);
      const items = await fetchItemsParallel(slice);
      if (token !== initialFetchTokenRef.current) return;
      await replaceFeedFromApi({
        topStoryIds: ids,
        items,
        feedEndIndex: Math.min(PAGE_SIZE, ids.length),
      });
    } catch (e) {
      if (token === initialFetchTokenRef.current) {
        setFeedLoading({
          error: e instanceof Error ? e.message : "Failed to load feed",
        });
      }
    } finally {
      if (token === initialFetchTokenRef.current)
        setFeedLoading({ isLoadingInitial: false });
    }
  }, [replaceFeedFromApi, setFeedLoading]);

  useEffect(() => {
    if (!isHydrated) return;
    if (!isOnline) {
      sessionInitialOnlineFeedStarted = false;
      return;
    }
    if (sessionInitialOnlineFeedStarted) return;
    sessionInitialOnlineFeedStarted = true;
    void runInitialOnline();
  }, [isHydrated, isOnline, runInitialOnline]);

  const refresh = useCallback(async () => {
    if (!isHydrated) return;
    refreshRequestedRef.current = true;
    if (isOffline) {
      setFeedLoading({ isRefreshing: true });
      await rehydrateFeedFromDisk();
      setFeedLoading({ isRefreshing: false });
      return;
    }
    const seq = beginFetch();
    setFeedLoading({ isRefreshing: true, error: null });
    try {
      const net = await fetchNetworkStatus();
      if (!net.isConnected || net.isInternetReachable === false) {
        await rehydrateFeedFromDisk();
        return;
      }
      const ids = await fetchTopStoryIds();
      if (isStaleFetch(seq)) return;
      const slice = ids.slice(0, PAGE_SIZE);
      const items = await fetchItemsParallel(slice);
      if (isStaleFetch(seq)) return;
      await replaceFeedFromApi({
        topStoryIds: ids,
        items,
        feedEndIndex: Math.min(PAGE_SIZE, ids.length),
      });
    } catch (e) {
      if (!isStaleFetch(seq)) {
        setFeedLoading({
          error: e instanceof Error ? e.message : "Refresh failed",
        });
      }
    } finally {
      if (!isStaleFetch(seq)) setFeedLoading({ isRefreshing: false });
    }
  }, [
    beginFetch,
    isHydrated,
    isOffline,
    isStaleFetch,
    rehydrateFeedFromDisk,
    replaceFeedFromApi,
    setFeedLoading,
  ]);

  const loadMore = useCallback(async () => {
    if (!isHydrated) return;
    const state = useFeedStore.getState();
    const { topStoryIds: ids, feedEndIndex: end } = state;
    if (end >= ids.length) return;

    if (isOffline) {
      const next = Math.min(end + PAGE_SIZE, ids.length);
      await advanceFeedWindowOffline(next);
      return;
    }

    const token = ++loadMoreTokenRef.current;
    setFeedLoading({ isLoadingMore: true, error: null });
    try {
      const net = await fetchNetworkStatus();
      if (!net.isConnected || net.isInternetReachable === false) {
        const next = Math.min(end + PAGE_SIZE, ids.length);
        await advanceFeedWindowOffline(next);
        return;
      }
      const slice = ids.slice(end, Math.min(end + PAGE_SIZE, ids.length));
      if (slice.length === 0) return;
      const items = await fetchItemsParallel(slice);
      if (token !== loadMoreTokenRef.current) return;
      await appendPageFromApi({
        items,
        feedEndIndex: Math.min(end + PAGE_SIZE, ids.length),
      });
    } catch (e) {
      if (token === loadMoreTokenRef.current) {
        setFeedLoading({
          error: e instanceof Error ? e.message : "Failed to load more",
        });
      }
    } finally {
      if (token === loadMoreTokenRef.current)
        setFeedLoading({ isLoadingMore: false });
    }
  }, [
    advanceFeedWindowOffline,
    appendPageFromApi,
    isHydrated,
    isOffline,
    setFeedLoading,
  ]);

  const rows: FeedRow[] = useMemo(() => {
    const slice = topStoryIds.slice(0, feedEndIndex);
    const out: FeedRow[] = [];
    slice.forEach((id) => {
      const item = itemsById[id];
      if (item) out.push({ id, item });
    });
    return out;
  }, [topStoryIds, feedEndIndex, itemsById]);

  const hasMore = feedEndIndex < topStoryIds.length;

  useEffect(() => {
    if (!isHydrated) return;
    if (rows.length === 0) return;

    if (!hasTriggeredInitialAnimationRef.current) {
      hasTriggeredInitialAnimationRef.current = true;
      setFeedAnimationKey((k) => k + 1);
      setShouldAnimateFeed(true);
      return;
    }

    if (refreshRequestedRef.current) {
      refreshRequestedRef.current = false;
      setFeedAnimationKey((k) => k + 1);
      setShouldAnimateFeed(true);
    }
  }, [isHydrated, rows.length]);

  useEffect(() => {
    if (!shouldAnimateFeed) return;
    const frameId = requestAnimationFrame(() => {
      setShouldAnimateFeed(false);
    });
    return () => cancelAnimationFrame(frameId);
  }, [shouldAnimateFeed]);

  return {
    rows,
    hasMore,
    isHydrated,
    isLoadingInitial,
    isRefreshing,
    isLoadingMore,
    error,
    lastSource,
    isOffline,
    refresh,
    loadMore,
    shouldAnimateFeed,
    feedAnimationKey,
  };
}
