"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PageFlip } from "page-flip";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Download,
  ExternalLink,
  List,
  Loader2,
} from "lucide-react";
import {
  buildFlipbookPages,
  type FlipbookIssue,
  type FlipbookPage,
  type FlipbookPost,
} from "@/lib/flipbook-paginator";
import { exportFlipbookNodesToPdf } from "@/lib/flipbook-pdf";

interface MagazineFlipbookProps {
  isOpen: boolean;
  onClose: () => void;
  issue: FlipbookIssue;
  posts: FlipbookPost[];
  pdfUrl?: string | null;
  externalFlipbookUrl?: string | null;
}

interface BookDimensions {
  pw: number;
  ph: number;
  isMobile: boolean;
}

function computeBookDimensions(vw: number, vh: number): BookDimensions {
  if (vw < 600) {
    // Mobile (< 600px): Single page mode at full available width
    const pw = Math.max(240, Math.floor(Math.min(vw * 0.92, (vh - 140) / 1.4)));
    return { pw, ph: Math.round(pw * 1.4), isMobile: true };
  }
  if (vw <= 900) {
    // Tablet (600px - 900px): Two-page spread scaled to fit width & height
    const pw = Math.max(220, Math.floor(Math.min(vw * 0.45, (vh - 130) / 1.4)));
    return { pw, ph: Math.round(pw * 1.4), isMobile: false };
  }
  // Desktop (> 900px): Large two-page spread fitting viewport without scrolling
  const pw = Math.max(320, Math.floor(Math.min(vw * 0.44, (vh - 130) / 1.4, 560)));
  return { pw, ph: Math.round(pw * 1.4), isMobile: false };
}

