/**
 * Responsive HTML Email Templates for Al Irshad
 * Designed for cross-client compatibility (Gmail, Apple Mail, Outlook, etc.)
 */

interface AdminCommentParams {
  postTitle: string;
  postUrl: string;
  commenterName: string;
  commenterEmail: string | null;
  isAnonymous: boolean;
  commentContent: string;
  adminDashboardUrl: string;
}

interface ArticleBroadcastParams {
  postTitle: string;
  postExcerpt: string;
  postUrl: string;
  featuredImage?: string;
  readTime?: string;
  authorName?: string;
  categoryName?: string;
  unsubscribeUrl: string;
}

interface WelcomeSubscriberParams {
  subscriberEmail: string;
  subscriberName?: string;
  siteUrl: string;
  unsubscribeUrl: string;
}

const BRAND_RED = "#B6774C";
const BRAND_DARK = "#452003";
const BRAND_BG = "#FAF2E7";

function emailLayout(title: string, bodyContent: string, footerContent?: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <style>
    body { margin: 0; padding: 0; background-color: ${BRAND_BG}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
    table { border-collapse: collapse; }
    img { display: block; border: 0; max-width: 100%; }
    a { color: ${BRAND_RED}; text-decoration: none; }
    @media only screen and (max-width: 600px) {
      .container { width: 100% !important; padding: 16px !important; }
      .inner-card { padding: 24px 20px !important; }
      .title { font-size: 22px !important; line-height: 1.3 !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${BRAND_BG};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: ${BRAND_BG}; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%;">
          <!-- Header / Brand -->
          <tr>
            <td align="center" style="padding-bottom: 24px;">
              <a href="https://alirshad.in" target="_blank" style="display: inline-block;">
                <span style="font-family: Georgia, 'Times New Roman', serif; font-size: 26px; font-weight: bold; color: ${BRAND_RED}; letter-spacing: 2px;">AL IRSHAD</span>
                <span style="display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; color: #64748B; margin-top: 2px;">Digital Literary Publication</span>
              </a>
            </td>
          </tr>

          <!-- Main Content Card -->
          <tr>
            <td class="inner-card" style="background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; padding: 36px 32px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);">
              ${bodyContent}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding-top: 28px; text-align: center; font-size: 12px; color: #94A3B8; line-height: 1.6;">
              ${footerContent || `
                <p style="margin: 0 0 8px 0;"><strong>Al Irshad Monthly Magazine</strong></p>
                <p style="margin: 0 0 12px 0;">Exploring ideas at the intersection of philosophy, culture, and social reform.</p>
                <p style="margin: 0;"><a href="https://alirshad.in" style="color: #64748B; text-decoration: underline;">Visit Website</a> &bull; <a href="https://alirshad.in/archive" style="color: #64748B; text-decoration: underline;">Browse Archive</a></p>
              `}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Admin Notification Email when a reader posts a comment/response
 */
export function renderAdminCommentNotificationEmail(params: AdminCommentParams): { subject: string; html: string } {
  const subject = `[New Response] on "${params.postTitle}"`;

  const body = `
    <div style="margin-bottom: 20px;">
      <span style="display: inline-block; background-color: #F3E2D3; color: ${BRAND_RED}; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; padding: 4px 10px; rounded-radius: 6px;">New Reader Response</span>
    </div>

    <h1 class="title" style="margin: 0 0 16px 0; font-size: 24px; font-weight: bold; color: ${BRAND_DARK}; line-height: 1.35;">
      New Comment on: <br>
      <a href="${params.postUrl}" style="color: ${BRAND_RED}; text-decoration: none;">"${escapeHtml(params.postTitle)}"</a>
    </h1>

    <div style="background-color: #F8FAFC; border-left: 4px solid ${BRAND_RED}; padding: 16px 18px; border-radius: 0 8px 8px 0; margin: 24px 0;">
      <p style="margin: 0 0 10px 0; font-size: 13px; color: #475569;">
        <strong>From:</strong> ${escapeHtml(params.commenterName)} ${params.isAnonymous ? '<span style="color: #64748B; font-size: 11px;">(Posted Anonymously)</span>' : ""}
        ${params.commenterEmail ? `<br><strong>Email (Private):</strong> <a href="mailto:${escapeHtml(params.commenterEmail)}" style="color: #475569;">${escapeHtml(params.commenterEmail)}</a>` : ""}
      </p>
      <div style="font-size: 15px; color: #1E293B; line-height: 1.7; white-space: pre-wrap; font-family: Georgia, 'Times New Roman', serif;">${escapeHtml(params.commentContent)}</div>
    </div>

    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top: 28px;">
      <tr>
        <td>
          <a href="${params.adminDashboardUrl}" target="_blank" style="display: inline-block; background-color: ${BRAND_RED}; color: #FFFFFF; font-size: 14px; font-weight: bold; padding: 12px 24px; border-radius: 8px; text-decoration: none;">
            Moderate in CMS Dashboard &rarr;
          </a>
        </td>
        <td style="padding-left: 12px;">
          <a href="${params.postUrl}#comments" target="_blank" style="display: inline-block; background-color: #F1F5F9; color: #334155; font-size: 14px; font-weight: 600; padding: 12px 20px; border-radius: 8px; text-decoration: none;">
            View Article
          </a>
        </td>
      </tr>
    </table>
  `;

  return {
    subject,
    html: emailLayout(subject, body),
  };
}

/**
 * Subscriber Broadcast Email when a new article is published
 */
export function renderNewArticleBroadcastEmail(params: ArticleBroadcastParams): { subject: string; html: string } {
  const subject = `New Article: ${params.postTitle} | Al Irshad`;

  const body = `
    ${params.categoryName ? `
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; background-color: #F3E2D3; color: ${BRAND_RED}; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; padding: 4px 10px; border-radius: 6px;">
          ${escapeHtml(params.categoryName)}
        </span>
      </div>
    ` : ""}

    <h1 class="title" style="margin: 0 0 14px 0; font-size: 26px; font-weight: bold; color: ${BRAND_DARK}; line-height: 1.35; font-family: Georgia, 'Times New Roman', serif;">
      ${escapeHtml(params.postTitle)}
    </h1>

    <div style="font-size: 13px; color: #64748B; margin-bottom: 22px;">
      ${params.authorName ? `<span>By <strong>${escapeHtml(params.authorName)}</strong></span> &bull; ` : ""}
      ${params.readTime ? `<span>${escapeHtml(params.readTime)}</span>` : ""}
    </div>

    ${params.featuredImage ? `
      <div style="margin: 0 0 24px 0; border-radius: 12px; overflow: hidden; border: 1px solid #E2E8F0;">
        <a href="${params.postUrl}" target="_blank">
          <img src="${escapeHtml(params.featuredImage)}" alt="${escapeHtml(params.postTitle)}" style="width: 100%; max-height: 320px; object-fit: cover; display: block;">
        </a>
      </div>
    ` : ""}

    <p style="margin: 0 0 26px 0; font-size: 15px; color: #334155; line-height: 1.75; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      ${escapeHtml(params.postExcerpt || "Read the latest perspectives and thought-provoking analysis on Al Irshad.")}
    </p>

    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom: 12px;">
      <tr>
        <td>
          <a href="${params.postUrl}" target="_blank" style="display: inline-block; background-color: ${BRAND_RED}; color: #FFFFFF; font-size: 15px; font-weight: bold; padding: 13px 28px; border-radius: 8px; text-decoration: none;">
            Read Full Article &rarr;
          </a>
        </td>
      </tr>
    </table>
  `;

  const footer = `
    <p style="margin: 0 0 8px 0;"><strong>Al Irshad Monthly Magazine</strong></p>
    <p style="margin: 0 0 12px 0;">You received this email because you subscribed to Al Irshad digital publication updates.</p>
    <p style="margin: 0;">
      <a href="${params.unsubscribeUrl}" style="color: #94A3B8; text-decoration: underline;">Unsubscribe from these emails</a> &bull;
      <a href="https://alirshad.in" style="color: #94A3B8; text-decoration: underline;">Visit Al Irshad</a>
    </p>
  `;

  return {
    subject,
    html: emailLayout(subject, body, footer),
  };
}

/**
 * Welcome Email sent to new newsletter subscribers
 * Uses the custom Al Irshad branded layout requested
 */
export function renderWelcomeSubscriberEmail(params: WelcomeSubscriberParams): { subject: string; html: string } {
  const subject = `Welcome to Al Irshad | സ്വാഗതം`;
  const firstName = params.subscriberName || "Reader";
  const siteUrl = params.siteUrl || "https://alirshad.in";
  const unsubscribeUrl = params.unsubscribeUrl;

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>${escapeHtml(subject)}</title>
  </head>

  <body style="margin:0; padding:0; background-color:#f4f4f4; font-family:Arial,Helvetica,sans-serif;">
    <table
      role="presentation"
      width="100%"
      cellspacing="0"
      cellpadding="0"
      border="0"
      style="background-color:#f4f4f4;"
    >
      <tr>
        <td align="center" style="padding:35px 12px;">
          <table
            role="presentation"
            width="600"
            cellspacing="0"
            cellpadding="0"
            border="0"
            style="max-width:600px; width:100%; background:#ffffff; border-radius:8px; overflow:hidden;"
          >
            <!-- BRAND HEADER -->
            <tr>
              <td align="center" style="padding:35px 25px 25px;">
                <h1 style="margin:0; color:#B6774C; font-size:30px; font-weight:700; letter-spacing:1px;">AL IRSHAD</h1>
                <p style="margin:10px 0 0; color:#777777; font-size:11px; letter-spacing:2px;">
                  KNOWLEDGE · REFLECTION · UNDERSTANDING
                </p>
              </td>
            </tr>

            <!-- BRAND DIVIDER -->
            <tr>
              <td style="height:4px; background:#B6774C; font-size:0; line-height:0;">&nbsp;</td>
            </tr>

            <!-- MAIN CONTENT -->
            <tr>
              <td style="padding:40px 35px 25px;">
                <p style="margin:0 0 15px; color:#333333; font-size:16px;">Hello ${escapeHtml(firstName)},</p>

                <h2 style="margin:0 0 20px; color:#222222; font-size:27px; line-height:1.3;">Welcome to Al Irshad!</h2>

                <p style="margin:0 0 18px; color:#555555; font-size:15px; line-height:1.8;">
                  Thank you for subscribing to Al Irshad. We're happy to have you as part of our growing reading
                  community.
                </p>

                <p style="margin:0 0 18px; color:#555555; font-size:15px; line-height:1.8;">
                  Our goal is to share meaningful articles, thoughtful ideas, knowledge and reflections that inspire you
                  to learn and think deeply.
                </p>

                <p style="margin:0 0 30px; color:#555555; font-size:15px; line-height:1.8;">
                  Stay connected with us and look forward to receiving our latest articles and updates directly in your
                  inbox.
                </p>

                <!-- CTA BUTTON -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
                  <tr>
                    <td align="center" bgcolor="#B6774C" style="border-radius:5px;">
                      <a
                        href="${siteUrl}"
                        style="display:inline-block; padding:15px 32px; color:#ffffff; font-size:14px; font-weight:bold; text-decoration:none;"
                      >
                        Explore Al Irshad
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- SIGNATURE -->
            <tr>
              <td style="padding:10px 35px 35px;">
                <p style="margin:0 0 8px; color:#555555; font-size:14px; line-height:1.7;">Warm regards,</p>
                <p style="margin:0; color:#222222; font-size:15px; font-weight:bold;">Team Al Irshad</p>
                <a href="${siteUrl}" style="color:#B6774C; font-size:13px; text-decoration:none;">
                  ${siteUrl.replace(/^https?:\/\//, '')}
                </a>
              </td>
            </tr>

            <!-- FOOTER -->
            <tr>
              <td align="center" style="background:#fafafa; padding:25px 25px; border-top:1px solid #eeeeee;">
                <p style="margin:0 0 10px; color:#777777; font-size:12px; line-height:1.7;">
                  Thank you for being part of Al Irshad.
                </p>

                <p style="margin:0 0 12px; color:#999999; font-size:11px;">© 2026 Al Irshad. All rights reserved.</p>

                <p style="margin:0; font-size:11px;">
                  <a href="${siteUrl}" style="color:#B6774C; text-decoration:none;">Visit Website</a>
                  &nbsp; | &nbsp;
                  <a href="${unsubscribeUrl}" style="color:#777777; text-decoration:underline;">Unsubscribe</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    subject,
    html,
  };
}
