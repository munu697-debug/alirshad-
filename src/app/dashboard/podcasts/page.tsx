import { getPodcasts } from "@/lib/db-service";
import { PodcastsClient } from "./podcasts-client";

export const revalidate = 0;

export default async function DashboardPodcastsPage() {
  const podcasts = await getPodcasts({ publishedOnly: false });
  return <PodcastsClient initialPodcasts={podcasts} />;
}
