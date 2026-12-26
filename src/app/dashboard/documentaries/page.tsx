import { getDocumentaries } from "@/lib/db-service";
import { DocumentariesClient } from "./documentaries-client";

export const revalidate = 0;

export default async function DashboardDocumentariesPage() {
  const documentaries = await getDocumentaries({ publishedOnly: false });
  return <DocumentariesClient initialDocumentaries={documentaries} />;
}
