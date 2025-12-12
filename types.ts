export interface Bookmark {
  id: string;
  url: string;
  title: string;
  description: string;
  tags: string[];
  folder?: string; // New folder property
  visualBase64: string | null;
  createdAt: number;
}

export interface SearchResult {
  id: string;
  score: number;
}

export enum ViewMode {
  GRID = 'GRID',
  LIST = 'LIST',
}