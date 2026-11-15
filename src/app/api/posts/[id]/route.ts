import { NextRequest, NextResponse } from "next/server";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getPostById, savePost, deletePost } from "@/lib/db-service";
import { sendNewArticleBroadcast } from "@/lib/email";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const post = await getPostById(id);
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    return NextResponse.json({ post });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;
    const { id } = await params;
    const body = await req.json();
    const updated = await savePost({ ...body, ...(typeof body.content === "string" ? { content: sanitizeArticleHtml(body.content) } : {}), id });
    revalidatePath("/", "layout");

    // Broadcast notification to subscribers if published and not previously sent
    if (updated && updated.status === "published") {
      try {
        await sendNewArticleBroadcast(updated);
      } catch (err) {
        console.error("[Email Broadcast Error on PUT]:", err);
      }
    }

    return NextResponse.json({ success: true, post: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;
    const { id } = await params;
    const deleted = await deletePost(id);
    revalidatePath("/", "layout");
    return NextResponse.json({ success: deleted });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
