export interface FlipbookIssue {
  id: string;
  title: string;
  slug: string;
  cover_image: string;
  edition_label?: string;
  description?: string;
  published_date?: string;
}

export interface FlipbookPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image: string;
  author_name: string;
  category_name?: string;
  is_cover_story?: boolean;
  read_time: string;
  published_at: string;
}

export interface TocEntry {
  postId: string;
  title: string;
  authorName: string;
  categoryName: string;
  isCoverStory: boolean;
  featuredImage: string;
  pageNumber: number;
  pageIndex: number;
}

export type FlipbookPage =
  | { type: "cover"; pageIndex: number; issue: FlipbookIssue }
  | { type: "masthead"; pageIndex: number; issue: FlipbookIssue }
  | {
      type: "toc";
      pageIndex: number;
      pageNumber: number;
      issue: FlipbookIssue;
      entries: TocEntry[];
      tocPartIndex: number;
      tocTotalParts: number;
    }
  | {
      type: "article-hero";
      pageIndex: number;
      pageNumber: number;
      issue: FlipbookIssue;
      post: FlipbookPost;
    }
  | {
      type: "article-content";
      pageIndex: number;
      pageNumber: number;
      issue: FlipbookIssue;
      post: FlipbookPost;
      htmlBlocks: string[];
      isOpeningText: boolean;
      showInlineHeader: boolean;
    }
  | { type: "editorial-blank"; pageIndex: number; pageNumber: number; issue: FlipbookIssue }
  | { type: "back-cover"; pageIndex: number; issue: FlipbookIssue };

export const FLIPBOOK_PAGE_WIDTH = 480;
export const FLIPBOOK_PAGE_HEIGHT = 672; // 1 : 1.4 portrait ratio

const TOC_ITEMS_PER_PAGE = 7;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getContentBoxMetrics(pw: number, ph: number) {
  const contentWidth = Math.max(180, Math.floor(pw * 0.86));
  const verticalPadding = pw * 0.055 + pw * 0.05;
  const headerHeight = Math.max(12, pw * 0.019 * 1.4) + 18;
  const footerHeight = Math.max(13, pw * 0.02 * 1.4) + 10;
  const safetyMargin = 14;
  const contentHeight = Math.max(
    140,
    Math.floor(ph - verticalPadding - headerHeight - footerHeight - safetyMargin)
  );
  return { contentWidth, contentHeight };
}

function parseHtmlBlocks(html: string): string[] {
  if (typeof window === "undefined") return html ? [html] : [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(html || "", "text/html");
  const blocks: string[] = [];

  doc.body.childNodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      const text = el.textContent?.trim() || "";
      const hasMedia =
        el.querySelector("img, figure, hr") !== null ||
        el.tagName === "IMG" ||
        el.tagName === "HR";
      if (text.length > 0 || hasMedia) {
        blocks.push(el.outerHTML);
      }
    } else if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim() || "";
      if (text.length > 0) {
        blocks.push(`<p>${escapeHtml(text)}</p>`);
      }
    }
  });

  return blocks;
}

function isHeadingBlock(blockHtml: string): boolean {
  return /^<h[1-6]\b/i.test(blockHtml.trim());
}

function getSplittableParagraphWords(blockHtml: string): string[] | null {
  if (typeof window === "undefined") return null;
  const parser = new DOMParser();
  const doc = parser.parseFromString(blockHtml, "text/html");
  const el = doc.body.firstElementChild;
  if (!el || el.tagName !== "P") return null;
  if (el.querySelector("img, figure, table, video, iframe")) return null;
  const plainText = (el.textContent || "").trim();
  if (!plainText) return null;
  const words = plainText.split(/\s+/);
  return words.length > 1 ? words : null;
}

