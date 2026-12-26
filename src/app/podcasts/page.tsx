import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Mic, Calendar, ExternalLink } from "lucide-react";
import { getPodcasts, getSectionVisibility } from "@/lib/db-service";
import { getYouTubeEmbedUrl } from "@/lib/youtube";
import { formatDate } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Podcasts | Al Irshad",
  description: "Watch and listen to Al Irshad podcast episodes, conversations, and literary dialogues.",
};

export default async function PodcastsPage() {
  const visibility = await getSectionVisibility();
  if (!visibility.podcasts) notFound();

  const podcasts = await getPodcasts({ publishedOnly: true });
  const [featuredPodcast, ...otherPodcasts] = podcasts;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14 animate-fade-in">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-light text-[#65340B] text-[11px] font-bold uppercase tracking-widest mb-3">
          <Mic className="w-3.5 h-3.5 text-accent" />
          <span>Al Irshad Podcasts</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-primary mb-3">
          Conversations &amp; Dialogues
        </h1>
        <p className="text-xs sm:text-sm text-secondary leading-relaxed">
          Watch our latest video podcasts, cultural discussions, and reflections directly here.
        </p>
      </div>

      {podcasts.length === 0 ? (
        <div className="bg-[#FFFBF6] border border-[#E7C3AB]/60 rounded-3xl p-12 text-center max-w-xl mx-auto shadow-card">
          <Mic className="w-10 h-10 text-accent mx-auto mb-3 opacity-80" />
          <h2 className="text-lg font-bold text-primary mb-1">No Podcast Episodes Yet</h2>
          <p className="text-xs sm:text-sm text-secondary">
            New video episodes will appear here soon. Stay tuned!
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Featured Latest Episode */}
          {featuredPodcast && (
            <section className="bg-[#FFFBF6] rounded-3xl border border-[#E7C3AB]/60 shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 aspect-video w-full bg-black">
                <iframe
                  src={getYouTubeEmbedUrl(featuredPodcast.youtube_id)}
                  title={featuredPodcast.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-full bg-accent text-white text-[10px] font-bold uppercase tracking-wider">
                      {featuredPodcast.episode_label || "Latest Episode"}
                    </span>
                    <span className="text-xs text-muted flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-accent" />
                      {formatDate(featuredPodcast.published_at)}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold font-malayalam text-primary leading-snug mb-3">
                    {featuredPodcast.title}
                  </h2>
                  {featuredPodcast.description && (
                    <p className="text-xs sm:text-sm text-secondary font-malayalam leading-relaxed">
                      {featuredPodcast.description}
                    </p>
                  )}
                </div>

                <div className="pt-6 mt-6 border-t border-[#E7C3AB]/40 flex items-center justify-between">
                  <a
                    href={featuredPodcast.youtube_url}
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

          {/* More Episodes Grid */}
          {otherPodcasts.length > 0 && (
            <section>
              <div className="flex items-center justify-between pb-4 mb-8 border-b border-[#E7C3AB]/60">
                <h2 className="text-xl sm:text-2xl font-bold font-sans text-primary">
                  More Episodes
                </h2>
                <span className="text-xs font-semibold text-muted">
                  {otherPodcasts.length} {otherPodcasts.length === 1 ? "episode" : "episodes"}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {otherPodcasts.map((podcast) => (
                  <article
                    key={podcast.id}
                    className="bg-[#FFFBF6] rounded-2xl border border-[#E7C3AB]/50 shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden flex flex-col"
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
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-accent-light text-[#65340B] text-[10px] font-bold uppercase tracking-wider">
                            {podcast.episode_label || "Podcast"}
                          </span>
                          <span className="text-[11px] text-muted flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-accent" />
                            {formatDate(podcast.published_at)}
                          </span>
                        </div>
                        <h3 className="text-base font-bold font-malayalam text-primary line-clamp-2 leading-snug mb-2">
                          {podcast.title}
                        </h3>
                        {podcast.description && (
                          <p className="text-xs text-secondary font-malayalam line-clamp-2 leading-relaxed">
                            {podcast.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 mt-4 border-t border-[#E7C3AB]/40 flex justify-end">
                        <a
                          href={podcast.youtube_url}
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
