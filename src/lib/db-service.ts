import { createClient } from './supabase/server';
import { createAdminClient } from './supabase/admin';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE, verifyAdminToken } from './auth';
import { Post, Category, Author, Comment, Subscriber, Issue, Podcast, Documentary, Topic, SectionVisibility, DEFAULT_SECTION_VISIBILITY, DEFAULT_NAV_ORDER, Feedback } from './types';

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url && key &&
    !url.includes('your-project') &&
    !url.includes('demo.supabase')
  );
}

/**
 * The admin logs in with a signed cookie, not a Supabase session, so RLS treats them as a
 * visitor. For verified admin requests only, read with the service-role client so drafts
 * and archived posts are visible in the dashboard.
 */
async function isVerifiedAdmin(): Promise<boolean> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  try {
    const store = await cookies();
    return (await verifyAdminToken(store.get(ADMIN_COOKIE)?.value)) !== null;
  } catch {
    return false;
  }
}

function withCategory(row: any): Post {
  if (!row) return row;
  const cat = row.categories;
  return {
    ...row,
    category_name: row.category_name || cat?.name,
    category_slug: row.category_slug || cat?.slug,
  } as Post;
}

export async function getPosts(options?: {
  categorySlug?: string;
  authorName?: string;
  issueId?: string;
  issueSlug?: string;
  coverStoryOnly?: boolean;
  limit?: number;
  featuredOnly?: boolean;
  status?: 'published' | 'draft' | 'archived' | 'all';
}): Promise<Post[]> {
  if (!isSupabaseConfigured()) return [];

  const { categorySlug, authorName, issueId, issueSlug, coverStoryOnly, limit, featuredOnly, status = 'published' } = options || {};

  try {
    const supabase = status !== 'published' && (await isVerifiedAdmin())
      ? createAdminClient()
      : await createClient();
    let query = supabase
      .from('posts')
      .select('*, categories(id, name, slug)');

    if (status !== 'all') query = query.eq('status', status);
    if (featuredOnly) query = query.eq('is_featured', true);
    if (coverStoryOnly) query = query.eq('is_cover_story', true);
    if (authorName) query = query.ilike('author_name', `%${decodeURIComponent(authorName)}%`);

    if (issueId) {
      query = query.eq('issue_id', issueId);
    } else if (issueSlug) {
      const { data: issue } = await supabase
        .from('issues')
        .select('id')
        .eq('slug', decodeURIComponent(issueSlug))
        .single();
      if (issue) query = query.eq('issue_id', issue.id);
      else return [];
    }

    if (categorySlug) {
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', categorySlug)
        .single();
      if (cat) query = query.eq('category_id', cat.id);
      else return [];
    }

    query = query.order('published_at', { ascending: false });
    if (limit) query = query.limit(limit);

    const { data, error } = await query;
    if (error) {
      console.warn('getPosts fallback:', error.message);
      return [];
    }
    return ((data as any[]) ?? []).map(withCategory);
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('getPosts exception:', err);
    return [];
  }
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('posts')
      .select('*, categories(id, name, slug)')
      .eq('slug', decodeURIComponent(slug))
      .single();
    if (error) return null;
    const post = withCategory(data);
    if (post && post.author_name && (!post.author_image || !post.author_description)) {
      const { data: authorRow } = await supabase
        .from('authors')
        .select('photo_url, bio')
        .ilike('name', post.author_name.trim())
        .maybeSingle();

      if (authorRow) {
        if (!post.author_image && authorRow.photo_url) {
          post.author_image = authorRow.photo_url;
        }
        if (!post.author_description && authorRow.bio) {
          post.author_description = authorRow.bio;
        }
      }
    }
    return post;
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    return null;
  }
}

