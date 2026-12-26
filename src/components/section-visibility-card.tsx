"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, SlidersHorizontal } from "lucide-react";
import type { SectionVisibility } from "@/lib/types";

const SECTION_META: Array<{
  key: keyof SectionVisibility;
  label: string;
  description: string;
}> = [
  { key: "issues", label: "Issues", description: "Magazine editions & flipbooks" },
  { key: "podcasts", label: "Podcasts", description: "YouTube video podcast episodes" },
  { key: "documentaries", label: "Documentaries", description: "Documentary films & visual stories" },
  { key: "topics", label: "Topics (Playlists)", description: "Curated article playlists from Archive" },
  { key: "about", label: "About", description: "About Al Irshad page" },
];

export function SectionVisibilityCard({
  initialVisibility,
}: {
  initialVisibility: SectionVisibility;
}) {
  const router = useRouter();
  const [visibility, setVisibility] = useState<SectionVisibility>(initialVisibility);
  const [busyKey, setBusyKey] = useState<keyof SectionVisibility | null>(null);
  const [error, setError] = useState("");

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

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6">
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
  );
}
