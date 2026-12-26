import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getTopics, saveTopic } from "@/lib/db-service";

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || `topic-${Date.now()}`;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const publishedOnly = searchParams.get("publishedOnly") === "true";
    const topics = await getTopics({ publishedOnly });
    return NextResponse.json({ topics });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to load topics" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "Topic title is required." }, { status: 400 });
    }

    const rawSlug = body.slug ? String(body.slug).trim() : title;
    const slug = slugify(rawSlug);

    const topic = await saveTopic({
      title,
      slug,
      description: body.description ? String(body.description).trim() : undefined,
      is_published: body.is_published !== false,
      display_order: typeof body.display_order === "number" ? body.display_order : 0,
    });

    revalidatePath("/topics");
    revalidatePath("/dashboard/archive");

    return NextResponse.json({ success: true, topic }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to create topic" }, { status: 400 });
  }
}
