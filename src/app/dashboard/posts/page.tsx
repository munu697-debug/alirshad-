import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { getPosts } from "@/lib/db-service";
import { PostsTableClient } from "./posts-client";

export const revalidate = 0;

export default async function DashboardPostsPage() {
  const posts = await getPosts({ status: "all" });

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-sans text-primary">All Articles</h1>
          <p className="text-xs text-secondary mt-1">
            Manage your publication catalog, status, and authors.
          </p>
        </div>
        <Link
          href="/dashboard/posts/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent text-white text-xs sm:text-sm font-semibold rounded-xl hover:bg-accent-hover shadow-sm transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Article</span>
        </Link>
      </div>

      {/* Articles Table Card */}
      <PostsTableClient posts={posts} />
    </div>
  );
}