function paginateBlocks(
  blocks: string[],
  firstPageAvailableHeight: number,
  pw: number,
  ph: number
): string[][] {
  if (typeof document === "undefined" || blocks.length === 0) {
    return blocks.length > 0 ? [blocks] : [[]];
  }

  const { contentWidth, contentHeight } = getContentBoxMetrics(pw, ph);

  const measurer = document.createElement("div");
  measurer.style.position = "fixed";
  measurer.style.left = "-99999px";
  measurer.style.top = "0";
  measurer.style.visibility = "hidden";
  measurer.style.pointerEvents = "none";
  measurer.style.width = `${contentWidth}px`;
  measurer.style.setProperty("--pw", `${pw}px`);
  measurer.style.setProperty("--ph", `${ph}px`);
  measurer.className =
    "prose prose-sm flipbook-prose flipbook-dropcap max-w-none font-malayalam text-[#222222]";
  document.body.appendChild(measurer);

  const pages: string[][] = [];
  let currentBlocks: string[] = [];
  let currentMaxHeight = firstPageAvailableHeight;

  const flushPage = () => {
    if (currentBlocks.length > 0) {
      pages.push(currentBlocks);
      currentBlocks = [];
      currentMaxHeight = contentHeight;
      measurer.classList.remove("flipbook-dropcap");
    }
  };

  try {
    const queue = [...blocks];

    while (queue.length > 0) {
      const block = queue.shift()!;
      const nextBlocks = [...currentBlocks, block];
      measurer.innerHTML = nextBlocks.join("");

      if (measurer.scrollHeight <= currentMaxHeight) {
        currentBlocks = nextBlocks;
        continue;
      }

      // Check if block is a splittable <p> that can partially fill the current page
      const words = getSplittableParagraphWords(block);
      const isContinuation = block.includes('class="flipbook-continued"');

      if (words && currentBlocks.length > 0) {
        measurer.innerHTML = currentBlocks.join("");
        const usedHeight = measurer.scrollHeight;
        const remainingHeight = currentMaxHeight - usedHeight;

        if (remainingHeight >= 52) {
          let low = 1;
          let high = words.length;
          let best = 0;

          while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            const cls = isContinuation ? ' class="flipbook-continued"' : "";
            const candidate = `<p${cls}>${escapeHtml(words.slice(0, mid).join(" "))}</p>`;
            measurer.innerHTML = [...currentBlocks, candidate].join("");
            if (measurer.scrollHeight <= currentMaxHeight) {
              best = mid;
              low = mid + 1;
            } else {
              high = mid - 1;
            }
          }

          // Only split onto current page if at least 4 words fit cleanly
          if (best >= 4 && best < words.length) {
            const cls = isContinuation ? ' class="flipbook-continued"' : "";
            const headPart = `<p${cls}>${escapeHtml(words.slice(0, best).join(" "))}</p>`;
            const tailPart = `<p class="flipbook-continued">${escapeHtml(words.slice(best).join(" "))}</p>`;
            currentBlocks = [...currentBlocks, headPart];
            flushPage();
            queue.unshift(tailPart);
            continue;
          }
        }
      }

      // Cannot fit in remaining space on current page: flush current page first
      if (currentBlocks.length > 0) {
        // Avoid leaving an orphaned heading at the bottom of a page
        const lastBlock = currentBlocks[currentBlocks.length - 1];
        if (isHeadingBlock(lastBlock) && currentBlocks.length > 1) {
          currentBlocks.pop();
          flushPage();
          queue.unshift(lastBlock, block);
          continue;
        }

        flushPage();
        measurer.innerHTML = block;
        if (measurer.scrollHeight <= currentMaxHeight) {
          currentBlocks = [block];
          continue;
        }
      }

      // Single block exceeds an entire empty page; split across pages
      if (words) {
        let low = 1;
        let high = words.length;
        let best = 1;

        while (low <= high) {
          const mid = Math.floor((low + high) / 2);
          const cls = isContinuation ? ' class="flipbook-continued"' : "";
          const candidate = `<p${cls}>${escapeHtml(words.slice(0, mid).join(" "))}</p>`;
          measurer.innerHTML = candidate;
          if (measurer.scrollHeight <= currentMaxHeight) {
            best = mid;
            low = mid + 1;
          } else {
            high = mid - 1;
          }
        }

        const cls = isContinuation ? ' class="flipbook-continued"' : "";
        const headPart = `<p${cls}>${escapeHtml(words.slice(0, best).join(" "))}</p>`;
        currentBlocks = [headPart];
        if (best < words.length) {
          const tailPart = `<p class="flipbook-continued">${escapeHtml(words.slice(best).join(" "))}</p>`;
          flushPage();
          queue.unshift(tailPart);
        }
      } else {
        // Non-splittable oversized block (e.g., image/blockquote)
        currentBlocks = [block];
        flushPage();
      }
    }

    flushPage();
  } finally {
    document.body.removeChild(measurer);
  }

  return pages.length > 0 ? pages : [[]];
}

