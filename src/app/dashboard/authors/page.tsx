import { getAuthors } from "@/lib/db-service";
import { AuthorsClient } from "./authors-client";

export const revalidate = 0;

export default async function DashboardAuthorsPage() {
  const authors = await getAuthors();
  return <AuthorsClient authors={authors} />;
}
