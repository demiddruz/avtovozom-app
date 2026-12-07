export type BlogSection = {
  id: number;
  slug: string;
  title: string;
  description: string;
};

export type BlogTag = {
  slug: string;
  name: string;
  posts_count?: number;
};

export type BlogAuthor = {
  slug: string;
  name: string;
  initials: string;
  is_editorial: boolean;
  bio?: string;
  posts_count?: number;
};

export type BlogInline = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  href?: string;
};

export type BlogBlock =
  | { type: "paragraph"; inlines: BlogInline[] }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "list"; ordered?: boolean; items: BlogInline[][] }
  | { type: "image"; url: string; alt?: string }
  | { type: "table"; rows: string[][]; caption?: string };

export type BlogPostCard = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  seo_description?: string;
  cover_url: string;
  status: string;
  published_at: string | null;
  updated_at: string | null;
  created_at: string | null;
  section: BlogSection | null;
  tags: BlogTag[];
  author: BlogAuthor | null;
  like_count: number;
  comment_count: number;
  view_count: number;
  liked_by_me: boolean;
  brand_id: number | null;
  model_id: number | null;
  brand_name: string;
  model_name: string;
  as_editorial: boolean;
  body?: BlogBlock[];
  rejection_reason?: string;
  submitted_at?: string | null;
  comments?: BlogComment[];
  related?: BlogPostCard[];
};

export type BlogPostsList = {
  items: BlogPostCard[];
  total: number;
  page: number;
  limit?: number;
};

export type BlogComment = {
  id: number;
  parent_id: number | null;
  body: string;
  created_at: string | null;
  like_count: number;
  liked_by_me: boolean;
  is_post_author: boolean;
  can_delete: boolean;
  author: {
    name: string;
    initials: string;
    is_editorial: boolean;
  };
  replies?: BlogComment[];
};

export type BlogPostWrite = {
  title: string;
  excerpt: string;
  seo_description: string;
  slug?: string;
  section_id: number | null;
  brand_id: number | null;
  model_id: number | null;
  cover_url: string;
  body: BlogBlock[];
  tags: string[];
  as_editorial?: boolean;
};
