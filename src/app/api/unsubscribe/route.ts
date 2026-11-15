import { NextRequest, NextResponse } from "next/server";
import { unsubscribeSubscriber } from "@/lib/email";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";

  if (!email || !token) {
    return NextResponse.redirect(
      new URL("/unsubscribe?status=error&message=Missing+parameters", req.url)
    );
  }

  const result = await unsubscribeSubscriber(email, token);

  if (result.success) {
    return NextResponse.redirect(
      new URL(`/unsubscribe?status=success&email=${encodeURIComponent(email)}`, req.url)
    );
  } else {
    return NextResponse.redirect(
      new URL(`/unsubscribe?status=error&message=${encodeURIComponent(result.message)}`, req.url)
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { email, token } = await req.json();
    if (!email || !token) {
      return NextResponse.json({ success: false, message: "Email and token are required." }, { status: 400 });
    }

    const result = await unsubscribeSubscriber(email, token);
    return NextResponse.json(result, { status: result.success ? 200 : 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
