import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Resend } from "resend";
import { getAdminEmail, getSenderEmail } from "@/lib/email";
import { requireAdmin } from "@/lib/auth";
import { getFeedbacks, saveFeedback } from "@/lib/db-service";

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const feedbacks = await getFeedbacks();
  return NextResponse.json({ feedbacks });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = String(body.message || "").trim();
    const contact = String(body.contact || "").trim();

    if (message.length < 3) {
      return NextResponse.json(
        { success: false, error: "Please enter your feedback message." },
        { status: 400 }
      );
    }

    await saveFeedback(contact, message);
    revalidatePath("/dashboard/feedback");

    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey) {
      try {
        const resend = new Resend(apiKey);
        const safeContact = contact || "Anonymous Reader";
        await resend.emails.send({
          from: getSenderEmail(),
          to: getAdminEmail(),
          subject: `New Reader Feedback — Al Irshad`,
          text: `From: ${safeContact}\n\nFeedback:\n${message}`,
        });
      } catch (err) {
        console.warn("[Feedback] Email delivery failed:", err);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Thank you for your feedback!",
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not submit feedback. Please try again." },
      { status: 500 }
    );
  }
}
