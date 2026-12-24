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

const CONTENT_AREA_WIDTH = 412; // 480 - 34*2 horizontal padding
const CONTENT_AREA_HEIGHT = 515; // 672 - header - footer - vertical padding
const TOC_ITEMS_PER_PAGE = 7;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
      const hasMedia = el.querySelector("img, figure, hr") !== null || el.tagName === "IMG" || el.tagName === "HR";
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

function splitLongTextBlock(
  blockHtml: string,
  measurer: HTMLDivElement,
  maxHeight: number
): string[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(blockHtml, "text/html");
  const el = doc.body.firstElementChild;
  const plainText = (el?.textContent || "").trim();
  if (!plainText) return [blockHtml];

  const words = plainText.split(/\s+/);
  if (words.length <= 1) return [blockHtml];

  const chunks: string[] = [];
  let start = 0;

  while (start < words.length) {
    let low = start + 1;
    let high = words.length;
    let best = start + 1;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const candidate = `<p>${escapeHtml(words.slice(start, mid).join(" "))}</p>`;
      measurer.innerHTML = candidate;
      if (measurer.scrollHeight <= maxHeight) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    chunks.push(`<p>${escapeHtml(words.slice(start, best).join(" "))}</p>`);
    start = best;
  }

  return chunks;
}

function paginateBlocks(
  blocks: string[],
  firstPageAvailableHeight: number
): string[][] {
  if (typeof document === "undefined" || blocks.length === 0) {
    return blocks.length > 0 ? [blocks] : [[]];
  }

  const measurer = document.createElement("div");
  measurer.style.position = "fixed";
  measurer.style.left = "-99999px";
  measurer.style.top = "0";
  measurer.style.visibility = "hidden";
  measurer.style.pointerEvents = "none";
  measurer.style.width = `${CONTENT_AREA_WIDTH}px`;
  measurer.className =
    "prose prose-sm flipbook-prose max-w-none font-malayalam text-[14px] leading-[1.72] text-[#222222]";
  document.body.appendChild(measurer);

  const pages: string[][] = [];
  let currentBlocks: string[] = [];
  let currentMaxHeight = firstPageAvailableHeight;

  const flushPage = () => {
    if (currentBlocks.length > 0) {
      pages.push(currentBlocks);
      currentBlocks = [];
      currentMaxHeight = CONTENT_AREA_HEIGHT;
    }
  };

  try {
    for (const block of blocks) {
      const nextBlocks = [...currentBlocks, block];
      measurer.innerHTML = nextBlocks.join("");

      if (measurer.scrollHeight <= currentMaxHeight) {
        currentBlocks = nextBlocks;
        continue;
      }

      if (currentBlocks.length > 0) {
        flushPage();
        measurer.innerHTML = block;
        if (measurer.scrollHeight <= currentMaxHeight) {
          currentBlocks = [block];
          continue;
        }
      }

      // Single block exceeds page height; split by words
      const subChunks = splitLongTextBlock(block, measurer, currentMaxHeight);
      for (let i = 0; i < subChunks.length; i++) {
        const chunk = subChunks[i];
        const candidate = [...currentBlocks, chunk];
        measurer.innerHTML = candidate.join("");
        if (measurer.scrollHeight <= currentMaxHeight) {
          currentBlocks = candidate;
        } else {
          flushPage();
          currentBlocks = [chunk];
        }
      }
    }

    flushPage();
  } finally {
    document.body.removeChild(measurer);
  }

  return pages.length > 0 ? pages : [[]];
}

function estimateInlineHeaderHeight(post: FlipbookPost): number {
  const titleLines = Math.max(1, Math.ceil(post.title.length / 28));
  const excerptLines = post.excerpt ? Math.min(3, Math.ceil(post.excerpt.length / 55)) : 0;
  return 70 + titleLines * 28 + excerptLines * 20;
}

/**
 * Builds an ordered list of FlipbookPage items from an Issue and its Posts.
 * Ensures Cover -> Masthead -> Table of Contents -> Cover Story & Articles -> Back Cover,
 * with an even total page count so StPageFlip (showCover: true) closes cleanly.
 */
export function buildFlipbookPages(
  issue: FlipbookIssue,
  posts: FlipbookPost[]
): FlipbookPage[] {
  const tocPageCount = Math.max(1, Math.ceil(posts.length / TOC_ITEMS_PER_PAGE));
  const contentStartIndex = 2 + tocPageCount; // 0: Cover, 1: Masthead, 2..: TOC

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
      ? CONTENT_AREA_HEIGHT
      : Math.max(180, CONTENT_AREA_HEIGHT - estimateInlineHeaderHeight(post));

    const chunkedPages = paginateBlocks(blocks, firstPageHeight);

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
    const slice = tocEntries.slice(i * TOC_ITEMS_PER_PAGE, (i + 1) * TOC_ITEMS_PER_PAGE);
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