function estimateInlineHeaderHeight(post: FlipbookPost, pw: number): number {
  const titleFontSize = Math.max(15, pw * 0.038);
  const charsPerLine = Math.max(18, Math.floor((pw * 0.86) / (titleFontSize * 0.72)));
  const titleLines = Math.max(1, Math.ceil(post.title.length / charsPerLine));
  return 44 + titleLines * Math.ceil(titleFontSize * 1.4);
}

/**
 * Builds an ordered list of FlipbookPage items from an Issue and its Posts.
 * Paginates dynamically for the given pageWidth and pageHeight so desktop and mobile
 * both fill pages cleanly without clipping or excessive whitespace.
 * Ensures an even total page count so StPageFlip (showCover: true) closes cleanly.
 */
export function buildFlipbookPages(
  issue: FlipbookIssue,
  posts: FlipbookPost[],
  pageWidth = FLIPBOOK_PAGE_WIDTH,
  pageHeight = FLIPBOOK_PAGE_HEIGHT
): FlipbookPage[] {
  const tocItemsPerPage = pageHeight < 540 ? 5 : TOC_ITEMS_PER_PAGE;
  const tocPageCount = Math.max(1, Math.ceil(posts.length / tocItemsPerPage));
  const contentStartIndex = 2 + tocPageCount; // 0: Cover, 1: Masthead, 2..: TOC

  const { contentHeight } = getContentBoxMetrics(pageWidth, pageHeight);

  const articlePagesBuffer: Array<
    | Omit<Extract<FlipbookPage, { type: "article-hero" }>, "pageIndex" | "pageNumber">
    | Omit<Extract<FlipbookPage, { type: "article-content" }>, "pageIndex" | "pageNumber">
  > = [];
  const tocEntries: TocEntry[] = [];

  for (const post of posts) {
    const postStartPageIndex = contentStartIndex + articlePagesBuffer.length;
    tocEntries.push({
      postId: post.id,
      title: post.title,
      authorName: post.author_name,
      categoryName: post.category_name || "Article",
      isCoverStory: Boolean(post.is_cover_story),
      featuredImage: post.featured_image,
      pageNumber: postStartPageIndex + 1,
      pageIndex: postStartPageIndex,
    });

    const hasHeroImage = Boolean(post.featured_image?.trim());
    if (hasHeroImage) {
      articlePagesBuffer.push({
        type: "article-hero",
        issue,
        post,
      });
    }

    const blocks = parseHtmlBlocks(post.content);
    const firstPageHeight = hasHeroImage
      ? contentHeight
      : Math.max(120, contentHeight - estimateInlineHeaderHeight(post, pageWidth));

    const chunkedPages = paginateBlocks(blocks, firstPageHeight, pageWidth, pageHeight);

    chunkedPages.forEach((htmlBlocks, idx) => {
      articlePagesBuffer.push({
        type: "article-content",
        issue,
        post,
        htmlBlocks,
        isOpeningText: idx === 0,
        showInlineHeader: !hasHeroImage && idx === 0,
      });
    });
  }

  const pages: FlipbookPage[] = [
    { type: "cover", pageIndex: 0, issue },
    { type: "masthead", pageIndex: 1, issue },
  ];

  for (let i = 0; i < tocPageCount; i++) {
    const slice = tocEntries.slice(i * tocItemsPerPage, (i + 1) * tocItemsPerPage);
    const pageIndex = pages.length;
    pages.push({
      type: "toc",
      pageIndex,
      pageNumber: pageIndex + 1,
      issue,
      entries: slice,
      tocPartIndex: i,
      tocTotalParts: tocPageCount,
    });
  }

  for (const item of articlePagesBuffer) {
    const pageIndex = pages.length;
    pages.push({
      ...item,
      pageIndex,
      pageNumber: pageIndex + 1,
    });
  }

  // Ensure total pages including back-cover is even so showCover closes as a single back cover
  if (pages.length % 2 === 0) {
    const pageIndex = pages.length;
    pages.push({
      type: "editorial-blank",
      pageIndex,
      pageNumber: pageIndex + 1,
      issue,
    });
  }

  pages.push({
    type: "back-cover",
    pageIndex: pages.length,
    issue,
  });

  return pages;
}
