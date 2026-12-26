import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Calendar, ArrowRight, Layers } from "lucide-react";
import { getIssues, getPosts, getSectionVisibility } from "@/lib/db-service";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { IssueActions } from "@/components/issue-actions";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Magazine Issues & Editions | Al Irshad",
  description: "Browse all monthly editions, packet editions, and vertical magazine covers of Al Irshad.",
};

export const revalidate = 60;

export default async function IssuesPage() {
  const visibility = await getSectionVisibility();
  if (!visibility.issues) notFound();

  const issues = await getIssues({ publishedOnly: true });
  const latestIssue = issues.find((i) => i.is_latest) || (issues.length > 0 ? issues[0] : null);

  let latestFlipbookPosts: Array<{
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    featured_image: string;
    author_name: string;
    category_name?: string;
    is_cover_story?: boolean;
    read_time: string;
    published_at: string;
  }> = [];

  if (latestIssue) {
    const rawPosts = await getPosts({ issueId: latestIssue.id, status: "published" });
    const cover = rawPosts.find((p) => p.is_cover_story) || (rawPosts.length > 0 ? rawPosts[0] : null);
    const rest = cover ? rawPosts.filter((p) => p.id !== cover.id) : rawPosts;
    const ordered = cover ? [cover, ...rest] : rest;
    latestFlipbookPosts = ordered.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      content: sanitizeArticleHtml(p.content),
      featured_image: p.featured_image,
      author_name: p.author_name,
      category_name: p.category_name,
      is_cover_story: p.id === cover?.id,
      read_time: p.read_time,
      published_at: p.published_at,
    }));
  }

  return (
    <div className="animate-fade-in">
      {/* Editorial Hero Showcase for Latest Issue (thepulse.depox.in/magazines/issue-8 style) */}
      {latestIssue && (
        <section className="bg-[#FAF7F0] border-b border-black/10 py-10 sm:py-14 md:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 lg:gap-16 items-center">
              {/* Magazine Cover Presentation */}
              <div className="md:col-span-5 flex justify-center md:justify-end">
                <Link href={`/issue/${latestIssue.slug}`} className="group block relative">
                  <div className="relative w-56 sm:w-64 md:w-72 aspect-[3/4] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.22)] ring-1 ring-black/10 bg-neutral-900 transition-transform duration-500 group-hover:scale-[1.02]">
                    <img
                      src={latestIssue.cover_image}
                      alt={latestIssue.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/35 via-black/10 to-transparent pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/10 pointer-events-none" />
                  </div>
                </Link>
              </div>

              {/* Editorial Details & Flipbook / PDF Actions */}
              <div className="md:col-span-7 space-y-5 sm:space-y-6 text-left">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                    Current Issue
                  </span>
                  <span className="text-black/25">•</span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B655D]">
                    {latestIssue.edition_label || "PACKET EDITION"}
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#111111] tracking-tight leading-[1.15]">
                  {latestIssue.title}
                </h1>

                {latestIssue.description && (
                  <p className="text-base sm:text-[17px] text-[#4A463F] font-sans font-light leading-relaxed max-w-2xl">
                    {latestIssue.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#6B655D] pt-1 pb-2 border-b border-black/10">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#111111]/70" />
                    <span>
                      {latestIssue.published_date
                        ? new Date(latestIssue.published_date).toLocaleDateString("en-US", {
                            month: "long",
                            year: "numeric",
                          })
                        : "Recently Published"}
                    </span>
                  </span>
                  {latestIssue.articles_count !== undefined && (
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#111111]/70" />
                      <span>{latestIssue.articles_count} ലേഖനങ്ങൾ</span>
                    </span>
                  )}
                  <Link
                    href={`/issue/${latestIssue.slug}`}
                    className="inline-flex items-center gap-1 font-medium text-[#111111] hover:text-accent transition-colors sm:ml-auto"
                  >
                    <span>Browse Issue Articles</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="pt-1">
                  <IssueActions
                    title={latestIssue.title}
                    slug={latestIssue.slug}
                    flipbookUrl={latestIssue.flipbook_url}
                    pdfUrl={latestIssue.pdf_url}
                    fallbackHref={`/issue/${latestIssue.slug}`}
                    issue={{
                      id: latestIssue.id,
                      title: latestIssue.title,
                      slug: latestIssue.slug,
                      cover_image: latestIssue.cover_image,
                      edition_label: latestIssue.edition_label,
                      description: latestIssue.description,
                      published_date: latestIssue.published_date,
                    }}
                    posts={latestFlipbookPosts}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Grid of All Issues */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 mb-8 sm:mb-10 border-b border-black/10">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent mb-1.5">
              AL IRSHAD EDITIONS
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#111111] tracking-tight">
              Latest / പുതിയ പതിപ്പുകൾ
            </h2>
          </div>
          {issues.length > 0 && (
            <span className="text-xs uppercase tracking-[0.15em] text-[#6B655D] font-medium">
              Total {issues.length} Editions
            </span>
          )}
        </div>

        {issues.length === 0 ? (
          <div className="bg-[#FAF7F0] p-10 sm:p-14 text-center border border-black/10 max-w-2xl mx-auto my-8">
            <div className="w-14 h-14 bg-black/5 text-[#111111] mx-auto flex items-center justify-center mb-4">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#111111] mb-1">
              പുതിയ പതിപ്പുകൾ ഉടൻ ലഭ്യമാകും
            </h3>
            <p className="text-xs text-[#6B655D] mb-6 max-w-md mx-auto leading-relaxed">
              അൽ ഇർശാദ് പുതിയ മാസപ്പതിപ്പുകളും പ്രത്യേക പതിപ്പുകളും ഉടൻ ഇവിടെ പ്രസിദ്ധീകരിക്കുന്നതാണ്.
            </p>
            <Link
              href="/search"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] hover:bg-[#2a2a2a] text-white text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors"
            >
              <span>View Articles</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
            {issues.map((issue) => (
              <div key={issue.id} className="flex flex-col group">
                {/* Vertical Magazine Cover Link */}
                <Link
                  href={`/issue/${issue.slug}`}
                  className="block relative aspect-[3/4] overflow-hidden bg-neutral-900 shadow-md group-hover:shadow-2xl transition-all duration-300 group-hover:-translate-y-1 ring-1 ring-black/10"
                >
                  <img
                    src={issue.cover_image}
                    alt={issue.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-tr from-black/40 via-transparent to-white/10 pointer-events-none" />

                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] bg-black/80 backdrop-blur-md text-white">
                      {issue.edition_label || "PACKET EDITION"}
                    </span>
                  </div>
                </Link>

                {/* Editorial metadata box below cover */}
                <div className="pt-3.5 pb-1 flex items-center justify-between gap-3 border-b border-black/10">
                  <div className="min-w-0">
                    <Link
                      href={`/issue/${issue.slug}`}
                      className="font-serif font-bold text-base text-[#111111] hover:text-accent transition-colors block truncate"
                    >
                      {issue.title}
                    </Link>
                    <span className="text-[11px] uppercase tracking-[0.12em] text-[#6B655D] block mt-0.5">
                      {issue.published_date
                        ? new Date(issue.published_date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "Publication date"}
                    </span>
                  </div>

                  <Link
                    href={`/issue/${issue.slug}`}
                    className="p-2 text-[#111111] border border-black/15 group-hover:bg-[#111111] group-hover:text-white group-hover:border-[#111111] transition-colors shrink-0"
                    aria-label={`View ${issue.title}`}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
