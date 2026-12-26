"use client";

import { toJpeg } from "html-to-image";
import { jsPDF } from "jspdf";

const dataUrlCache = new Map<string, string>();

async function toDataUrl(src: string): Promise<string | null> {
  if (!src || src.startsWith("data:") || src.startsWith("blob:")) {
    return src || null;
  }
  if (dataUrlCache.has(src)) {
    return dataUrlCache.get(src)!;
  }

  const fetchAsDataUrl = async (targetUrl: string): Promise<string | null> => {
    const res = await fetch(targetUrl);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  };

  try {
    const isSameOrigin =
      typeof window !== "undefined" &&
      (src.startsWith("/") || src.startsWith(window.location.origin));

    const direct = isSameOrigin
      ? await fetchAsDataUrl(src)
      : await fetchAsDataUrl(`/api/proxy-image?url=${encodeURIComponent(src)}`);

    if (direct) {
      dataUrlCache.set(src, direct);
      return direct;
    }
  } catch {
    // Fall back to direct URL if proxy fails
  }

  return null;
}

async function inlineImagesInNode(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll("img"));
  await Promise.all(
    imgs.map(async (img) => {
      const src = img.getAttribute("src") || "";
      if (!src) return;
      const dataUrl = await toDataUrl(src);
      if (dataUrl) {
        img.setAttribute("src", dataUrl);
      } else {
        img.removeAttribute("src");
      }
    })
  );
}

export async function exportFlipbookNodesToPdf(
  sourceNodes: HTMLElement[],
  filename: string,
  pageWidth: number,
  pageHeight: number,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  if (sourceNodes.length === 0) return;

  const pdf = new jsPDF({
    orientation: pageWidth > pageHeight ? "landscape" : "portrait",
    unit: "px",
    format: [pageWidth, pageHeight],
    hotfixes: ["px_scaling"],
  });

  const sandbox = document.createElement("div");
  sandbox.className = "flipbook-stage";
  sandbox.style.position = "fixed";
  sandbox.style.left = "-99999px";
  sandbox.style.top = "0";
  sandbox.style.width = `${pageWidth}px`;
  sandbox.style.height = `${pageHeight}px`;
  sandbox.style.overflow = "hidden";
  sandbox.style.pointerEvents = "none";
  sandbox.style.zIndex = "-1";
  sandbox.style.setProperty("--pw", `${pageWidth}px`);
  sandbox.style.setProperty("--ph", `${pageHeight}px`);
  document.body.appendChild(sandbox);

  try {
    const total = sourceNodes.length;
    for (let i = 0; i < total; i++) {
      onProgress?.(i + 1, total);

      const clone = sourceNodes[i].cloneNode(true) as HTMLElement;
      clone.style.display = "block";
      clone.style.width = `${pageWidth}px`;
      clone.style.height = `${pageHeight}px`;
      sandbox.innerHTML = "";
      sandbox.appendChild(clone);

      await inlineImagesInNode(clone);

      const imgData = await toJpeg(clone, {
        width: pageWidth,
        height: pageHeight,
        pixelRatio: 1.5,
        quality: 0.88,
        backgroundColor: "#FDFBF7",
      });

      if (i > 0) {
        pdf.addPage([pageWidth, pageHeight], pageWidth > pageHeight ? "landscape" : "portrait");
      }
      pdf.addImage(imgData, "JPEG", 0, 0, pageWidth, pageHeight, undefined, "FAST");
    }

    const safeName = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
    pdf.save(safeName);
  } finally {
    document.body.removeChild(sandbox);
  }
}
