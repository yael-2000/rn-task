export type HackerNewsItemType =
  | "job"
  | "story"
  | "comment"
  | "poll"
  | "pollopt";

export interface HackerNewsItem {
  id: number;
  type?: HackerNewsItemType;
  deleted?: boolean;
  by?: string;
  time?: number;
  text?: string;
  dead?: boolean;
  parent?: number;
  poll?: number;
  kids?: number[];
  url?: string;
  score?: number;
  title?: string;
  parts?: number[];
  descendants?: number;
}