export async function getPostById(id: string): Promise<Post | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = (await isVerifiedAdmin()) ? createAdminClient() : await createClient();
    const { data, error } = await supabase
      .from('posts')
      .select('*, categories(id, name, slug)')
      .eq('id', id)
      .single();
    if (error) return null;
    const post = withCategory(data);
    if (post && post.author_name && (!post.author_image || !post.author_description)) {
      const { data: authorRow } = await supabase
        .from('authors')
        .select('photo_url, bio')
        .ilike('name', post.author_name.trim())
        .maybeSingle();

      if (authorRow) {
        if (!post.author_image && authorRow.photo_url) {
          post.author_image = authorRow.photo_url;
        }
        if (!post.author_description && authorRow.bio) {
          post.author_description = authorRow.bio;
        }
      }
    }
    return post;
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    return null;
  }
}

export async function savePost(postData: Partial<Post>): Promise<Post | null> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');

  try {
    const supabase = createAdminClient();
    const { categories, issues, author, category, category_name, category_slug, issue_title, ...cleanData } = postData as any;

    if (cleanData.id) {
      const { data, error } = await supabase
        .from('posts')
        .update({ ...cleanData, updated_at: new Date().toISOString() })
        .eq('id', cleanData.id)
        .select()
        .single();
      if (error) { throw new Error('Could not update article: ' + error.message); }
      return data as Post;
    } else {
      const { data, error } = await supabase
        .from('posts')
        .insert({
          ...cleanData,
          views_count: 0,
          likes_count: 0,
          published_at: cleanData.published_at || new Date().toISOString(),
        })
        .select()
        .single();
      if (error) { throw new Error('Could not save article: ' + error.message); }
      return data as Post;
    }
  } catch (err) {
    console.error('savePost exception:', err);
    throw err;
  }
}

export async function deletePost(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('posts').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function getIssues(options?: { publishedOnly?: boolean }): Promise<Issue[]> {
  if (!isSupabaseConfigured()) return [];

  const { publishedOnly = false } = options || {};

  try {
    const supabase = await createClient();
    let query = supabase.from('issues').select('*');

    if (publishedOnly) {
      query = query.eq('is_published', true);
    }

    query = query
      .order('is_latest', { ascending: false })
      .order('display_order', { ascending: true })
      .order('published_date', { ascending: false });

    const { data, error } = await query;
    if (error || !data) {
      return [];
    }

    const issueIds = data.map((item: any) => item.id).filter(Boolean);
    const countsByIssueId: Record<string, number> = {};
    let hasComputedCounts = false;

    if (issueIds.length > 0) {
      const { data: postRows, error: postsError } = await supabase
        .from('posts')
        .select('issue_id')
        .in('issue_id', issueIds)
        .eq('status', 'published');

      if (!postsError && postRows) {
        hasComputedCounts = true;
        for (const row of postRows) {
          if (row.issue_id) {
            countsByIssueId[row.issue_id] = (countsByIssueId[row.issue_id] || 0) + 1;
          }
        }
      }
    }

    return data.map((item: any) => ({
      ...item,
      articles_count: hasComputedCounts
        ? (countsByIssueId[item.id] ?? 0)
        : (item.articles_count ?? 0),
    })) as Issue[];
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    return [];
  }
}

export async function getIssueBySlug(slug: string): Promise<Issue | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('issues')
      .select('*')
      .eq('slug', decodeURIComponent(slug))
      .single();

    if (error || !data) return null;

    return data as Issue;
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    return null;
  }
}

export async function getIssueById(id: string): Promise<Issue | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('issues')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) return null;
    return data as Issue;
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    return null;
  }
}

