import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ListMusic, ArrowRight, BookOpen } from "lucide-react";
import { getTopics, getSectionVisibility } from "@/lib/db-service";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Topics & Curated Playlists | Al Irshad",
  description: "Browse curated topic playlists and article series on Al Irshad.",
};

export default async function TopicsPage() {
  const visibility = await getSectionVisibility();
  if (!visibility.topics) notFound();

  const topics = await getTopics({ publishedOnly: true });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14 animate-fade-in">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-light text-[#65340B] text-[11px] font-bold uppercase tracking-widest mb-3">
          <ListMusic className="w-3.5 h-3.5 text-accent" />
          <span>Curated Collections</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-primary mb-3">
          Topics &amp; Reading Playlists
        </h1>
        <p className="text-xs sm:text-sm text-secondary leading-relaxed">
          Explore curated article series and thematic collections organized by subject.
        </p>
      </div>

      {topics.length === 0 ? (
        <div className="bg-[#FFFBF6] border border-[#E7C3AB]/60 rounded-3xl p-12 text-center max-w-xl mx-auto shadow-card">
          <ListMusic className="w-10 h-10 text-accent mx-auto mb-3 opacity-80" />
          <h2 className="text-lg font-bold text-primary mb-1">No Topic Playlists Yet</h2>
          <p className="text-xs sm:text-sm text-secondary">
            Curated reading playlists will appear here soon.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {topics.map((topic) => {
            const posts = topic.posts || [];
            const previewPosts = posts.slice(0, 3);

            return (
              <article
                key={topic.id}
                className="bg-[#FFFBF6] rounded-3xl border border-[#E7C3AB]/60 shadow-card hover:shadow-card-hover transition-all duration-300 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-full bg-accent-light text-[#65340B] text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                      <BookOpen className="w-3 h-3 text-accent" />
                      {posts.length} {posts.length === 1 ? "Article" : "Articles"}
                    </span>
                  </div>

                  <Link href={`/topics/${topic.slug}`} className="group block">
                    <h2 className="text-xl font-bold font-malayalam text-primary group-hover:text-accent transition-colors leading-snug mb-2">
                      {topic.title}
                    </h2>
                  </Link>

                  {topic.description && (
                    <p className="text-xs sm:text-sm text-secondary font-malayalam leading-relaxed mb-5 line-clamp-2">
                      {topic.description}
                    </p>
                  )}

                  {previewPosts.length > 0 && (
                    <div className="space-y-2 pt-4 border-t border-[#E7C3AB]/40">
                      {previewPosts.map((post, idx) => (
                        <Link
                          key={post.id}
                          href={`/post/${post.slug}`}
                          className="flex items-start gap-2.5 text-xs text-secondary hover:text-accent transition-colors group"
                        >
                          <span className="text-[10px] font-bold text-accent/80 mt-0.5 shrink-0">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-malayalam font-medium line-clamp-1 group-hover:underline">
                            {post.title}
                          </span>
                        </Link>
                      ))}
                      {posts.length > 3 && (
                        <span className="block text-[11px] text-muted pl-6 pt-0.5">
                          +{posts.length - 3} more articles
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-5 mt-5 border-t border-[#E7C3AB]/40">
                  <Link
                    href={`/topics/${topic.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:text-accent-hover transition-colors"
                  >
                    <span>Open Playlist</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
