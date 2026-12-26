import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { deleteFeedback, updateFeedbackRead } from "@/lib/db-service";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const { id } = await params;
    const body = await req.json();
    const ok = await updateFeedbackRead(id, Boolean(body.is_read));
    if (!ok) {
      return NextResponse.json({ error: "Failed to update feedback." }, { status: 400 });
    }
    revalidatePath("/dashboard/feedback");
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to update feedback." }, { status: 400 });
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
    const ok = await deleteFeedback(id);
    if (!ok) {
      return NextResponse.json({ error: "Failed to delete feedback." }, { status: 400 });
    }
    revalidatePath("/dashboard/feedback");
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete feedback." }, { status: 400 });
  }
}
