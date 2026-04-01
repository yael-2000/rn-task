import axios from 'axios';

import type { HackerNewsItem } from '../types/hackernews';

const client = axios.create({
  baseURL: 'https://hacker-news.firebaseio.com/v0',
  timeout: 20_000,
});

export async function fetchTopStoryIds(): Promise<number[]> {
  const { data } = await client.get<unknown>('/topstories.json');
  return Array.isArray(data) ? (data as number[]) : [];
}

export async function fetchItem(id: number): Promise<HackerNewsItem | null> {
  const { data } = await client.get<unknown>(`/item/${id}.json`);
  if (data === null || typeof data !== 'object') return null;
  const row = data as HackerNewsItem;
  return typeof row.id === 'number' ? row : null;
}

export async function fetchItemsParallel(ids: number[]): Promise<HackerNewsItem[]> {
  const results = await Promise.all(ids.map((id) => fetchItem(id)));
  return results.filter((item): item is HackerNewsItem => item !== null);
}