export async function saveIssue(issueData: Partial<Issue>): Promise<Issue | null> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');

  try {
    const supabase = createAdminClient();

    // If marked as latest, unmark other issues
    if (issueData.is_latest) {
      await supabase
        .from('issues')
        .update({ is_latest: false })
        .neq('id', issueData.id || '00000000-0000-0000-0000-000000000000');
    }

    const basePayload = {
      title: issueData.title,
      slug: issueData.slug,
      cover_image: issueData.cover_image,
      edition_label: issueData.edition_label || 'PACKET EDITION',
      description: issueData.description || null,
      published_date: issueData.published_date || new Date().toISOString().split('T')[0],
      is_published: issueData.is_published ?? true,
      is_latest: issueData.is_latest ?? false,
      display_order: issueData.display_order ?? 0,
    };

    const fullPayload = {
      ...basePayload,
      pdf_url: issueData.pdf_url || null,
      flipbook_url: issueData.flipbook_url || null,
    };

    if (issueData.id) {
      const updatePayload = { ...fullPayload, updated_at: new Date().toISOString() };
      let { data, error } = await supabase
        .from('issues')
        .update(updatePayload)
        .eq('id', issueData.id)
        .select()
        .single();

      if (error && /pdf_url|flipbook_url/i.test(error.message)) {
        const retry = await supabase
          .from('issues')
          .update({ ...basePayload, updated_at: new Date().toISOString() })
          .eq('id', issueData.id)
          .select()
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        throw new Error('Could not update issue: ' + error.message);
      }
      return data as Issue;
    } else {
      let { data, error } = await supabase
        .from('issues')
        .insert(fullPayload)
        .select()
        .single();

      if (error && /pdf_url|flipbook_url/i.test(error.message)) {
        const retry = await supabase
          .from('issues')
          .insert(basePayload)
          .select()
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        throw new Error('Could not create issue: ' + error.message);
      }
      return data as Issue;
    }
  } catch (err) {
    console.error('saveIssue exception:', err);
    throw err;
  }
}

export async function deleteIssue(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('issues').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) return [];
    return (data as Category[]) ?? [];
  } catch {
    return [];
  }
}

export async function getComments(postId: string): Promise<Comment[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('comments')
      .select('*, profiles(display_name, avatar_url)')
      .eq('post_id', postId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data as Comment[]) ?? [];
  } catch {
    return [];
  }
}

export async function getAllComments(): Promise<Comment[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('comments')
      .select('*, profiles(display_name, avatar_url)')
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data as Comment[]) ?? [];
  } catch {
    return [];
  }
}

export async function addComment(commentData: Partial<Comment>): Promise<Comment | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    // Never trust a client-supplied user_id; derive it from the verified session.
    const { data: { user: sessionUser } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('comments')
      .insert({
        post_id: commentData.post_id,
        user_id: sessionUser?.id ?? null,
        name: commentData.name || 'Anonymous',
        email: commentData.email ?? null,
        is_anonymous: Boolean(commentData.is_anonymous),
        content: commentData.content,
        status: 'approved',
      })
      .select('*, profiles(display_name, avatar_url)')
      .single();
    if (error) { console.error('addComment error:', error.message); return null; }
    return data as Comment;
  } catch {
    return null;
  }
}

export async function toggleLike(postId: string): Promise<{ liked: boolean; count: number }> {
  if (!isSupabaseConfigured()) return { liked: false, count: 0 };

  try {
    const supabase = await createClient();
    const { data: post } = await supabase
      .from('posts')
      .select('likes_count')
      .eq('id', postId)
      .single();

    const count = (post?.likes_count ?? 0) + 1;
    await supabase.from('posts').update({ likes_count: count }).eq('id', postId);
    return { liked: true, count };
  } catch {
    return { liked: false, count: 0 };
  }
}

export async function incrementViews(postId: string): Promise<number> {
  if (!isSupabaseConfigured()) return 0;

  try {
    const supabase = await createClient();
    const { data: post } = await supabase
      .from('posts')
      .select('views_count')
      .eq('id', postId)
      .single();

    const views = (post?.views_count ?? 0) + 1;
    await supabase.from('posts').update({ views_count: views }).eq('id', postId);
    return views;
  } catch {
    return 0;
  }
}

export async function addSubscriber(email: string): Promise<{ success: boolean; message: string }> {
  const normalizedEmail = (email || '').toLowerCase().trim();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return { success: false, message: 'Invalid email address' };
  }

  if (!isSupabaseConfigured()) {
    return { success: false, message: 'Database not configured. Please set up Supabase.' };
  }

  try {
    const supabase = createAdminClient();
    const { error } = await supabase
      .from('subscribers')
      .insert({ email: normalizedEmail, status: 'active' });

    if (error) {
      if (error.code === '23505') {
        return { success: true, message: 'You are already subscribed!' };
      }
      console.error('addSubscriber database error:', error);
      return { success: false, message: 'Subscription failed: ' + error.message };
    }
    return { success: true, message: 'Thank you for subscribing to Al Irshad!' };
  } catch (err: any) {
    console.error('addSubscriber exception:', err);
    return { success: false, message: err?.message || 'An error occurred. Please try again.' };
  }
}

