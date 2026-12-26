import { getPosts, getTopics } from "@/lib/db-service";
import { ArchiveTopicsClient } from "./archive-client";

export const revalidate = 0;

export default async function DashboardArchivePage() {
  const [topics, posts] = await Promise.all([
    getTopics({ publishedOnly: false }),
    getPosts({ status: "published" }),
  ]);

  return <ArchiveTopicsClient initialTopics={topics} publishedPosts={posts} />;
}
