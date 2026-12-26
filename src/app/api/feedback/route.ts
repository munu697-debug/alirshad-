import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { getAdminEmail, getSenderEmail } from "@/lib/email";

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
