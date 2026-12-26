"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Link as LinkIcon } from "lucide-react";

const BYPASS_PATH_PREFIXES = ["/dashboard", "/login", "/signup", "/forgot-password"];

function isEditableTarget(target: EventTarget | null): boolean {
  const el =
    target instanceof Element
      ? target
      : target instanceof Node
        ? target.parentElement
        : null;

  if (!el) return false;

  if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  ) {
    return true;
  }

  return Boolean(el.closest('[contenteditable="true"], input, textarea, select'));
}

export function CopyProtection() {
  const pathname = usePathname();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isBypassed = BYPASS_PATH_PREFIXES.some((prefix) =>
    pathname?.startsWith(prefix)
  );

  useEffect(() => {
    if (isBypassed) return;

    const showToast = (msg: string) => {
      setToastMessage(msg);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setToastMessage(null);
      }, 2600);
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (
        isEditableTarget(e.target) ||
        isEditableTarget(document.activeElement)
      ) {
        return;
      }

      e.preventDefault();
      const url = window.location.href;

      if (e.clipboardData) {
        e.clipboardData.setData("text/plain", url);
      } else if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }

      const isArticle = pathname?.startsWith("/post/");
      showToast(
        isArticle
          ? "Copying content is disabled. Article link copied!"
          : "Copying content is disabled. Link copied!"
      );
    };

    document.addEventListener("copy", handleCopyOrCut, { capture: true });
    document.addEventListener("cut", handleCopyOrCut, { capture: true });

    return () => {
      document.removeEventListener("copy", handleCopyOrCut, { capture: true });
      document.removeEventListener("cut", handleCopyOrCut, { capture: true });
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isBypassed, pathname]);

  if (isBypassed || !toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary text-white text-xs sm:text-sm font-medium shadow-lg pointer-events-none animate-fade-in"
    >
      <LinkIcon className="w-3.5 h-3.5 text-accent-light flex-shrink-0" />
      <span>{toastMessage}</span>
    </div>
  );
}
