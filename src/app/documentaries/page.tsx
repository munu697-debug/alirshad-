import type { Metadata } from "next";
import { Film, Calendar, ExternalLink } from "lucide-react";
import { getDocumentaries } from "@/lib/db-service";
import { getYouTubeEmbedUrl } from "@/lib/youtube";
import { formatDate } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Documentaries | Al Irshad",
  description: "Watch Al Irshad documentaries, visual stories, and cultural features.",
};

export default async function DocumentariesPage() {
  const documentaries = await getDocumentaries({ publishedOnly: true });
  const [featuredDoc, ...otherDocs] = documentaries;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14 animate-fade-in">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-light text-[#65340B] text-[11px] font-bold uppercase tracking-widest mb-3">
          <Film className="w-3.5 h-3.5 text-accent" />
          <span>Al Irshad Documentaries</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-primary mb-3">
          Documentaries &amp; Visual Stories
        </h1>
        <p className="text-xs sm:text-sm text-secondary leading-relaxed">
          Watch our documentary films, historical features, and field stories directly here.
        </p>
      </div>

      {documentaries.length === 0 ? (
        <div className="bg-[#FFFBF6] border border-[#E7C3AB]/60 rounded-3xl p-12 text-center max-w-xl mx-auto shadow-card">
          <Film className="w-10 h-10 text-accent mx-auto mb-3 opacity-80" />
          <h2 className="text-lg font-bold text-primary mb-1">No Documentaries Yet</h2>
          <p className="text-xs sm:text-sm text-secondary">
            New documentary films will appear here soon. Stay tuned!
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Featured Latest Documentary */}
          {featuredDoc && (
            <section className="bg-[#FFFBF6] rounded-3xl border border-[#E7C3AB]/60 shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 aspect-video w-full bg-black">
                <iframe
                  src={getYouTubeEmbedUrl(featuredDoc.youtube_id)}
                  title={featuredDoc.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-full bg-accent text-white text-[10px] font-bold uppercase tracking-wider">
                      {featuredDoc.label || "Featured Documentary"}
                    </span>
                    <span className="text-xs text-muted flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-accent" />
                      {formatDate(featuredDoc.published_at)}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold font-malayalam text-primary leading-snug mb-3">
                    {featuredDoc.title}
                  </h2>
                  {featuredDoc.description && (
                    <p className="text-xs sm:text-sm text-secondary font-malayalam leading-relaxed">
                      {featuredDoc.description}
                    </p>
                  )}
                </div>

                <div className="pt-6 mt-6 border-t border-[#E7C3AB]/40 flex items-center justify-between">
                  <a
                    href={featuredDoc.youtube_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:text-accent-hover transition-colors"
                  >
                    <span>Watch on YouTube</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </section>
          )}

          {/* More Documentaries Grid */}
          {otherDocs.length > 0 && (
            <section>
              <div className="flex items-center justify-between pb-4 mb-8 border-b border-[#E7C3AB]/60">
                <h2 className="text-xl sm:text-2xl font-bold font-sans text-primary">
                  More Documentaries
                </h2>
                <span className="text-xs font-semibold text-muted">
                  {otherDocs.length} {otherDocs.length === 1 ? "film" : "films"}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {otherDocs.map((doc) => (
                  <article
                    key={doc.id}
                    className="bg-[#FFFBF6] rounded-2xl border border-[#E7C3AB]/50 shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden flex flex-col"
                  >
                    <div className="aspect-video w-full bg-black">
                      <iframe
                        src={getYouTubeEmbedUrl(doc.youtube_id)}
                        title={doc.title}
                        className="w-full h-full"
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-accent-light text-[#65340B] text-[10px] font-bold uppercase tracking-wider">
                            {doc.label || "Documentary"}
                          </span>
                          <span className="text-[11px] text-muted flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-accent" />
                            {formatDate(doc.published_at)}
                          </span>
                        </div>
                        <h3 className="text-base font-bold font-malayalam text-primary line-clamp-2 leading-snug mb-2">
                          {doc.title}
                        </h3>
                        {doc.description && (
                          <p className="text-xs text-secondary font-malayalam line-clamp-2 leading-relaxed">
                            {doc.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 mt-4 border-t border-[#E7C3AB]/40 flex justify-end">
                        <a
                          href={doc.youtube_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover transition-colors"
                        >
                          <span>YouTube</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
