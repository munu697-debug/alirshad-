"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  ListOrdered,
} from "lucide-react";
import {
  DEFAULT_NAV_ORDER,
  type Category,
  type SectionVisibility,
} from "@/lib/types";

const SECTION_META: Array<{
  key: keyof SectionVisibility;
  label: string;
  description: string;
}> = [
  { key: "issues", label: "Issues", description: "Magazine editions & flipbooks" },
  { key: "podcasts", label: "Podcasts", description: "YouTube video podcast episodes" },
  { key: "documentaries", label: "Documentaries", description: "Documentary films & visual stories" },
  { key: "topics", label: "Archive", description: "Curated article playlists" },
  { key: "about", label: "About", description: "About Al Irshad page" },
];

const FIXED_NAV_LABELS: Record<string, string> = {
  home: "Home",
  issues: "Issues",
  podcasts: "Podcasts",
  documentaries: "Documentaries",
  topics: "Archive",
  about: "About",
};

interface SectionVisibilityCardProps {
  initialVisibility: SectionVisibility;
  initialNavOrder: string[];
  categories: Category[];
}

export function SectionVisibilityCard({
  initialVisibility,
  initialNavOrder,
  categories,
}: SectionVisibilityCardProps) {
  const router = useRouter();
  const [visibility, setVisibility] = useState<SectionVisibility>(initialVisibility);
  const [navOrder, setNavOrder] = useState<string[]>(initialNavOrder);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [error, setError] = useState("");

  // Build full normalized order list including all active categories
  const orderedKeys = useMemo(() => {
    const validCategories = categories
      .filter((c) => {
        const s = c.slug.toLowerCase();
        return s !== "podcast" && s !== "podcasts";
      })
      .map((c) => `category:${c.slug.toLowerCase()}`);

    const allKnownKeys = new Set<string>([
      "home",
      "issues",
      "podcasts",
      "documentaries",
      "topics",
      "about",
      ...validCategories,
    ]);

    const result: string[] = [];
    for (const key of navOrder) {
      const normalized = key.toLowerCase();
      if (allKnownKeys.has(normalized) && !result.includes(normalized)) {
        result.push(normalized);
      }
    }
    for (const key of allKnownKeys) {
      if (!result.includes(key)) {
        result.push(key);
      }
    }
    return result;
  }, [navOrder, categories]);

  const getLabelForKey = (key: string): string => {
    if (FIXED_NAV_LABELS[key]) return FIXED_NAV_LABELS[key];
    if (key.startsWith("category:")) {
      const slug = key.slice("category:".length);
      const cat = categories.find((c) => c.slug.toLowerCase() === slug);
      return cat ? cat.name : slug;
    }
    return key;
  };

  const toggleSection = async (key: keyof SectionVisibility) => {
    setError("");
    const nextValue = !visibility[key];
    setBusyKey(key);

    try {
      const res = await fetch("/api/settings/sections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: nextValue }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not update section visibility.");
      } else {
        setVisibility(data.visibility);
        window.dispatchEvent(new Event("sections-changed"));
        router.refresh();
      }
    } catch {
      setError("Network error while saving visibility.");
    } finally {
      setBusyKey(null);
    }
  };

  const persistOrder = async (nextOrder: string[]) => {
    setError("");
    setNavOrder(nextOrder);
    setSavingOrder(true);
    try {
      const res = await fetch("/api/settings/sections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ navOrder: nextOrder }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not save navigation order.");
      } else {
        window.dispatchEvent(new Event("sections-changed"));
        router.refresh();
      }
    } catch {
      setError("Network error while saving order.");
    } finally {
      setSavingOrder(false);
    }
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedKeys.length) return;
    const next = [...orderedKeys];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    persistOrder(next);
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 space-y-8">
      {/* 1. Visibility Toggles */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-primary flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-accent" />
              <span>Public Section Visibility</span>
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              Hide or show sections on the public navigation bar, footer, and pages.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SECTION_META.map(({ key, label, description }) => {
            const isVisible = visibility[key];
            const isBusy = busyKey === key;

            return (
              <div
                key={key}
                className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  isVisible
                    ? "border-gray-100 bg-gray-50/40"
                    : "border-amber-200/70 bg-amber-50/30"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-primary">
                      {label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        isVisible
                          ? "bg-green-50 text-green-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {isVisible ? "Visible" : "Hidden"}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted mt-0.5 truncate">{description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleSection(key)}
                  disabled={isBusy}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors disabled:opacity-50 ${
                    isVisible
                      ? "bg-white border border-gray-200 text-secondary hover:text-amber-700 hover:border-amber-300"
                      : "bg-accent text-white hover:bg-accent-hover"
                  }`}
                  title={isVisible ? `Hide ${label}` : `Show ${label}`}
                >
                  {isBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isVisible ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Show</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Navigation / Page Order */}
      <div className="pt-6 border-t border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-primary flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-accent" />
              <span>Navigation Page Order</span>
              {savingOrder && <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />}
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Set the display order of pages and categories in the top navigation bar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => persistOrder(DEFAULT_NAV_ORDER)}
            disabled={savingOrder}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-secondary hover:text-primary border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {orderedKeys.map((key, index) => {
            const label = getLabelForKey(key);
            const isCategory = key.startsWith("category:");
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-gray-100 bg-gray-50/50"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-accent-light text-accent text-[10px] font-bold flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>
                  <span className="text-xs font-semibold text-primary truncate">
                    {label}
                  </span>
                  {isCategory && (
                    <span className="text-[10px] text-muted uppercase tracking-wider shrink-0">
                      Category
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveItem(index, -1)}
                    disabled={index === 0 || savingOrder}
                    className="p-1 text-secondary hover:text-primary hover:bg-white rounded-lg disabled:opacity-30"
                    title="Move earlier"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(index, 1)}
                    disabled={index === orderedKeys.length - 1 || savingOrder}
                    className="p-1 text-secondary hover:text-primary hover:bg-white rounded-lg disabled:opacity-30"
                    title="Move later"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
