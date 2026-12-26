import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getSectionVisibility, saveSectionVisibility } from "@/lib/db-service";

export async function GET() {
  const visibility = await getSectionVisibility();
  return NextResponse.json({ visibility });
}

export async function PUT(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const visibility = await saveSectionVisibility(body);

    revalidatePath("/");
    revalidatePath("/issues");
    revalidatePath("/podcasts");
    revalidatePath("/documentaries");
    revalidatePath("/topics");
    revalidatePath("/about");
    revalidatePath("/dashboard");

    return NextResponse.json({ success: true, visibility });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to update section visibility" },
      { status: 400 }
    );
  }
}
