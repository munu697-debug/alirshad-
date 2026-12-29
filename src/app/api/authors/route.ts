import { NextRequest, NextResponse } from "next/server";
import { getAuthors, saveAuthor } from "@/lib/db-service";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    const authors = await getAuthors();
    return NextResponse.json({ authors });
  } catch {
    return NextResponse.json({ error: "Failed to load authors" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Author name is required" }, { status: 400 });
    }
    const author = await saveAuthor({
      name,
      photo_url: body.photo_url ? String(body.photo_url).trim() : undefined,
      bio: body.bio ? String(body.bio).trim() : undefined,
    });
    if (!author) {
      return NextResponse.json({ error: "Could not save author" }, { status: 400 });
    }
    return NextResponse.json({ success: true, author }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to save author" }, { status: 400 });
  }
}
