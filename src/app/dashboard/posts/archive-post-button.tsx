"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Loader2 } from "lucide-react";
import type { Post } from "@/lib/types";

interface ArchivePostButtonProps {
  id: string;
  title: string;
  status: Post["status"];
}

export function ArchivePostButton({ id, title, status }: ArchivePostButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const isArchived = status === "archived";

  const toggleArchive = async () => {
    const nextStatus: Post["status"] = isArchived ? "published" : "archived";
    const promptMsg = isArchived
      ? `Restore "${title}" to Published?`
      : `Archive "${title}"? It will be hidden from the public site.`;

    if (!confirm(promptMsg)) return;

    setBusy(true);
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        alert(data.error || "Could not update article status.");
      } else {
        router.refresh();
      }
    } catch {
      alert("Network error.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleArchive}
      disabled={busy}
      title={isArchived ? "Restore to Published" : "Archive article"}
      className={`p-1.5 rounded-lg transition-colors disabled:opacity-50 ${
        isArchived
          ? "text-emerald-700 hover:bg-emerald-50"
          : "text-amber-700 hover:bg-amber-50"
      }`}
    >
      {busy ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : isArchived ? (
        <ArchiveRestore className="w-3.5 h-3.5" />
      ) : (
        <Archive className="w-3.5 h-3.5" />
      )}
    </button>
  );
}
