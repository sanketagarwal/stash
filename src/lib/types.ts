export interface Bookmark {
  id: number;
  url: string;
  title: string | null;
  summary: string | null;
  tags: string[] | null;
  favicon: string | null;
  readingTime: number | null;
  createdAt: string;
}

export interface Collection {
  id: number;
  name: string;
  description: string | null;
  isPublic: boolean;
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
