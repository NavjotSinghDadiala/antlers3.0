import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import {
  isSafeEmailImageUrl,
  resolveCanonicalEmailUrl,
} from "@/lib/seo/site-url";

export type EmailStatusTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "mystery"
  | "event";

export interface EmailDetailRow {
  label: string;
  value: string;
}

export interface AntlersEmailTemplateParams {
  category: string;
  title: string;
  body: string;
  statusLabel?: string;
  statusTone?: EmailStatusTone;
  details?: EmailDetailRow[];
  ctaLabel?: string;
  ctaHref?: string;
  recipientName?: string;
  /** Optional HTTPS item image URL shown as a clickable thumbnail in item-related emails */
  itemImageUrl?: string;
  /** Optional alt text for the item image thumbnail */
  itemImageAlt?: string;
  /** Optional item detail link destination for the clickable item thumbnail */
  itemHref?: string;
}

const TONE_BADGE: Record<
  EmailStatusTone,
  { bg: string; border: string; text: string; accent: string }
> = {
  success: {
    bg: "#EFF4EB",
    border: "#D4DFCC",
    text: "#435739",
    accent: "#435739",
  },
  warning: {
    bg: "#FBF5E4",
    border: "#EFE0B6",
    text: "#916D1F",
    accent: "#B85D42",
  },
  danger: {
    bg: "#FAF0F0",
    border: "#EDD1D2",
    text: "#9C5B60",
    accent: "#9C5B60",
  },
  info: {
    bg: "#ECF5F6",
    border: "#CBE2E5",
    text: "#356F76",
    accent: "#356F76",
  },
  mystery: {
    bg: "#F3EFF9",
    border: "#DDD3EE",
    text: "#6B558E",
    accent: "#6B558E",
  },
  event: {
    bg: "#FBF5E4",
    border: "#EFE0B6",
    text: "#916D1F",
    accent: "#B85D42",
  },
};

export function escapeEmailHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveAbsoluteUrl(href?: string): string {
  return resolveCanonicalEmailUrl(href);
}

/**
 * Renders a production-grade, Gmail desktop & mobile compatible HTML email
 * using table-based layout and inline styles (no external stylesheets or JS).
 */
export function renderAntlersEmailHtml(
  params: AntlersEmailTemplateParams
): string {
  const tone = TONE_BADGE[params.statusTone ?? "info"];
  const safeCategory = escapeEmailHtml(params.category);
  const safeTitle = escapeEmailHtml(params.title);
  const safeBody = escapeEmailHtml(params.body);
  const safeStatus = params.statusLabel
    ? escapeEmailHtml(params.statusLabel)
    : null;
  const safeGreeting = params.recipientName
    ? `Hi ${escapeEmailHtml(params.recipientName)},`
    : null;
  const actionUrl = escapeEmailHtml(resolveAbsoluteUrl(params.ctaHref));
  const safeCtaLabel = escapeEmailHtml(params.ctaLabel || "Open in Antlers");
  const logoUrl = escapeEmailHtml(ANTLERS_MEDIA.logoSmall);
  const year = new Date().getFullYear();

  const itemPreviewHtml = isSafeEmailImageUrl(params.itemImageUrl)
    ? (() => {
        const safeImgUrl = escapeEmailHtml(params.itemImageUrl.trim());
        const safeImgAlt = escapeEmailHtml(
          params.itemImageAlt || params.title || "Shared community item"
        );
        const safeItemLink = escapeEmailHtml(
          resolveAbsoluteUrl(params.itemHref || params.ctaHref)
        );
        return `
        <tr>
          <td style="padding:0 0 20px 0;">
            <a href="${safeItemLink}" target="_blank" rel="noopener noreferrer" style="display:block;text-decoration:none;border:1px solid #E8DFD1;border-radius:14px;overflow:hidden;background-color:#F8F5EF;">
              <img src="${safeImgUrl}" alt="${safeImgAlt}" width="524" style="display:block;width:100%;max-width:524px;height:auto;max-height:240px;object-fit:cover;border:0;outline:none;text-decoration:none;" />
            </a>
          </td>
        </tr>`;
      })()
    : "";

  const detailRowsHtml =
    params.details && params.details.length > 0
      ? `
        <tr>
          <td style="padding:0 0 22px 0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8F5EF;border:1px solid #E8DFD1;border-radius:12px;">
              ${params.details
                .map(
                  (row, idx) => `
                <tr>
                  <td style="padding:11px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#7D7B72;text-transform:uppercase;letter-spacing:0.06em;width:36%;${
                    idx > 0 ? "border-top:1px solid #E8DFD1;" : ""
                  }">
                    ${escapeEmailHtml(row.label)}
                  </td>
                  <td style="padding:11px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;font-weight:600;color:#34352F;text-align:right;${
                    idx > 0 ? "border-top:1px solid #E8DFD1;" : ""
                  }">
                    ${escapeEmailHtml(row.value)}
                  </td>
                </tr>`
                )
                .join("")}
            </table>
          </td>
        </tr>`
      : "";

  const statusBadgeHtml = safeStatus
    ? `
      <tr>
        <td style="padding:0 0 14px 0;">
          <span style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:${tone.bg};border:1px solid ${tone.border};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${tone.text};">
            ${safeStatus}
          </span>
        </td>
      </tr>`
    : "";

  const greetingHtml = safeGreeting
    ? `
      <tr>
        <td style="padding:0 0 8px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;color:#34352F;">
          ${safeGreeting}
        </td>
      </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#F6F0E6;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    ${safeBody}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F6F0E6;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background-color:#FFFFFF;border:1px solid #E8DFD1;border-radius:18px;overflow:hidden;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height:4px;background-color:#B85D42;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Branded Header -->
          <tr>
            <td style="padding:24px 28px 18px 28px;border-bottom:1px solid #EFE8DC;background-color:#FDFBF7;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle" style="width:40px;">
                    <img src="${logoUrl}" alt="Antlers" width="34" height="34" style="display:block;border:0;outline:none;text-decoration:none;border-radius:8px;" />
                  </td>
                  <td valign="middle" style="padding-left:10px;">
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:17px;font-weight:700;letter-spacing:0.14em;color:#34352F;line-height:1.1;">
                      ANTLERS
                    </div>
                    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#B85D42;margin-top:2px;">
                      ${safeCategory}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:28px 28px 12px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                ${statusBadgeHtml}
                <tr>
                  <td style="padding:0 0 12px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;line-height:1.25;color:#34352F;">
                    ${safeTitle}
                  </td>
                </tr>
                ${greetingHtml}
                <tr>
                  <td style="padding:0 0 22px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#55554E;">
                    ${safeBody}
                  </td>
                </tr>
                ${itemPreviewHtml}
                ${detailRowsHtml}
                <!-- Action CTA Button -->
                <tr>
                  <td style="padding:4px 0 24px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="center" style="border-radius:999px;background-color:#B85D42;">
                          <a href="${actionUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:999px;">
                            ${safeCtaLabel} &rarr;
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 28px 22px 28px;border-top:1px solid #EFE8DC;background-color:#F8F5EF;">
              <p style="margin:0 0 6px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#7D7B72;">
                If the button does not open, paste this link into your browser:
                <a href="${actionUrl}" style="color:#B85D42;text-decoration:underline;word-break:break-all;">${actionUrl}</a>
              </p>
              <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;color:#939188;">
                &copy; ${year} Antlers &middot; Community Sharing Platform
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
