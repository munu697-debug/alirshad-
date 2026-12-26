"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ListMusic,
  PlusCircle,
  Trash2,
  Loader2,
  ExternalLink,
  Eye,
  EyeOff,
  Search,
  ArrowUp,
  ArrowDown,
  X,
  Check,
  Plus,
} from "lucide-react";
import type { Post, Topic } from "@/lib/types";
import { formatDate } from "@/lib/utils";

interface ArchiveTopicsClientProps {
  initialTopics: Topic[];
  publishedPosts: Post[];
}

export function ArchiveTopicsClient({
  initialTopics,
  publishedPosts,
}: ArchiveTopicsClientProps) {
  const router = useRouter();
  const [topics, setTopics] = useState<Topic[]>(initialTopics);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(
    initialTopics[0]?.id ?? null
  );

  // Create topic form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  // Playlist editing state
  const [searchQuery, setSearchQuery] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId) ?? null,
    [topics, selectedTopicId]
  );

  const selectedPostIds = useMemo(
    () => new Set((selectedTopic?.posts || []).map((p) => p.id)),
    [selectedTopic]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return publishedPosts;
    return publishedPosts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.author_name.toLowerCase().includes(q) ||
        (p.category_name || "").toLowerCase().includes(q)
    );
  }, [publishedPosts, searchQuery]);

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!title.trim()) {
      setError("Please enter a topic title.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          is_published: isPublished,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not create topic.");
      } else {
        const created: Topic = { ...data.topic, posts: [], posts_count: 0 };
        setTopics((prev) => [created, ...prev]);
        setSelectedTopicId(created.id);
        setTitle("");
        setDescription("");
        setIsPublished(true);
        router.refresh();
      }
    } catch {
      setError("Network error while creating topic.");
    } finally {
      setCreating(false);
    }
  };

  const toggleTopicPublish = async (topic: Topic) => {
    setBusyKey(`pub-${topic.id}`);
    try {
      const res = await fetch(`/api/topics/${topic.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: !topic.is_published }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTopics((prev) =>
          prev.map((t) =>
            t.id === topic.id ? { ...t, is_published: !topic.is_published } : t
          )
        );
        router.refresh();
      } else {
        alert(data.error || "Could not update topic.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteTopic = async (topic: Topic) => {
    if (!confirm(`Delete topic "${topic.title}"? The articles themselves will not be deleted.`)) {
      return;
    }
    setBusyKey(`del-${topic.id}`);
    try {
      const res = await fetch(`/api/topics/${topic.id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.success) {
        const remaining = topics.filter((t) => t.id !== topic.id);
        setTopics(remaining);
        if (selectedTopicId === topic.id) {
          setSelectedTopicId(remaining[0]?.id ?? null);
        }
        router.refresh();
      } else {
        alert(data.error || "Could not delete topic.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddPost = async (post: Post) => {
    if (!selectedTopic || selectedPostIds.has(post.id)) return;
    setBusyKey(`add-${post.id}`);
    try {
      const res = await fetch(`/api/topics/${selectedTopic.id}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTopics((prev) =>
          prev.map((t) => {
            if (t.id !== selectedTopic.id) return t;
            const nextPosts = [...(t.posts || []), post];
            return { ...t, posts: nextPosts, posts_count: nextPosts.length };
          })
        );
        router.refresh();
      } else {
        alert(data.error || "Could not add article to topic.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleRemovePost = async (postId: string) => {
    if (!selectedTopic) return;
    setBusyKey(`rm-${postId}`);
    try {
      const res = await fetch(
        `/api/topics/${selectedTopic.id}/posts?postId=${encodeURIComponent(postId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setTopics((prev) =>
          prev.map((t) => {
            if (t.id !== selectedTopic.id) return t;
            const nextPosts = (t.posts || []).filter((p) => p.id !== postId);
            return { ...t, posts: nextPosts, posts_count: nextPosts.length };
          })
        );
        router.refresh();
      } else {
        alert(data.error || "Could not remove article.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleMovePost = async (index: number, direction: -1 | 1) => {
    if (!selectedTopic || !selectedTopic.posts) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= selectedTopic.posts.length) return;

    const reordered = [...selectedTopic.posts];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    // Optimistic update
    setTopics((prev) =>
      prev.map((t) => (t.id === selectedTopic.id ? { ...t, posts: reordered } : t))
    );

    try {
      await fetch(`/api/topics/${selectedTopic.id}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postIds: reordered.map((p) => p.id) }),
      });
      router.refresh();
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-sans text-primary flex items-center gap-2.5">
            <ListMusic className="w-6 h-6 text-accent" />
            <span>Archive &amp; Topic Playlists</span>
          </h1>
          <p className="text-xs text-secondary mt-1">
            Create topic playlists and group already-released articles under each subject for readers.
          </p>
        </div>
        <Link
          href="/topics"
          target="_blank"
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-primary text-xs font-semibold rounded-xl hover:border-accent hover:text-accent transition-all"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>View Public Topics Page</span>
        </Link>
      </div>

      {/* Create Topic Form */}
      <form
        onSubmit={handleCreateTopic}
        className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 sm:p-8 space-y-4"
      >
        <h2 className="text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-accent" />
          <span>Create New Topic Playlist</span>
        </h2>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">
              Topic / Subject Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Beary Language & Heritage, Philosophy Series..."
              className="w-full px-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-accent focus:bg-white font-malayalam"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of what this topic playlist covers..."
              className="w-full px-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-accent focus:bg-white font-malayalam"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="rounded border-gray-300 text-accent focus:ring-accent"
            />
            <span>Visible to readers on public Topics page</span>
          </label>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-xl shadow-sm transition-all disabled:opacity-60"
          >
            {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlusCircle className="w-3.5 h-3.5" />}
            <span>Create Topic</span>
          </button>
        </div>
      </form>

      {/* Main Split: Topics List + Selected Topic Playlist Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Topics Sidebar */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-gray-100 shadow-xs p-5 space-y-3 h-fit">
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider px-1">
            Topic Playlists ({topics.length})
          </h2>

          {topics.length === 0 ? (
            <p className="text-xs text-muted py-6 text-center">
              No topic playlists yet. Create one above!
            </p>
          ) : (
            <div className="space-y-2">
              {topics.map((topic) => {
                const isSelected = topic.id === selectedTopicId;
                return (
                  <div
                    key={topic.id}
                    onClick={() => setSelectedTopicId(topic.id)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? "border-accent bg-accent-light/40 shadow-xs"
                        : "border-gray-100 hover:border-gray-200 bg-gray-50/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-primary font-malayalam truncate">
                          {topic.title}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[11px] text-secondary font-medium">
                            {topic.posts?.length ?? topic.posts_count ?? 0} articles
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              topic.is_published
                                ? "bg-green-50 text-green-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {topic.is_published ? "Public" : "Hidden"}
                          </span>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => toggleTopicPublish(topic)}
                          disabled={busyKey === `pub-${topic.id}`}
                          className="p-1.5 text-secondary hover:text-primary rounded-lg hover:bg-white transition-colors"
                          title={topic.is_published ? "Hide from public" : "Publish"}
                        >
                          {topic.is_published ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTopic(topic)}
                          disabled={busyKey === `del-${topic.id}`}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete topic"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Topic Playlist Manager */}
        <div className="lg:col-span-8 space-y-6">
          {!selectedTopic ? (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-12 text-center text-xs text-muted">
              Select or create a topic playlist on the left to add articles.
            </div>
          ) : (
            <>
              {/* Current Articles in Playlist */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-gray-100">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-accent">
                      Playlist Contents
                    </span>
                    <h2 className="text-base font-bold text-primary font-malayalam">
                      {selectedTopic.title}
                    </h2>
                  </div>
                  {selectedTopic.is_published && (
                    <Link
                      href={`/topics/${selectedTopic.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                    >
                      <span>Open Public Playlist</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>

                {!selectedTopic.posts || selectedTopic.posts.length === 0 ? (
                  <p className="text-xs text-muted py-6 text-center">
                    No articles in this topic yet. Add released articles from the list below.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {selectedTopic.posts.map((post, idx) => (
                      <div
                        key={post.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-accent-light text-accent text-[11px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-primary font-malayalam truncate">
                              {post.title}
                            </p>
                            <span className="text-[11px] text-muted">
                              {post.author_name} • {post.category_name || "Article"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMovePost(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 text-secondary hover:text-primary hover:bg-gray-100 rounded-lg disabled:opacity-30"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMovePost(idx, 1)}
                            disabled={idx === selectedTopic.posts!.length - 1}
                            className="p-1.5 text-secondary hover:text-primary hover:bg-gray-100 rounded-lg disabled:opacity-30"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePost(post.id)}
                            disabled={busyKey === `rm-${post.id}`}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                            title="Remove from topic"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Already-Released Articles */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                    Add Released Articles
                  </h3>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search articles..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="max-h-96 overflow-y-auto divide-y divide-gray-100 pr-1">
                  {filteredPosts.length === 0 ? (
                    <p className="text-xs text-muted py-6 text-center">
                      No matching published articles found.
                    </p>
                  ) : (
                    filteredPosts.map((post) => {
                      const alreadyAdded = selectedPostIds.has(post.id);
                      const isAdding = busyKey === `add-${post.id}`;
                      return (
                        <div
                          key={post.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-primary font-malayalam truncate">
                              {post.title}
                            </p>
                            <span className="text-[11px] text-muted">
                              {post.author_name} • {post.category_name || "Article"} •{" "}
                              {formatDate(post.published_at)}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={alreadyAdded || isAdding}
                            onClick={() => handleAddPost(post)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                              alreadyAdded
                                ? "bg-green-50 text-green-700 cursor-default"
                                : "bg-accent-light text-accent hover:bg-accent hover:text-white"
                            }`}
                          >
                            {isAdding ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : alreadyAdded ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
                                <span>Add</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
