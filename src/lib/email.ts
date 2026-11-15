import { Resend } from "resend";
import { Post } from "@/lib/types";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  renderAdminCommentNotificationEmail,
  renderNewArticleBroadcastEmail,
  renderWelcomeSubscriberEmail,
} from "./email-templates";

// Lazy-initialize Resend client to avoid build-time errors if API key is not present during build
let resendClient: Resend | null = null;
function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[Resend] RESEND_API_KEY is not defined in environment variables.");
    return null;
  }
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

export function getSenderEmail(): string {
  return process.env.EMAIL_FROM || "Al Irshad <notifications@mail.alirshad.in>";
}

export function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL || "alirshadwebmonthly@gmail.com";
}

export function getSiteUrl(): string {
  let url = process.env.NEXT_PUBLIC_SITE_URL || "https://alirshad.in";
  if (url.endsWith("/")) url = url.slice(0, -1);
  return url;
}

/**
 * Generate a secure, deterministic HMAC token for one-click unsubscribe.
 * Uses Web Crypto (edge- and node-safe).
 */
export async function generateUnsubscribeToken(email: string): Promise<string> {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "alirshad-unsub-secret";
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`unsub:${email.toLowerCase().trim()}`));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .slice(0, 32)
    .join("");
}

export async function verifyUnsubscribeToken(email: string, token: string): Promise<boolean> {
  if (!email || !token) return false;
  const expected = await generateUnsubscribeToken(email);
  return expected === token;
}

export async function getUnsubscribeUrl(email: string): Promise<string> {
  const token = await generateUnsubscribeToken(email);
  const siteUrl = getSiteUrl();
  return `${siteUrl}/unsubscribe?email=${encodeURIComponent(email)}&token=${token}`;
}

/**
 * Notify the Admin when a new reader comment/response is submitted
 */
export async function sendAdminNewCommentNotification(params: {
  postTitle: string;
  postSlug: string;
  commenterName: string;
  commenterEmail: string | null;
  isAnonymous: boolean;
  commentContent: string;
  commentId: string;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const resend = getResendClient();
    if (!resend) {
      return { success: false, error: "Resend not configured" };
    }

    const siteUrl = getSiteUrl();
    const postUrl = `${siteUrl}/post/${encodeURIComponent(params.postSlug)}`;
    const adminDashboardUrl = `${siteUrl}/dashboard/comments`;

    const { subject, html } = renderAdminCommentNotificationEmail({
      postTitle: params.postTitle,
      postUrl,
      commenterName: params.commenterName,
      commenterEmail: params.commenterEmail,
      isAnonymous: params.isAnonymous,
      commentContent: params.commentContent,
      adminDashboardUrl,
    });

    const to = getAdminEmail();
    const from = getSenderEmail();

    const data = await resend.emails.send({
      from,
      to: [to],
      subject,
      html,
    });

    if (data.error) {
      console.error("[Resend] Error sending admin comment notification:", data.error);
      return { success: false, error: data.error.message };
    }

    return { success: true, id: data.data?.id };
  } catch (err: any) {
    console.error("[Resend] Exception in sendAdminNewCommentNotification:", err);
    return { success: false, error: err.message || "Failed to send email" };
  }
}

/**
 * Send welcome email to a new newsletter subscriber
 */
