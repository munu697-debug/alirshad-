"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { X, ExternalLink, Download, BookOpen, Loader2 } from "lucide-react";
import { FlipbookPageView, MagazineFlipbook } from "@/components/magazine-flipbook";
import {
  buildFlipbookPages,
  FLIPBOOK_PAGE_HEIGHT,
  FLIPBOOK_PAGE_WIDTH,
  type FlipbookIssue,
  type FlipbookPage,
  type FlipbookPost,
} from "@/lib/flipbook-paginator";
import { exportFlipbookNodesToPdf } from "@/lib/flipbook-pdf";

interface IssueActionsProps {
  title: string;
  slug: string;
  flipbookUrl?: string | null;
  pdfUrl?: string | null;
  /** On /issues list page, fall back to the issue detail page when no flipbook/PDF URL or articles are set */
  fallbackHref?: string;
  /** Issue metadata & sanitized posts for the built-in interactive Flipbook Reader */
  issue?: FlipbookIssue;
  posts?: FlipbookPost[];
}

export function IssueActions({
  title,
  slug,
  flipbookUrl,
  pdfUrl,
  fallbackHref,
  issue,
  posts,
}: IssueActionsProps) {
  const [isIframeOpen, setIsIframeOpen] = useState(false);
  const [isFlipbookOpen, setIsFlipbookOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [pdfPages, setPdfPages] = useState<FlipbookPage[]>([]);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(null);
  const pdfStagingRef = useRef<HTMLDivElement>(null);

  const readerUrl = flipbookUrl?.trim() || pdfUrl?.trim() || "";
  const cleanPdfUrl = pdfUrl?.trim() || "";
  const hasInteractiveArticles = Boolean(issue && posts && posts.length > 0);
  const canOpenReader = hasInteractiveArticles || Boolean(readerUrl);

  const formattedDate = issue?.published_date
    ? new Date(issue.published_date).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "";

  useEffect(() => {
    if (pdfPages.length === 0 || !pdfStagingRef.current) return;
    let cancelled = false;

    const runExport = async () => {
      try {
        const nodes = Array.from(pdfStagingRef.current?.children || []) as HTMLElement[];
        if (nodes.length === 0) return;
        setPdfProgress({ current: 0, total: nodes.length });
        await exportFlipbookNodesToPdf(
          nodes,
          `${slug || "magazine"}.pdf`,
          FLIPBOOK_PAGE_WIDTH,
          FLIPBOOK_PAGE_HEIGHT,
          (current, total) => {
            if (!cancelled) setPdfProgress({ current, total });
          }
        );
      } catch {
        if (!cancelled) setNotice("Could not generate PDF. Please try again.");
      } finally {
        if (!cancelled) {
          setPdfProgress(null);
          setPdfPages([]);
        }
      }
    };

    const frame = requestAnimationFrame(() => {
      void runExport();
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [pdfPages, slug]);

  useEffect(() => {
    if (!isIframeOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsIframeOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isIframeOpen]);

  const handleFlipbookClick = () => {
    setNotice(null);
    if (hasInteractiveArticles) {
      setIsFlipbookOpen(true);
    } else if (readerUrl) {
      setIsIframeOpen(true);
    } else {
      const articlesEl = document.getElementById("articles");
      if (articlesEl) {
        articlesEl.scrollIntoView({ behavior: "smooth" });
      } else {
        setNotice("Flipbook edition will be available soon.");
      }
    }
  };

  const handleGenerateFlipbookPdf = () => {
    setNotice(null);
    if (pdfProgress || !hasInteractiveArticles || !issue || !posts) {
      setNotice("PDF download for this edition will be available soon.");
      return;
    }
    const built = buildFlipbookPages(
      issue,
      posts,
      FLIPBOOK_PAGE_WIDTH,
      FLIPBOOK_PAGE_HEIGHT
    );
    setPdfPages(built);
  };

  const flipbookButtonClasses =
    "inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-7 py-3.5 bg-[#111111] hover:bg-[#2a2a2a] text-white text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors cursor-pointer text-center";

  const pdfButtonClasses =
    "inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-7 py-3.5 bg-transparent hover:bg-black/[0.04] text-[#111111] border border-black/20 hover:border-black/50 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors cursor-pointer text-center";

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
        {!canOpenReader && fallbackHref ? (
          <Link href={fallbackHref} className={flipbookButtonClasses}>
            <span>READ AS FLIPBOOK</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleFlipbookClick}
            className={flipbookButtonClasses}
          >
            <span>READ AS FLIPBOOK</span>
          </button>
        )}

        {cleanPdfUrl ? (
          <a
            href={cleanPdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={`${slug}.pdf`}
            className={pdfButtonClasses}
          >
            <span>DOWNLOAD PDF</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={handleGenerateFlipbookPdf}
            disabled={Boolean(pdfProgress)}
            className={`${pdfButtonClasses} disabled:opacity-60`}
          >
            {pdfProgress ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>
                  GENERATING PDF ({pdfProgress.current}/{pdfProgress.total})
                </span>
              </>
            ) : (
              <span>DOWNLOAD PDF</span>
            )}
          </button>
        )}
      </div>

      {notice && (
        <p className="text-xs text-[#6B655D] font-sans animate-fade-in">
          {notice}
        </p>
      )}

      {pdfPages.length > 0 &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={pdfStagingRef}
            className="flipbook-stage fixed -left-[99999px] top-0 pointer-events-none opacity-0"
            style={{
              // @ts-expect-error CSS custom properties
              "--pw": `${FLIPBOOK_PAGE_WIDTH}px`,
              "--ph": `${FLIPBOOK_PAGE_HEIGHT}px`,
            }}
            aria-hidden="true"
          >
            {pdfPages.map((page) => (
              <div
                key={`pdf-${page.type}-${page.pageIndex}`}
                className="bg-[#FDFBF7] text-[#181818] overflow-hidden"
                style={{
                  width: `${FLIPBOOK_PAGE_WIDTH}px`,
                  height: `${FLIPBOOK_PAGE_HEIGHT}px`,
                }}
              >
                <FlipbookPageView
                  page={page}
                  formattedDate={formattedDate}
                  onJumpToPage={() => {}}
                />
              </div>
            ))}
          </div>,
          document.body
        )}

      {hasInteractiveArticles && issue && posts && (
        <MagazineFlipbook
          isOpen={isFlipbookOpen}
          onClose={() => setIsFlipbookOpen(false)}
          issue={issue}
          posts={posts}
          pdfUrl={pdfUrl}
          externalFlipbookUrl={flipbookUrl}
        />
      )}

      {isIframeOpen &&
        readerUrl &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-xs flex flex-col animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-label={`${title} Flipbook Reader`}
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-[#111111] text-white border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <BookOpen className="w-4 h-4 text-white/70 shrink-0" />
                <span className="text-xs sm:text-sm font-medium truncate">
                  {title} — Flipbook Edition
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {cleanPdfUrl && (
                  <a
                    href={cleanPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={`${slug}.pdf`}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] border border-white/20 hover:border-white/50 text-white transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </a>
                )}
                <a
                  href={readerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open Full Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIsIframeOpen(false)}
                  className="p-2 text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                  aria-label="Close reader"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Embedded Flipbook / PDF Frame */}
            <div className="flex-1 w-full bg-[#1a1a1a]">
              <iframe
                src={readerUrl}
                title={`${title} Flipbook`}
                className="w-full h-full border-0"
                allowFullScreen
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
