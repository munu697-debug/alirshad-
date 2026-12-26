import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { deleteDocumentary, saveDocumentary } from "@/lib/db-service";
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
    if (typeof body.label === "string") {
      updates.label = body.label.trim();
    }
    if (typeof body.is_published === "boolean") {
      updates.is_published = body.is_published;
    }

    const documentary = await saveDocumentary(updates);
    revalidatePath("/documentaries");
    revalidatePath("/dashboard/documentaries");

    return NextResponse.json({ success: true, documentary });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to update documentary" }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const { id } = await params;
    const ok = await deleteDocumentary(id);
    if (!ok) {
      return NextResponse.json({ error: "Failed to delete documentary." }, { status: 400 });
    }
    revalidatePath("/documentaries");
    revalidatePath("/dashboard/documentaries");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to delete documentary" }, { status: 400 });
  }
}