export async function sendSubscriberWelcomeEmail(
  email: string,
  name?: string
): Promise<{ success: boolean; id?: string }> {
  try {
    const resend = getResendClient();
    if (!resend) return { success: false };

    const siteUrl = getSiteUrl();
    const unsubscribeUrl = await getUnsubscribeUrl(email);

    const from = getSenderEmail();
    const firstName = name || "Reader";

    // Attempt to send using the Resend Dashboard Template alias (al-irshad-newsletter-welcome)
    const templateResult = await (resend.emails.send as any)({
      from,
      to: [email],
      template: {
        id: "al-irshad-newsletter-welcome",
        variables: {
          FIRST_NAME: firstName,
          UNSUBSCRIBE_URL: unsubscribeUrl,
        },
      },
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    if (!templateResult.error && templateResult.data?.id) {
      return { success: true, id: templateResult.data.id };
    }

    // Fallback to locally rendered HTML template if dashboard template fails
    const { subject, html } = renderWelcomeSubscriberEmail({
      subscriberEmail: email,
      subscriberName: name,
      siteUrl,
      unsubscribeUrl,
    });

    const data = await resend.emails.send({
      from,
      to: [email],
      subject,
      html,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    if (data.error) {
      console.error("[Resend] Error sending welcome email:", data.error);
      return { success: false };
    }

    return { success: true, id: data.data?.id };
  } catch (err) {
    console.error("[Resend] Exception in sendSubscriberWelcomeEmail:", err);
    return { success: false };
  }
}

/**
 * Broadcast an email announcement to all active subscribers when a new article is published.
 * Includes duplicate notification guard and batch sending.
 */
export async function sendNewArticleBroadcast(post: Post): Promise<{
  success: boolean;
  sentCount: number;
  message: string;
}> {
  // 1. Guard: Only published posts should trigger emails
  if (post.status !== "published") {
    return { success: false, sentCount: 0, message: "Article is not published; skipping broadcast." };
  }

  // 2. Guard: Duplicate prevention. If already notified, don't resend
  if (post.notification_sent_at) {
    return { success: false, sentCount: 0, message: "Notification already sent for this article." };
  }

  const resend = getResendClient();
  if (!resend) {
    return { success: false, sentCount: 0, message: "Resend is not configured." };
  }

  try {
    const supabase = createAdminClient();

    // 3. Fetch active subscribers only
    const { data: subscribers, error } = await supabase
      .from("subscribers")
      .select("email")
      .eq("status", "active");

    if (error || !subscribers || subscribers.length === 0) {
      return { success: true, sentCount: 0, message: "No active subscribers found." };
    }

    const siteUrl = getSiteUrl();
    const postUrl = `${siteUrl}/post/${encodeURIComponent(post.slug)}`;
    const from = getSenderEmail();

    // 4. Build individual personalized emails in batches of 100 (Resend batch API limit)
    const BATCH_SIZE = 100;
    let totalSent = 0;

    for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
      const batchChunk = subscribers.slice(i, i + BATCH_SIZE);

      const batchPayloads = await Promise.all(
        batchChunk.map(async (sub) => {
          const unsubscribeUrl = await getUnsubscribeUrl(sub.email);
          const { subject, html } = renderNewArticleBroadcastEmail({
            postTitle: post.title,
            postExcerpt: post.excerpt || "",
            postUrl,
            featuredImage: post.featured_image || undefined,
            readTime: post.read_time,
            authorName: post.author_name,
            categoryName: post.category_name,
            unsubscribeUrl,
          });

          return {
            from,
            to: [sub.email],
            subject,
            html,
            headers: {
              "List-Unsubscribe": `<${unsubscribeUrl}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
          };
        })
      );

      const batchResult = await resend.batch.send(batchPayloads);
      if (batchResult.error) {
        console.error(`[Resend] Batch error sending chunk ${i}:`, batchResult.error);
      } else {
        totalSent += batchChunk.length;
      }
    }

    // 5. Mark post as notified in database so future edits won't re-send
    const notifiedAt = new Date().toISOString();
    await supabase
      .from("posts")
      .update({ notification_sent_at: notifiedAt })
      .eq("id", post.id);

    return {
      success: true,
      sentCount: totalSent,
      message: `Successfully broadcasted to ${totalSent} subscribers.`,
    };
  } catch (err: any) {
    console.error("[Resend] Exception in sendNewArticleBroadcast:", err);
    return { success: false, sentCount: 0, message: err.message || "Failed to broadcast." };
  }
}

/**
 * Handle unsubscribe by marking subscriber status as 'unsubscribed' in Supabase
 */
export async function unsubscribeSubscriber(email: string, token: string): Promise<{ success: boolean; message: string }> {
  const isValid = await verifyUnsubscribeToken(email, token);
  if (!isValid) {
    return { success: false, message: "Invalid or expired unsubscribe link." };
  }

  try {
    const supabase = createAdminClient();
    const { error } = await supabase
      .from("subscribers")
      .update({ status: "unsubscribed" })
      .eq("email", email.toLowerCase().trim());

    if (error) {
      console.error("[Unsubscribe] Database error:", error.message);
      return { success: false, message: "Failed to update subscription status." };
    }

    return { success: true, message: "You have been successfully unsubscribed." };
  } catch (err: any) {
    console.error("[Unsubscribe] Exception:", err);
    return { success: false, message: "An unexpected error occurred." };
  }
}
