import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, ListMusic, Calendar, User } from "lucide-react";
import { getTopicBySlug } from "@/lib/db-service";
import { formatDate } from "@/lib/utils";

export const revalidate = 60;

interface TopicDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: TopicDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const topic = await getTopicBySlug(slug);
  if (!topic) return { title: "Topic Not Found | Al Irshad" };

  return {
    title: `${topic.title} | Archive | Al Irshad`,
    description: topic.description || `Curated archive collection: ${topic.title}`,
  };
}

export default async function TopicDetailPage({ params }: TopicDetailProps) {
  const { slug } = await params;
  const topic = await getTopicBySlug(slug);

  if (!topic) {
    notFound();
  }

  const posts = topic.posts || [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 md:py-14 animate-fade-in">
      <div className="mb-8">
        <Link
          href="/topics"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-accent transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Archive</span>
        </Link>

        <div className="bg-[#FFFBF6] rounded-3xl border border-[#E7C3AB]/60 p-6 sm:p-8 shadow-card">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-light text-[#65340B] text-[10px] font-bold uppercase tracking-widest mb-3">
            <ListMusic className="w-3.5 h-3.5 text-accent" />
            <span>
              Archive • {posts.length} {posts.length === 1 ? "Article" : "Articles"}
            </span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-malayalam text-primary leading-snug mb-2">
            {topic.title}
          </h1>
          {topic.description && (
            <p className="text-xs sm:text-sm text-secondary font-malayalam leading-relaxed">
              {topic.description}
            </p>
          )}
        </div>
      </div>

      {posts.length === 0 ? (
        <div className="bg-[#FFFBF6] rounded-3xl border border-[#E7C3AB]/50 p-10 text-center text-xs text-muted">
          No articles have been added to this topic yet.
        </div>
      ) : (
        <div className="bg-[#FFFBF6] rounded-3xl border border-[#E7C3AB]/60 shadow-card divide-y divide-[#E7C3AB]/40 overflow-hidden">
          {posts.map((post, idx) => (
            <Link
              key={post.id}
              href={`/post/${post.slug}`}
              className="p-5 sm:p-6 flex items-center justify-between gap-4 hover:bg-[#FAF2E7]/70 transition-colors group"
            >
              <div className="flex items-start gap-4 min-w-0">
                <span className="w-8 h-8 rounded-full bg-accent-light text-accent text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  {post.category_name && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-accent block mb-1">
                      {post.category_name}
                    </span>
                  )}
                  <h2 className="text-base sm:text-lg font-bold font-malayalam text-primary group-hover:text-accent transition-colors leading-snug">
                    {post.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted mt-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      {post.author_image ? (
                        <img
                          src={post.author_image}
                          alt={post.author_name}
                          className="w-4 h-4 rounded-full object-cover flex-shrink-0 border border-[#E7C3AB]/60"
                        />
                      ) : (
                        <User className="w-3 h-3 text-accent" />
                      )}
                      {post.author_name}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-accent" />
                      {formatDate(post.published_at)}
                    </span>
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-accent/60 group-hover:text-accent group-hover:translate-x-1 transition-all shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
