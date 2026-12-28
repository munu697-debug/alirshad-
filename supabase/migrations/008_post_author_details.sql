-- Add optional author image and author description/bio fields to posts
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS author_image TEXT,
  ADD COLUMN IF NOT EXISTS author_description TEXT;
