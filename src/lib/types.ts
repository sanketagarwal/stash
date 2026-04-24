export interface User {
  id: number;
  githubId: string;
  name: string | null;
  email: string | null;
  image: string | null;
  createdAt: string;
}

export interface ApiToken {
  id: number;
  name: string;
  token: string;
  createdAt: string;
}

export interface Bookmark {
  id: number;
  url: string;
  title: string | null;
  summary: string | null;
  tags: string[] | null;
  favicon: string | null;
  readingTime: number | null;
  userId: number | null;
  createdAt: string;
}

export interface Collection {
  id: number;
  name: string;
  description: string | null;
  isPublic: boolean;
  userId: number | null;
  createdAt: string;
}

export interface CollectionWithCount extends Collection {
  bookmarkCount: number;
}

export interface CollectionWithBookmarks extends Collection {
  bookmarks: Bookmark[];
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