export async function getAllSubscribers(): Promise<Subscriber[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('subscribers')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data as Subscriber[]) ?? [];
  } catch {
    return [];
  }
}

export async function saveCategory(data: Partial<Category>): Promise<Category | null> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');

  try {
    const supabase = createAdminClient();
    const row = {
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      display_order: data.display_order ?? 0,
    };
    const query = data.id
      ? supabase.from('categories').update(row).eq('id', data.id)
      : supabase.from('categories').insert(row);
    const { data: saved, error } = await query.select().single();
    if (error) throw new Error('Could not save category: ' + error.message);
    return saved as Category;
  } catch (err) {
    console.error('saveCategory exception:', err);
    throw err;
  }
}

export async function deleteCategory(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('categories').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function getAuthors(): Promise<Author[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('authors')
      .select('*')
      .order('name', { ascending: true });

    if (error || !data) return [];
    return data as Author[];
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    return [];
  }
}

export async function saveAuthor(data: Partial<Author>): Promise<Author | null> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');

  try {
    const supabase = createAdminClient();
    const row = {
      name: data.name,
      photo_url: data.photo_url || null,
      bio: data.bio || null,
      updated_at: new Date().toISOString(),
    };
    const query = data.id
      ? supabase.from('authors').update(row).eq('id', data.id)
      : supabase.from('authors').insert(row);
    const { data: saved, error } = await query.select().single();
    if (error) throw new Error('Could not save author: ' + error.message);
    return saved as Author;
  } catch (err) {
    console.error('saveAuthor exception:', err);
    throw err;
  }
}

