export type UserRole = 'admin' | 'editor' | 'author' | 'reader';

export interface Profile {
  id: string;
  email?: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  role: UserRole;
  created_at: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  display_order?: number;
  count?: number;
}

export interface Issue {
  id: string;
  title: string;
  slug: string;
  cover_image: string;
  edition_label?: string;
  description?: string;
  published_date?: string;
  pdf_url?: string;
  flipbook_url?: string;
  is_published: boolean;
  is_latest?: boolean;
  display_order?: number;
  created_at?: string;
  updated_at?: string;
  articles_count?: number;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string; // Tiptap HTML string or markdown
  featured_image: string;
  author_id?: string;
  author_name: string;
  author_image?: string;
  author_description?: string;
  author?: Profile;
  category_id?: string;
  category_name?: string;
  category_slug?: string;
  category?: Category;
  issue_id?: string;
  issue_title?: string;
  is_cover_story?: boolean;
  tags: string[];
  status: 'draft' | 'published' | 'archived';
  is_featured: boolean;
  views_count: number;
  likes_count: number;
  read_time: string;
  published_at: string;
  notification_sent_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id?: string;
  name: string;
  email?: string;
  is_anonymous: boolean;
  content: string;
  status: 'approved' | 'pending' | 'flagged' | 'spam';
  parent_id?: string;
  profiles?: {
    display_name: string;
    avatar_url?: string;
  };
  created_at: string;
  updated_at?: string;
}

export interface Subscriber {
  id: string;
  email: string;
  status: 'active' | 'unsubscribed';
  created_at: string;
}

export interface Podcast {
  id: string;
  title: string;
  youtube_url: string;
  youtube_id: string;
  description?: string;
  episode_label?: string;
  is_published: boolean;
  published_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface Documentary {
  id: string;
  title: string;
  youtube_url: string;
  youtube_id: string;
  description?: string;
  label?: string;
  is_published: boolean;
  published_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface Topic {
  id: string;
  title: string;
  slug: string;
  description?: string;
  is_published: boolean;
  display_order: number;
  posts_count?: number;
  posts?: Post[];
  created_at?: string;
  updated_at?: string;
}

export interface SectionVisibility {
  issues: boolean;
  podcasts: boolean;
  documentaries: boolean;
  topics: boolean;
  about: boolean;
}

export const DEFAULT_SECTION_VISIBILITY: SectionVisibility = {
  issues: true,
  podcasts: true,
  documentaries: true,
  topics: true,
  about: true,
};

export const DEFAULT_NAV_ORDER: string[] = [
  "home",
  "issues",
  "category:article",
  "category:essay",
  "category:interview",
  "documentaries",
  "podcasts",
  "topics",
  "about",
];

export interface Feedback {
  id: string;
  contact?: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface Author {
  id: string;
  name: string;
  photo_url?: string;
  bio?: string;
  created_at?: string;
  updated_at?: string;
}
