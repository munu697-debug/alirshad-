import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { deletePodcast, savePodcast } from "@/lib/db-service";
import { extractYouTubeId } from "@/lib/youtube";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const { id } = await params;
    const body = await req.json();
    const updates: Record<string, any> = { id };

    if (typeof body.title === "string") {
      const title = body.title.trim();
      if (!title) return NextResponse.json({ error: "Title cannot be empty." }, { status: 400 });
      updates.title = title;
    }

    if (typeof body.youtube_url === "string") {
      const youtubeUrl = body.youtube_url.trim();
      const youtubeId = extractYouTubeId(youtubeUrl);
      if (!youtubeId) {
        return NextResponse.json({ error: "Please enter a valid YouTube video URL." }, { status: 400 });
      }
      updates.youtube_url = youtubeUrl;
      updates.youtube_id = youtubeId;
    }

    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }
    if (typeof body.episode_label === "string") {
      updates.episode_label = body.episode_label.trim();
    }
    if (typeof body.is_published === "boolean") {
      updates.is_published = body.is_published;
    }

    const podcast = await savePodcast(updates);
    revalidatePath("/podcasts");
    revalidatePath("/dashboard/podcasts");

    return NextResponse.json({ success: true, podcast });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to update podcast" }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const { id } = await params;
  const ok = await deletePodcast(id);
  if (!ok) {
    return NextResponse.json({ error: "Could not delete podcast" }, { status: 400 });
  }

  revalidatePath("/podcasts");
  revalidatePath("/dashboard/podcasts");

  return NextResponse.json({ success: true });
}