export async function deleteAuthor(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('authors').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function updateCommentStatus(id: string, status: Comment['status']): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = createAdminClient();
    const { error } = await supabase
      .from('comments')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function deleteComment(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('comments').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function getPodcasts(options?: { publishedOnly?: boolean }): Promise<Podcast[]> {
  if (!isSupabaseConfigured()) return [];

  const { publishedOnly = false } = options || {};

  try {
    const supabase = !publishedOnly && (await isVerifiedAdmin())
      ? createAdminClient()
      : await createClient();

    let query = supabase.from('podcasts').select('*');
    if (publishedOnly) {
      query = query.eq('is_published', true);
    }

    query = query.order('published_at', { ascending: false });
    const { data, error } = await query;
    if (error) {
      console.warn('getPodcasts fallback:', error.message);
      return [];
    }
    return (data || []) as Podcast[];
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('getPodcasts exception:', err);
    return [];
  }
}

export async function savePodcast(podcastData: Partial<Podcast>): Promise<Podcast | null> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');

  try {
    const supabase = createAdminClient();
    if (podcastData.id) {
      const { id, ...fields } = podcastData;
      const { data, error } = await supabase
        .from('podcasts')
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error('Could not update podcast: ' + error.message);
      return data as Podcast;
    } else {
      const { data, error } = await supabase
        .from('podcasts')
        .insert({
          ...podcastData,
          published_at: podcastData.published_at || new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw new Error('Could not save podcast: ' + error.message);
      return data as Podcast;
    }
  } catch (err) {
    console.error('savePodcast exception:', err);
    throw err;
  }
}

export async function deletePodcast(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('podcasts').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function getDocumentaries(options?: { publishedOnly?: boolean }): Promise<Documentary[]> {
  if (!isSupabaseConfigured()) return [];

  const { publishedOnly = false } = options || {};

  try {
    const supabase = !publishedOnly && (await isVerifiedAdmin())
      ? createAdminClient()
      : await createClient();

    let query = supabase.from('documentaries').select('*');
    if (publishedOnly) {
      query = query.eq('is_published', true);
    }

    query = query.order('published_at', { ascending: false });
    const { data, error } = await query;
    if (error) {
      console.warn('getDocumentaries fallback:', error.message);
      return [];
    }
    return (data || []) as Documentary[];
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('getDocumentaries exception:', err);
    return [];
  }
}

export async function saveDocumentary(docData: Partial<Documentary>): Promise<Documentary | null> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');

  try {
    const supabase = createAdminClient();
    if (docData.id) {
      const { id, ...fields } = docData;
      const { data, error } = await supabase
        .from('documentaries')
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error('Could not update documentary: ' + error.message);
      return data as Documentary;
    } else {
      const { data, error } = await supabase
        .from('documentaries')
        .insert({
          ...docData,
          published_at: docData.published_at || new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw new Error('Could not save documentary: ' + error.message);
      return data as Documentary;
    }
  } catch (err) {
    console.error('saveDocumentary exception:', err);
    throw err;
  }
}

export async function deleteDocumentary(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('documentaries').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function getTopics(options?: { publishedOnly?: boolean }): Promise<Topic[]> {
  if (!isSupabaseConfigured()) return [];

  const { publishedOnly = false } = options || {};

  try {
    const supabase = !publishedOnly && (await isVerifiedAdmin())
      ? createAdminClient()
      : await createClient();

    let query = supabase
      .from('topics')
      .select('*, topic_posts(position, posts(*, categories(id, name, slug)))')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (publishedOnly) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query;
    if (error || !data) {
      console.warn('getTopics fallback:', error?.message);
      return [];
    }

    return data.map((item: any) => {
      const rawLinks = Array.isArray(item.topic_posts) ? item.topic_posts : [];
      const sortedLinks = [...rawLinks].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      const posts = sortedLinks
        .map((tp: any) => (tp.posts ? withCategory(tp.posts) : null))
        .filter((p: Post | null): p is Post => Boolean(p && (!publishedOnly || p.status === 'published')));

      const { topic_posts: _ignored, ...rest } = item;
      return {
        ...rest,
        posts_count: posts.length,
        posts,
      } as Topic;
    });
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('getTopics exception:', err);
    return [];
  }
}

export async function getTopicBySlug(slug: string): Promise<Topic | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('topics')
      .select('*, topic_posts(position, posts(*, categories(id, name, slug)))')
      .eq('slug', decodeURIComponent(slug))
      .eq('is_published', true)
      .single();

    if (error || !data) return null;

    const rawLinks = Array.isArray((data as any).topic_posts) ? (data as any).topic_posts : [];
    const sortedLinks = [...rawLinks].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    const posts = sortedLinks
      .map((tp: any) => (tp.posts ? withCategory(tp.posts) : null))
      .filter((p: Post | null): p is Post => Boolean(p && p.status === 'published'));

    const { topic_posts: _ignored, ...rest } = data as any;
    return {
      ...rest,
      posts_count: posts.length,
      posts,
    } as Topic;
  } catch (err: any) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    return null;
  }
}

export async function saveTopic(topicData: Partial<Topic>): Promise<Topic | null> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');

  try {
    const supabase = createAdminClient();
    if (topicData.id) {
      const { id, posts: _p, posts_count: _pc, ...fields } = topicData;
      const { data, error } = await supabase
        .from('topics')
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error('Could not update topic: ' + error.message);
      return { ...(data as Topic), posts: [], posts_count: 0 };
    } else {
      const { posts: _p, posts_count: _pc, ...fields } = topicData;
      const { data, error } = await supabase
        .from('topics')
        .insert(fields)
        .select()
        .single();
      if (error) throw new Error('Could not save topic: ' + error.message);
      return { ...(data as Topic), posts: [], posts_count: 0 };
    }
  } catch (err) {
    console.error('saveTopic exception:', err);
    throw err;
  }
}

export async function deleteTopic(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('topics').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function addPostToTopic(topicId: string, postId: string): Promise<void> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');
  const supabase = createAdminClient();

  const { data: existing } = await supabase
    .from('topic_posts')
    .select('position')
    .eq('topic_id', topicId)
    .order('position', { ascending: false })
    .limit(1);

  const nextPosition = existing && existing.length > 0 ? (existing[0].position ?? 0) + 1 : 0;

  const { error } = await supabase
    .from('topic_posts')
    .upsert({ topic_id: topicId, post_id: postId, position: nextPosition }, { onConflict: 'topic_id,post_id' });

  if (error) throw new Error('Could not add article to topic: ' + error.message);
}

export async function removePostFromTopic(topicId: string, postId: string): Promise<void> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');
  const supabase = createAdminClient();
  const { error } = await supabase
    .from('topic_posts')
    .delete()
    .eq('topic_id', topicId)
    .eq('post_id', postId);

  if (error) throw new Error('Could not remove article from topic: ' + error.message);
}

export async function reorderTopicPosts(topicId: string, postIds: string[]): Promise<void> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');
  const supabase = createAdminClient();

  await Promise.all(
    postIds.map((postId, index) =>
      supabase
        .from('topic_posts')
        .update({ position: index })
        .eq('topic_id', topicId)
        .eq('post_id', postId)
    )
  );
}