export function MagazineFlipbook({
  isOpen,
  onClose,
  issue,
  posts,
  pdfUrl,
  externalFlipbookUrl,
}: MagazineFlipbookProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const stagingRef = useRef<HTMLDivElement>(null);
  const bookContainerRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const currentPageRef = useRef<number>(0);

  const [pages, setPages] = useState<FlipbookPage[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isDarkBackdrop, setIsDarkBackdrop] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(null);
  const [dims, setDims] = useState<BookDimensions>(() =>
    typeof window !== "undefined"
      ? computeBookDimensions(window.innerWidth, window.innerHeight)
      : { pw: 480, ph: 672, isMobile: false }
  );

  const formattedDate = useMemo(() => {
    if (!issue.published_date) return "";
    return new Date(issue.published_date).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }, [issue.published_date]);

  // Reset page index when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setCurrentPageIndex(0);
    currentPageRef.current = 0;
    setZoom(1);
  }, [isOpen, issue, posts]);

  // Build paginated book pages dynamically for current dimensions (desktop & mobile)
  useEffect(() => {
    if (!isOpen) return;
    const built = buildFlipbookPages(issue, posts, dims.pw, dims.ph);
    setPages(built);
    const clamped = Math.min(currentPageRef.current, Math.max(0, built.length - 1));
    currentPageRef.current = clamped;
    setCurrentPageIndex(clamped);
  }, [isOpen, issue, posts, dims.pw, dims.ph]);

  // Compute responsive 1:1.4 book dimensions on mount, resize, and orientationchange
  useEffect(() => {
    if (!isOpen) return;
    const updateDims = () => {
      setDims(computeBookDimensions(window.innerWidth, window.innerHeight));
    };
    updateDims();

    let timer: ReturnType<typeof setTimeout> | null = null;
    const handleResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(updateDims, 150);
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, [isOpen]);

  // Lock body scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Initialize StPageFlip using cloned nodes from stagingRef so React never loses DOM ownership
  useEffect(() => {
    if (!isOpen || pages.length === 0 || !bookContainerRef.current || !stagingRef.current) return;

    const container = bookContainerRef.current;
    container.innerHTML = "";

    const clonedNodes = Array.from(stagingRef.current.children).map(
      (node) => node.cloneNode(true) as HTMLElement
    );
    if (clonedNodes.length === 0) return;

    // StPageFlip's destroy() calls this.block.remove(), so give it a disposable child host
    // instead of bookContainerRef.current to keep React's container node attached across resizes/fullscreen.
    const host = document.createElement("div");
    host.style.width = "100%";
    host.style.height = "100%";
    container.appendChild(host);

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const pageFlip = new PageFlip(host, {
      width: dims.pw,
      height: dims.ph,
      size: "fixed",
      minWidth: 220,
      maxWidth: 640,
      minHeight: 308,
      maxHeight: 896,
      showCover: true,
      maxShadowOpacity: 0.45,
      mobileScrollSupport: true,
      usePortrait: dims.isMobile,
      flippingTime: prefersReducedMotion ? 50 : 650,
      drawShadow: true,
      autoSize: false,
      startPage: Math.min(currentPageRef.current, clonedNodes.length - 1),
    });

    pageFlip.loadFromHTML(clonedNodes);

    pageFlip.on("flip", (e: { data?: number }) => {
      if (typeof e.data === "number") {
        currentPageRef.current = e.data;
        setCurrentPageIndex(e.data);
      }
    });

    // Event delegation for TOC article jump buttons inside cloned nodes
    const stopIfToc = (e: Event) => {
      const tocBtn = (e.target as HTMLElement | null)?.closest("[data-toc-page]");
      if (tocBtn) {
        e.stopPropagation();
      }
    };
    const handleTocClick = (e: Event) => {
      const tocBtn = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-toc-page]");
      if (!tocBtn) return;
      e.stopPropagation();
      const targetIndex = Number(tocBtn.dataset.tocPage);
      if (!Number.isNaN(targetIndex)) {
        pageFlip.turnToPage(targetIndex);
      }
    };

    container.addEventListener("mousedown", stopIfToc, true);
    container.addEventListener("touchstart", stopIfToc, true);
    container.addEventListener("click", handleTocClick, true);

    pageFlipRef.current = pageFlip;

    return () => {
      container.removeEventListener("mousedown", stopIfToc, true);
      container.removeEventListener("touchstart", stopIfToc, true);
      container.removeEventListener("click", handleTocClick, true);
      try {
        pageFlip.destroy();
      } catch {
        // Ignore cleanup errors
      }
      container.innerHTML = "";
      pageFlipRef.current = null;
    };
  }, [isOpen, pages, dims]);

  // Keyboard navigation & Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
      } else if (e.key === "ArrowRight") {
        pageFlipRef.current?.flipNext();
      } else if (e.key === "ArrowLeft") {
        pageFlipRef.current?.flipPrev();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Track fullscreen state
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      requestAnimationFrame(() => {
        setDims(computeBookDimensions(window.innerWidth, window.innerHeight));
      });
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const handleDownloadGeneratedPdf = async () => {
    if (pdfProgress || !stagingRef.current) return;
    const nodes = Array.from(stagingRef.current.children) as HTMLElement[];
    if (nodes.length === 0) return;
    try {
      setPdfProgress({ current: 0, total: nodes.length });
      await exportFlipbookNodesToPdf(
        nodes,
        `${issue.slug || "magazine"}.pdf`,
        dims.pw,
        dims.ph,
        (current, total) => setPdfProgress({ current, total })
      );
    } finally {
      setPdfProgress(null);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && modalRef.current) {
        await modalRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked
    }
  };

  const jumpToPage = (pageIndex: number) => {
    if (!pageFlipRef.current) return;
    pageFlipRef.current.turnToPage(pageIndex);
  };

  if (!isOpen || typeof document === "undefined") return null;

  const cleanPdfUrl = pdfUrl?.trim() || "";
  const cleanExternalUrl = externalFlipbookUrl?.trim() || "";

  const backdropClass = isDarkBackdrop
    ? "bg-[#111111] text-white"
    : "bg-[#EAE4D7] text-[#111111]";

  const barBorderClass = isDarkBackdrop
    ? "border-white/10 bg-[#111111]/95"
    : "border-black/10 bg-[#EAE4D7]/95";

  const iconBtnClass = isDarkBackdrop
    ? "p-2 text-white/75 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
    : "p-2 text-black/70 hover:text-black hover:bg-black/10 rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-black";

  return createPortal(
    <div
      ref={modalRef}
      className={`flipbook-stage fixed inset-0 z-[130] h-[100dvh] flex flex-col select-none transition-colors duration-300 ${backdropClass}`}
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
        // @ts-expect-error CSS custom properties
        "--pw": `${dims.pw}px`,
        "--ph": `${dims.ph}px`,
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${issue.title} Flipbook Reader`}
    >
      {/* Top Bar */}
      <header
        className={`flex items-center justify-between px-4 sm:px-6 py-2.5 border-b shrink-0 ${barBorderClass}`}
      >
        {/* Left: Close Magazine */}
        <button
          type="button"
          onClick={onClose}
          className={`inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
            isDarkBackdrop
              ? "text-white/85 hover:text-white focus-visible:outline-white"
              : "text-black/80 hover:text-black focus-visible:outline-black"
          }`}
        >
          <X className="w-4 h-4" />
          <span>CLOSE MAGAZINE</span>
        </button>

        {/* Center: Issue Title */}
        <div className="hidden sm:flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] opacity-80 truncate max-w-[38vw]">
          <span className="truncate">{issue.title}</span>
        </div>

        {/* Right: Light/Dark, Zoom, Fullscreen */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => jumpToPage(2)}
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] rounded transition-colors cursor-pointer focus-visible:outline-2 ${
              isDarkBackdrop
                ? "text-white/75 hover:text-white hover:bg-white/10 focus-visible:outline-white"
                : "text-black/75 hover:text-black hover:bg-black/10 focus-visible:outline-black"
            }`}
            title="Table of Contents"
          >
            <List className="w-3.5 h-3.5" />
            <span>Contents</span>
          </button>

          {cleanPdfUrl ? (
            <a
              href={cleanPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={`${issue.slug}.pdf`}
              className={iconBtnClass}
              title="Download PDF"
              aria-label="Download PDF"
            >
              <Download className="w-4 h-4" />
            </a>
          ) : (
            <button
              type="button"
              onClick={handleDownloadGeneratedPdf}
              disabled={Boolean(pdfProgress)}
              className={`${iconBtnClass} inline-flex items-center gap-1.5 disabled:opacity-60`}
              title={
                pdfProgress
                  ? `Generating PDF (${pdfProgress.current}/${pdfProgress.total})...`
                  : "Download Flipbook as PDF"
              }
              aria-label="Download Flipbook as PDF"
            >
              {pdfProgress ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-[10px] font-mono">
                    {pdfProgress.current}/{pdfProgress.total}
                  </span>
                </>
              ) : (
                <Download className="w-4 h-4" />
              )}
            </button>
          )}

          {cleanExternalUrl && (
            <a
              href={cleanExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={iconBtnClass}
              title="Open External Flipbook"
              aria-label="Open External Flipbook"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}

          <button
            type="button"
            onClick={() => setIsDarkBackdrop((v) => !v)}
            className={iconBtnClass}
            title={isDarkBackdrop ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle light/dark mode"
          >
            {isDarkBackdrop ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
            className={iconBtnClass}
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            className={iconBtnClass}
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className={iconBtnClass}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Hidden React Staging Container (never mutated by StPageFlip) */}
      <div ref={stagingRef} className="hidden" aria-hidden="true">
        {pages.map((page) => (
          <div
            key={`${page.type}-${page.pageIndex}`}
            className="flipbook-page-item bg-[#FDFBF7] text-[#181818] shadow-2xl overflow-hidden"
            style={{ width: `${dims.pw}px`, height: `${dims.ph}px` }}
            data-density={page.type === "cover" || page.type === "back-cover" ? "hard" : "soft"}
          >
            <FlipbookPageView
              page={page}
              formattedDate={formattedDate}
              onJumpToPage={jumpToPage}
            />
          </div>
        ))}
      </div>

      {/* Center Book Stage */}
      <main
        className={`flex-1 min-h-0 flex items-center justify-center px-2 sm:px-6 py-2 ${
          zoom > 1 ? "overflow-auto" : "overflow-hidden"
        }`}
      >
        <div
          className="transition-transform duration-200 ease-out flex items-center justify-center"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: "center center",
          }}
        >
          {/* Empty leaf container owned by StPageFlip */}
          <div
            ref={bookContainerRef}
            style={{
              width: dims.isMobile ? `${dims.pw}px` : `${dims.pw * 2}px`,
              height: `${dims.ph}px`,
            }}
          />
        </div>
      </main>

      {/* Bottom Navigation Bar */}
      <footer className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-4 shrink-0">
        <div className="flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={() => pageFlipRef.current?.flipPrev()}
            disabled={currentPageIndex === 0}
            className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-2 ${
              isDarkBackdrop
                ? "border-white/25 hover:border-white/70 text-white focus-visible:outline-white"
                : "border-black/25 hover:border-black/70 text-black focus-visible:outline-black"
            }`}
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-xs font-mono tracking-[0.2em] opacity-80 min-w-[72px] text-center">
            {currentPageIndex + 1} / {Math.max(1, pages.length)}
          </span>

          <button
            type="button"
            onClick={() => pageFlipRef.current?.flipNext()}
            disabled={currentPageIndex >= pages.length - 1}
            className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-2 ${
              isDarkBackdrop
                ? "border-white/25 hover:border-white/70 text-white focus-visible:outline-white"
                : "border-black/25 hover:border-black/70 text-black focus-visible:outline-black"
            }`}
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <span className="text-[9px] uppercase tracking-[0.22em] opacity-45">
          Click corners or swipe to flip pages
        </span>
      </footer>
    </div>,
    document.body
  );
}

