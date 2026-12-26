"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mic, PlusCircle, Trash2, Loader2, ExternalLink, Eye, EyeOff, Youtube } from "lucide-react";
import type { Podcast } from "@/lib/types";
import { extractYouTubeId, getYouTubeEmbedUrl } from "@/lib/youtube";
import { formatDate } from "@/lib/utils";

export function PodcastsClient({ initialPodcasts }: { initialPodcasts: Podcast[] }) {
  const router = useRouter();
  const [podcasts, setPodcasts] = useState<Podcast[]>(initialPodcasts);
  const [title, setTitle] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [episodeLabel, setEpisodeLabel] = useState("");
  const [description, setDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const previewId = extractYouTubeId(youtubeUrl);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Please enter a podcast title.");
      return;
    }
    if (!previewId) {
      setError("Please enter a valid YouTube video URL (youtube.com/watch?v=..., youtu.be/..., or Shorts/Live).");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/podcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          youtube_url: youtubeUrl.trim(),
          episode_label: episodeLabel.trim() || undefined,
          description: description.trim() || undefined,
          is_published: isPublished,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not add podcast.");
      } else {
        setPodcasts((prev) => [data.podcast, ...prev]);
        setTitle("");
        setYoutubeUrl("");
        setEpisodeLabel("");
        setDescription("");
        setIsPublished(true);
        router.refresh();
      }
    } catch {
      setError("Network error while saving podcast.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (podcast: Podcast) => {
    setBusyId(podcast.id);
    try {
      const res = await fetch(`/api/podcasts/${podcast.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: !podcast.is_published }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPodcasts((prev) =>
          prev.map((p) => (p.id === podcast.id ? { ...p, is_published: !podcast.is_published } : p))
        );
        router.refresh();
      } else {
        alert(data.error || "Failed to update podcast.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (podcast: Podcast) => {
    if (!confirm(`Delete "${podcast.title}"? This cannot be undone.`)) return;
    setBusyId(podcast.id);
    try {
      const res = await fetch(`/api/podcasts/${podcast.id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.success) {
        setPodcasts((prev) => prev.filter((p) => p.id !== podcast.id));
        router.refresh();
      } else {
        alert(data.error || "Failed to delete podcast.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-sans text-primary flex items-center gap-2.5">
            <Mic className="w-6 h-6 text-accent" />
            <span>Podcasts</span>
          </h1>
          <p className="text-xs text-secondary mt-1">
            Add YouTube podcast episodes so readers can watch them directly on the Podcasts page.
          </p>
        </div>
        <Link
          href="/podcasts"
          target="_blank"
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-primary text-xs font-semibold rounded-xl hover:border-accent hover:text-accent transition-all"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>View Public Podcasts Page</span>
        </Link>
      </div>

      {/* Add Podcast Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 sm:p-8 space-y-5"
      >
        <h2 className="text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-accent" />
          <span>Add YouTube Podcast Episode</span>
        </h2>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Episode Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter podcast episode title..."
                  className="w-full px-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-accent focus:bg-white font-malayalam"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Episode Label
                </label>
                <input
                  type="text"
                  value={episodeLabel}
                  onChange={(e) => setEpisodeLabel(e.target.value)}
                  placeholder="e.g. Episode 01"
                  className="w-full px-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-accent focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                YouTube URL *
              </label>
              <div className="relative">
                <Youtube className="w-4 h-4 text-accent absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="url"
                  required
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-accent focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Description (Optional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary of this podcast episode..."
                className="w-full px-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-accent focus:bg-white font-malayalam"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="rounded border-gray-300 text-accent focus:ring-accent"
                />
                <span>Publish immediately on Podcasts page</span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-xl shadow-sm transition-all disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlusCircle className="w-3.5 h-3.5" />}
                <span>Add Podcast</span>
              </button>
            </div>
          </div>

          {/* Live YouTube Preview */}
          <div className="lg:col-span-5">
            <label className="block text-xs font-semibold text-primary mb-1.5">
              Live YouTube Preview
            </label>
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-gray-100 border border-gray-200 flex items-center justify-center">
              {previewId ? (
                <iframe
                  src={getYouTubeEmbedUrl(previewId)}
                  title="YouTube preview"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="text-center p-4 text-muted text-xs space-y-1.5">
                  <Youtube className="w-8 h-8 mx-auto text-gray-300" />
                  <p>Paste a YouTube URL to preview the video player</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Existing Podcasts List */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6">
        <h2 className="text-sm font-bold text-primary uppercase tracking-wider mb-5">
          Saved Podcasts ({podcasts.length})
        </h2>

        {podcasts.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted">
            No podcasts added yet. Paste a YouTube link above to add your first episode.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {podcasts.map((podcast) => (
              <div
                key={podcast.id}
                className="rounded-2xl border border-gray-100 overflow-hidden bg-gray-50/40 flex flex-col"
              >
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={getYouTubeEmbedUrl(podcast.youtube_id)}
                    title={podcast.title}
                    className="w-full h-full"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-accent">
                        {podcast.episode_label || "Podcast"}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          podcast.is_published
                            ? "bg-green-50 text-green-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {podcast.is_published ? "Published" : "Hidden"}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-primary font-malayalam line-clamp-2">
                      {podcast.title}
                    </h3>
                    {podcast.description && (
                      <p className="text-xs text-secondary mt-1 line-clamp-2 font-malayalam">
                        {podcast.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs text-muted">
                    <span>{formatDate(podcast.published_at)}</span>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={podcast.youtube_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-secondary hover:text-accent hover:bg-white rounded-lg transition-colors"
                        title="Open on YouTube"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => togglePublish(podcast)}
                        disabled={busyId === podcast.id}
                        className="p-1.5 text-secondary hover:text-primary hover:bg-white rounded-lg transition-colors disabled:opacity-50"
                        title={podcast.is_published ? "Hide from public" : "Publish"}
                      >
                        {busyId === podcast.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : podcast.is_published ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(podcast)}
                        disabled={busyId === podcast.id}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Delete podcast"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
