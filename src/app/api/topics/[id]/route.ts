import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { deleteTopic, saveTopic } from "@/lib/db-service";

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
    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }
    if (typeof body.is_published === "boolean") {
      updates.is_published = body.is_published;
    }
    if (typeof body.display_order === "number") {
      updates.display_order = body.display_order;
    }

    const topic = await saveTopic(updates);
    revalidatePath("/topics");
    revalidatePath("/dashboard/archive");

    return NextResponse.json({ success: true, topic });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to update topic" }, { status: 400 });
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
    const ok = await deleteTopic(id);
    if (!ok) {
      return NextResponse.json({ error: "Failed to delete topic." }, { status: 400 });
    }
    revalidatePath("/topics");
    revalidatePath("/dashboard/archive");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to delete topic" }, { status: 400 });
  }
}
