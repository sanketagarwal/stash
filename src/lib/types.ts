export interface Bookmark {
  id: number;
  url: string;
  title: string | null;
  summary: string | null;
  tags: string[] | null;
  favicon: string | null;
  createdAt: string;
}
