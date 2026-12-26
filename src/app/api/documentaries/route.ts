import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getDocumentaries, saveDocumentary } from "@/lib/db-service";
import { extractYouTubeId } from "@/lib/youtube";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const publishedOnly = searchParams.get("publishedOnly") === "true";
    const documentaries = await getDocumentaries({ publishedOnly });
    return NextResponse.json({ documentaries });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to load documentaries" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const youtubeUrl = String(body.youtube_url || "").trim();

    if (!title) {
      return NextResponse.json({ error: "Documentary title is required." }, { status: 400 });
    }
    if (!youtubeUrl) {
      return NextResponse.json({ error: "YouTube URL is required." }, { status: 400 });
    }

    const youtubeId = extractYouTubeId(youtubeUrl);
    if (!youtubeId) {
      return NextResponse.json(
        { error: "Please enter a valid YouTube video URL (youtube.com/watch?v=..., youtu.be/..., or Shorts/Live)." },
        { status: 400 }
      );
    }

    const documentary = await saveDocumentary({
      title,
      youtube_url: youtubeUrl,
      youtube_id: youtubeId,
      description: body.description ? String(body.description).trim() : undefined,
      label: body.label ? String(body.label).trim() : undefined,
      is_published: body.is_published !== false,
      published_at: body.published_at || new Date().toISOString(),
    });

    revalidatePath("/documentaries");
    revalidatePath("/dashboard/documentaries");

    return NextResponse.json({ success: true, documentary }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to save documentary" }, { status: 400 });
  }
}
