-- Create topics (curated article playlists) and topic_posts join table
CREATE TABLE IF NOT EXISTS public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.topic_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (topic_id, post_id)
);

CREATE INDEX IF NOT EXISTS idx_topic_posts_topic_id ON public.topic_posts(topic_id, position);

ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_posts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'topics' AND policyname = 'Public can view published topics'
  ) THEN
    CREATE POLICY "Public can view published topics"
      ON public.topics FOR SELECT
      USING (is_published = true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'topic_posts' AND policyname = 'Public can view published topic posts'
  ) THEN
    CREATE POLICY "Public can view published topic posts"
      ON public.topic_posts FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM public.topics t
          WHERE t.id = topic_posts.topic_id AND t.is_published = true
        )
      );
  END IF;
END $$;
