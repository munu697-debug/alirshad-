-- Run this once in the Supabase SQL Editor to add Flipbook and PDF URL support to issues.
-- Safe to run multiple times.

ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS pdf_url TEXT;
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS flipbook_url TEXT;

NOTIFY pgrst, 'reload schema';
