import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getNavOrder, getSectionVisibility, saveNavOrder, saveSectionVisibility } from "@/lib/db-service";

export async function GET() {
  const [visibility, navOrder] = await Promise.all([
    getSectionVisibility(),
    getNavOrder(),
  ]);
  return NextResponse.json({ visibility, navOrder });
}

export async function PUT(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();

    const visibility = await saveSectionVisibility(body);
    const navOrder = Array.isArray(body.navOrder)
      ? await saveNavOrder(body.navOrder)
      : await getNavOrder();

    revalidatePath("/");
    revalidatePath("/issues");
    revalidatePath("/podcasts");
    revalidatePath("/documentaries");
    revalidatePath("/topics");
    revalidatePath("/about");
    revalidatePath("/dashboard");

    return NextResponse.json({ success: true, visibility, navOrder });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to update section settings" },
      { status: 400 }
    );
  }
}
