import { NextRequest, NextResponse } from "next/server";
import { deleteAuthor, saveAuthor } from "@/lib/db-service";
import { requireAdmin } from "@/lib/auth";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Author name is required" }, { status: 400 });
    }
    const author = await saveAuthor({
      id,
      name,
      photo_url: body.photo_url ? String(body.photo_url).trim() : undefined,
      bio: body.bio ? String(body.bio).trim() : undefined,
    });
    if (!author) {
      return NextResponse.json({ error: "Could not update author" }, { status: 400 });
    }
    return NextResponse.json({ success: true, author });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to update author" }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const ok = await deleteAuthor(id);
  if (!ok) {
    return NextResponse.json({ error: "Could not delete author" }, { status: 400 });
  }
  return NextResponse.json({ success: true });
}
