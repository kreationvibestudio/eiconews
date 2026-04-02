export type StrapiListResponse<T> = {
  data: Array<{
    id: number;
    documentId?: string;
    attributes?: T; // Strapi v4 style
  } & T>;
  meta?: unknown;
};

export type Article = {
  title: string;
  slug: string;
  excerpt?: string | null;
  contentHtml: string;
  publishedAt?: string | null;
  isBreaking?: boolean;
  isFeatured?: boolean;
  featuredRank?: number | null;
  viewCount?: number | string;
  author?: any;
  featuredImage?: any;
  categories?: any;
  tags?: any;
};

