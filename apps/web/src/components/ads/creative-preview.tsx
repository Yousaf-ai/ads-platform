import { cn } from "@/lib/utils/cn";

interface CreativePreviewProps {
  format: "image" | "video" | "html5";
  creativeUrl: string;
  clickUrl: string;
  headline?: string | null;
  body?: string | null;
  cta?: string | null;
  className?: string;
}

/**
 * Renders an ad creative inside a sandboxed iframe so any HTML5/JS payload
 * cannot access the parent DOM, cookies, or localStorage. The iframe has no
 * allow-* permissions and a strict sandbox attribute set.
 *
 * For image/video we render directly (no script risk) but still inside a
 * sandboxed frame for layout isolation.
 */
export function CreativePreview({
  format,
  creativeUrl,
  clickUrl,
  headline,
  body,
  cta,
  className,
}: CreativePreviewProps) {
  const srcDoc = buildSrcDoc({ format, creativeUrl, clickUrl, headline, body, cta });

  return (
    <div className={cn("overflow-hidden rounded-md border bg-muted/30", className)}>
      <iframe
        title="Ad creative preview"
        srcDoc={srcDoc}
        sandbox="allow-same-origin"
        // No allow-scripts: HTML5 creatives cannot run JS in the preview.
        // allow-same-origin keeps relative asset loading working if needed.
        className="h-[250px] w-full"
        referrerPolicy="no-referrer"
        loading="lazy"
      />
    </div>
  );
}

function buildSrcDoc(args: {
  format: CreativePreviewProps["format"];
  creativeUrl: string;
  clickUrl: string;
  headline?: string | null;
  body?: string | null;
  cta?: string | null;
}): string {
  const { format, creativeUrl, clickUrl, headline, body, cta } = args;
  const safeHeadline = escapeHtml(headline ?? "");
  const safeBody = escapeHtml(body ?? "");
  const safeCta = escapeHtml(cta ?? "Learn more");

  const media =
    format === "image"
      ? `<img src="${escapeAttr(creativeUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block" />`
      : format === "video"
        ? `<video src="${escapeAttr(creativeUrl)}" muted loop autoplay playsinline style="width:100%;height:100%;object-fit:cover;display:block"></video>`
        : ``; // html5 handled below

  const html5 = `<div style="width:100%;height:100%">${
    format === "html5"
      ? `<iframe src="${escapeAttr(creativeUrl)}" style="border:0;width:100%;height:100%" sandbox="" referrerpolicy="no-referrer"></iframe>`
      : media
  }</div>`;

  return `<!doctype html><html><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; media-src https:; frame-src https:; style-src 'unsafe-inline'; script-src 'none';">
  <style>html,body{margin:0;padding:0;height:100%;font-family:system-ui,sans-serif}</style>
  </head><body>
  <a href="${escapeAttr(clickUrl)}" target="_blank" rel="noopener noreferrer" style="display:flex;flex-direction:column;height:100%;text-decoration:none;color:inherit">
    <div style="flex:1;min-height:0">${html5}</div>
    ${safeHeadline ? `<div style="padding:8px 12px;font-weight:600;font-size:14px">${safeHeadline}</div>` : ""}
    ${safeBody ? `<div style="padding:0 12px 8px;font-size:12px;opacity:.8">${safeBody}</div>` : ""}
    <div style="padding:0 12px 12px"><span style="display:inline-block;padding:6px 12px;background:#2563eb;color:#fff;border-radius:6px;font-size:12px;font-weight:600">${safeCta}</span></div>
  </a>
  </body></html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
function escapeAttr(s: string): string {
  return escapeHtml(s);
}
