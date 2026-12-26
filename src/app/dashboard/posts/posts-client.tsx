"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Edit2, ExternalLink, Search } from "lucide-react";
import type { Post } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { DeletePostButton } from "./delete-post-button";
import { ArchivePostButton } from "./archive-post-button";

type StatusFilter = "all" | "published" | "draft" | "archived";

export function PostsTableClient({ posts }: { posts: Post[] }) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    return {
      all: posts.length,
      published: posts.filter((p) => p.status === "published").length,
      draft: posts.filter((p) => p.status === "draft").length,
      archived: posts.filter((p) => p.status === "archived").length,
    };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (statusFilter !== "all" && post.status !== statusFilter) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.author_name.toLowerCase().includes(q) ||
        (post.category_name || "").toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q)
      );
    });
  }, [posts, statusFilter, query]);

  const tabs: { key: StatusFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "published", label: "Published" },
    { key: "draft", label: "Draft" },
    { key: "archived", label: "Archived" },
  ];

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 space-y-5">
      {/* Filter Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-1.5 flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                statusFilter === tab.key
                  ? "bg-accent text-white shadow-xs"
                  : "bg-gray-50 text-secondary hover:bg-gray-100"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                  statusFilter === tab.key
                    ? "bg-white/20 text-white"
                    : "bg-gray-200/70 text-muted"
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, author..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-muted border-b border-gray-100 uppercase tracking-wider">
              <th className="pb-3 font-semibold">Title</th>
              <th className="pb-3 font-semibold">Author</th>
              <th className="pb-3 font-semibold">Category</th>
              <th className="pb-3 font-semibold">Status</th>
              <th className="pb-3 font-semibold">Views</th>
              <th className="pb-3 font-semibold">Likes</th>
              <th className="pb-3 font-semibold">Published</th>
              <th className="pb-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filteredPosts.length === 0 && (
              <tr>
                <td colSpan={8} className="py-10 text-center text-muted">
                  {posts.length === 0
                    ? "No articles found. If you just published one, check that SUPABASE_SERVICE_ROLE_KEY is set on the server."
                    : "No articles match the selected filter."}
                </td>
              </tr>
            )}
            {filteredPosts.map((post) => (
              <tr key={post.id} className="hover:bg-gray-50/60 transition-colors">
                <td className="py-4 pr-4">
                  <span className="font-bold text-primary font-malayalam line-clamp-1">
                    {post.title}
                  </span>
                  <span className="text-[11px] text-muted block truncate max-w-xs">
                    /post/{post.slug}
                  </span>
                </td>
                <td className="py-4 pr-4 text-secondary whitespace-nowrap">
                  {post.author_name}
                </td>
                <td className="py-4 pr-4 whitespace-nowrap">
                  <span className="px-2 py-0.5 rounded-full bg-accent-light text-accent font-semibold text-[10px]">
                    {post.category_name}
                  </span>
                </td>
                <td className="py-4 pr-4 whitespace-nowrap">
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold text-[10px] capitalize ${
                      post.status === "published"
                        ? "bg-green-50 text-green-700"
                        : post.status === "archived"
                        ? "bg-stone-100 text-stone-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {post.status}
                  </span>
                </td>
                <td className="py-4 pr-4 text-secondary whitespace-nowrap">
                  {post.views_count}
                </td>
                <td className="py-4 pr-4 text-secondary whitespace-nowrap">
                  {post.likes_count}
                </td>
                <td className="py-4 pr-4 text-muted whitespace-nowrap">
                  {formatDate(post.published_at)}
                </td>
                <td className="py-4 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    <Link
                      href={`/dashboard/posts/${post.id}/edit`}
                      className="p-1.5 text-secondary hover:text-accent hover:bg-gray-100 rounded-lg transition-colors"
                      title="Edit article"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href={`/post/${post.slug}`}
                      target="_blank"
                      className="p-1.5 text-secondary hover:text-primary hover:bg-gray-100 rounded-lg transition-colors"
                      title="View live"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    <ArchivePostButton id={post.id} title={post.title} status={post.status} />
                    <DeletePostButton id={post.id} title={post.title} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