export async function getSectionVisibility(): Promise<SectionVisibility> {
  if (!isSupabaseConfigured()) return DEFAULT_SECTION_VISIBILITY;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'section_visibility')
      .single();

    if (error || !data?.value) {
      return DEFAULT_SECTION_VISIBILITY;
    }

    return {
      ...DEFAULT_SECTION_VISIBILITY,
      ...(typeof data.value === 'object' ? data.value : {}),
    };
  } catch {
    return DEFAULT_SECTION_VISIBILITY;
  }
}

export async function saveSectionVisibility(visibility: Partial<SectionVisibility>): Promise<SectionVisibility> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');

  const current = await getSectionVisibility();
  const next: SectionVisibility = {
    issues: typeof visibility.issues === 'boolean' ? visibility.issues : current.issues,
    podcasts: typeof visibility.podcasts === 'boolean' ? visibility.podcasts : current.podcasts,
    documentaries: typeof visibility.documentaries === 'boolean' ? visibility.documentaries : current.documentaries,
    topics: typeof visibility.topics === 'boolean' ? visibility.topics : current.topics,
    about: typeof visibility.about === 'boolean' ? visibility.about : current.about,
  };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from('site_settings')
    .upsert(
      { key: 'section_visibility', value: next, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    );

  if (error) throw new Error('Could not save section visibility: ' + error.message);
  return next;
}

export async function getNavOrder(): Promise<string[]> {
  if (!isSupabaseConfigured()) return DEFAULT_NAV_ORDER;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'nav_order')
      .single();

    if (error || !Array.isArray(data?.value) || data.value.length === 0) {
      return DEFAULT_NAV_ORDER;
    }

    return data.value.map(String);
  } catch {
    return DEFAULT_NAV_ORDER;
  }
}

export async function saveNavOrder(order: string[]): Promise<string[]> {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured on the server.');

  const cleaned = order.map((item) => String(item).trim()).filter(Boolean);
  const supabase = createAdminClient();
  const { error } = await supabase
    .from('site_settings')
    .upsert(
      { key: 'nav_order', value: cleaned, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    );

  if (error) throw new Error('Could not save navigation order: ' + error.message);
  return cleaned;
}

export async function getFeedbacks(): Promise<Feedback[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('feedbacks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data as Feedback[];
  } catch {
    return [];
  }
}

export async function saveFeedback(contact: string, message: string): Promise<Feedback | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('feedbacks')
      .insert({
        contact: contact || null,
        message,
        is_read: false,
      })
      .select()
      .single();

    if (error) {
      console.warn('saveFeedback error:', error.message);
      return null;
    }
    return data as Feedback;
  } catch {
    return null;
  }
}

export async function updateFeedbackRead(id: string, isRead: boolean): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = createAdminClient();
    const { error } = await supabase
      .from('feedbacks')
      .update({ is_read: isRead })
      .eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function deleteFeedback(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('feedbacks').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}