interface FlipbookPageViewProps {
  page: FlipbookPage;
  formattedDate: string;
  onJumpToPage: (pageIndex: number) => void;
}

export function FlipbookPageView({ page, formattedDate, onJumpToPage }: FlipbookPageViewProps) {
  if (page.type === "cover") {
    return (
      <div className="relative w-full h-full bg-neutral-900 overflow-hidden">
        <img
          src={page.issue.cover_image}
          alt={page.issue.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/45 via-black/15 to-transparent pointer-events-none" />
      </div>
    );
  }

  if (page.type === "masthead") {
    return (
      <div
        className="w-full h-full flex flex-col justify-between bg-[#FAF7F0] border-r border-black/5"
        style={{ padding: "calc(var(--pw) * 0.075)" }}
      >
        <div className="space-y-3">
          <div
            className="font-semibold uppercase tracking-[0.25em] text-accent"
            style={{ fontSize: "max(9px, calc(var(--pw) * 0.021))" }}
          >
            {page.issue.edition_label || "MAGAZINE EDITION"}
          </div>
          <h2
            className="font-serif font-bold text-[#111111] leading-tight"
            style={{ fontSize: "max(18px, calc(var(--pw) * 0.056))" }}
          >
            {page.issue.title}
          </h2>
          {formattedDate && (
            <p
              className="uppercase tracking-[0.18em] text-[#6B655D]"
              style={{ fontSize: "max(10px, calc(var(--pw) * 0.024))" }}
            >
              {formattedDate}
            </p>
          )}
          <div className="w-12 h-0.5 bg-accent/80 my-3" />
          {page.issue.description && (
            <p
              className="font-malayalam text-[#4A463F] leading-relaxed"
              style={{ fontSize: "max(12px, calc(var(--pw) * 0.028))" }}
            >
              {page.issue.description}
            </p>
          )}
        </div>

        <div
          className="pt-3 border-t border-black/10 flex items-center justify-between text-[#6B655D] uppercase tracking-[0.16em]"
          style={{ fontSize: "max(9px, calc(var(--pw) * 0.02))" }}
        >
          <span>Al Irshad</span>
          <span>Digital Flipbook</span>
        </div>
      </div>
    );
  }

  if (page.type === "toc") {
    return (
      <div
        className="w-full h-full flex flex-col justify-between bg-white"
        style={{ padding: "calc(var(--pw) * 0.065)" }}
      >
        <div>
          <div className="border-b-2 border-[#111111] pb-2.5 mb-3 flex items-end justify-between">
            <div>
              <span
                className="font-semibold uppercase tracking-[0.22em] text-accent block mb-0.5"
                style={{ fontSize: "max(8px, calc(var(--pw) * 0.019))" }}
              >
                {page.issue.title}
              </span>
              <h2
                className="font-serif font-bold text-[#111111] leading-none"
                style={{ fontSize: "max(18px, calc(var(--pw) * 0.05))" }}
              >
                Contents
              </h2>
            </div>
            <span
              className="font-malayalam text-[#6B655D]"
              style={{ fontSize: "max(9px, calc(var(--pw) * 0.021))" }}
            >
              ഉള്ളടക്കം
              {page.tocTotalParts > 1 ? ` (${page.tocPartIndex + 1}/${page.tocTotalParts})` : ""}
            </span>
          </div>

          <div className="divide-y divide-black/10">
            {page.entries.map((entry) => (
              <button
                key={entry.postId}
                type="button"
                data-toc-page={entry.pageIndex}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onJumpToPage(entry.pageIndex);
                }}
                className="w-full text-left py-2 flex items-center gap-3 group hover:bg-[#FAF7F0] px-1.5 -mx-1.5 rounded transition-colors cursor-pointer"
              >
                {entry.featuredImage && (
                  <img
                    src={entry.featuredImage}
                    alt={entry.title}
                    className="object-cover rounded shrink-0 border border-black/10"
                    style={{
                      width: "calc(var(--pw) * 0.11)",
                      height: "calc(var(--pw) * 0.08)",
                    }}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {entry.isCoverStory && (
                      <span className="px-1.5 py-0.5 bg-accent text-white text-[8px] font-bold uppercase tracking-wider rounded">
                        Cover Story
                      </span>
                    )}
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-accent truncate">
                      {entry.categoryName}
                    </span>
                  </div>
                  <p
                    className="font-bold font-malayalam text-[#111111] group-hover:text-accent transition-colors line-clamp-1"
                    style={{ fontSize: "max(11px, calc(var(--pw) * 0.026))" }}
                  >
                    {entry.title}
                  </p>
                  <p
                    className="text-[#6B655D] truncate"
                    style={{ fontSize: "max(9px, calc(var(--pw) * 0.021))" }}
                  >
                    {entry.authorName}
                  </p>
                </div>
                <span
                  className="font-mono font-bold text-[#111111] group-hover:text-accent shrink-0 pl-2"
                  style={{ fontSize: "max(11px, calc(var(--pw) * 0.025))" }}
                >
                  {String(entry.pageNumber).padStart(2, "0")}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-black/10 flex items-center justify-between text-[10px] text-[#6B655D]">
          <span>Click an article to jump</span>
          <span className="font-mono">{page.pageNumber}</span>
        </div>
      </div>
    );
  }

  if (page.type === "article-hero") {
    return (
      <div
        className="relative w-full h-full bg-neutral-900 overflow-hidden flex flex-col justify-end text-white"
        style={{ padding: "calc(var(--pw) * 0.065)" }}
      >
        <img
          src={page.post.featured_image}
          alt={page.post.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />

        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {page.post.is_cover_story ? (
              <span className="px-2.5 py-0.5 bg-accent text-white text-[9px] font-bold uppercase tracking-wider rounded-sm">
                Cover Story
              </span>
            ) : (
              <span className="px-2.5 py-0.5 bg-white/20 backdrop-blur-xs text-white text-[9px] font-bold uppercase tracking-wider rounded-sm">
                {page.post.category_name || "Article"}
              </span>
            )}
            <span className="text-[11px] font-medium text-white/90">
              {page.post.author_name}
            </span>
          </div>

          <h3
            className="font-bold font-malayalam leading-snug text-white drop-shadow-sm"
            style={{ fontSize: "max(16px, calc(var(--pw) * 0.048))" }}
          >
            {page.post.title}
          </h3>

          {page.post.excerpt && (
            <p
              className="font-malayalam text-white/85 leading-relaxed line-clamp-3"
              style={{ fontSize: "max(11px, calc(var(--pw) * 0.025))" }}
            >
              {page.post.excerpt}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (page.type === "article-content") {
    return (
      <div
        className="w-full h-full flex flex-col justify-between bg-[#FDFBF7]"
        style={{
          paddingTop: "calc(var(--pw) * 0.055)",
          paddingBottom: "calc(var(--pw) * 0.05)",
          paddingLeft: "calc(var(--pw) * 0.07)",
          paddingRight: "calc(var(--pw) * 0.07)",
        }}
      >
        {/* Top Running Header */}
        <div
          className="flex items-center justify-between border-b border-black/15 pb-1.5 mb-2.5 uppercase tracking-[0.18em] text-[#6B655D]"
          style={{ fontSize: "max(8px, calc(var(--pw) * 0.019))" }}
        >
          <span className="truncate max-w-[65%] font-semibold text-[#111111]">
            {page.post.category_name || (page.post.is_cover_story ? "Cover Story" : "Article")}
          </span>
          <span className="truncate">{page.issue.title}</span>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-hidden">
          {page.showInlineHeader && (
            <div className="mb-2.5 pb-2 border-b border-black/10">
              <div className="flex items-center gap-2 mb-1">
                {page.post.is_cover_story && (
                  <span className="px-2 py-0.5 bg-accent text-white text-[8px] font-bold uppercase tracking-wider rounded">
                    Cover Story
                  </span>
                )}
                <span className="text-[10px] font-semibold text-[#6B655D]">
                  {page.post.author_name}
                </span>
              </div>
              <h3
                className="font-bold font-malayalam text-[#111111] leading-snug"
                style={{ fontSize: "max(15px, calc(var(--pw) * 0.038))" }}
              >
                {page.post.title}
              </h3>
            </div>
          )}

          <div
            className={`prose prose-sm flipbook-prose max-w-none font-malayalam text-[#222222] select-text ${
              page.isOpeningText ? "flipbook-dropcap" : ""
            }`}
            dangerouslySetInnerHTML={{ __html: page.htmlBlocks.join("") }}
          />
        </div>

        {/* Footer Page Number */}
        <div
          className="pt-1.5 border-t border-black/10 flex items-center justify-between text-[#6B655D]"
          style={{ fontSize: "max(9px, calc(var(--pw) * 0.02))" }}
        >
          <span className="truncate max-w-[75%]">{page.post.author_name}</span>
          <span className="font-mono font-semibold text-[#111111]">{page.pageNumber}</span>
        </div>
      </div>
    );
  }

  if (page.type === "editorial-blank") {
    return (
      <div className="w-full h-full p-8 flex flex-col items-center justify-center bg-[#FAF7F0] text-center">
        <div className="w-10 h-0.5 bg-black/15 mb-4" />
        <p className="text-[10px] uppercase tracking-[0.25em] text-[#6B655D]">
          {page.issue.title}
        </p>
        <div className="w-10 h-0.5 bg-black/15 mt-4" />
      </div>
    );
  }

  // Back Cover
  return (
    <div className="w-full h-full p-8 sm:p-10 flex flex-col items-center justify-between bg-[#141414] text-white text-center">
      <div className="text-[10px] uppercase tracking-[0.25em] text-white/50">
        Al Irshad Magazine
      </div>

      <div className="space-y-3 max-w-xs">
        <h3 className="text-2xl font-serif font-bold tracking-tight">
          {page.issue.title}
        </h3>
        {formattedDate && (
          <p className="text-xs uppercase tracking-[0.2em] text-white/60">
            {formattedDate}
          </p>
        )}
        <p className="text-xs text-white/65 leading-relaxed pt-2">
          Thank you for reading this edition of Al Irshad.
        </p>
      </div>

      <div className="text-[10px] uppercase tracking-[0.2em] text-white/40">
        alirshad.in
      </div>
    </div>
  );
}
