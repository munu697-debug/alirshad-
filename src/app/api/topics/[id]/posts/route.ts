import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { addPostToTopic, removePostFromTopic, reorderTopicPosts } from "@/lib/db-service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const { id: topicId } = await params;
    const body = await req.json();

    if (Array.isArray(body.postIds)) {
      await reorderTopicPosts(topicId, body.postIds.map(String));
    } else if (body.postId) {
      await addPostToTopic(topicId, String(body.postId));
    } else {
      return NextResponse.json({ error: "postId or postIds is required." }, { status: 400 });
    }

    revalidatePath("/topics");
    revalidatePath("/dashboard/archive");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to update topic playlist" }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const { id: topicId } = await params;
    const { searchParams } = new URL(req.url);
    const postId = searchParams.get("postId");

    if (!postId) {
      return NextResponse.json({ error: "postId query parameter is required." }, { status: 400 });
    }

    await removePostFromTopic(topicId, postId);

    revalidatePath("/topics");
    revalidatePath("/dashboard/archive");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to remove article from topic" }, { status: 400 });
  }
}
