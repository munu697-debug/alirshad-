import { getFeedbacks } from "@/lib/db-service";
import { FeedbackClient } from "./feedback-client";

export const revalidate = 0;

export default async function DashboardFeedbackPage() {
  const feedbacks = await getFeedbacks();
  return <FeedbackClient initialFeedbacks={feedbacks} />;
}
