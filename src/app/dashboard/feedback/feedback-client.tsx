"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Inbox, CheckCircle2, Circle, Trash2, Loader2, User } from "lucide-react";
import type { Feedback } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function FeedbackClient({ initialFeedbacks }: { initialFeedbacks: Feedback[] }) {
  const router = useRouter();
  const [feedbacks, setFeedbacks] = useState<Feedback[]>(initialFeedbacks);
  const [busyId, setBusyId] = useState<string | null>(null);

  const unreadCount = feedbacks.filter((f) => !f.is_read).length;

  const toggleRead = async (item: Feedback) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/feedback/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_read: !item.is_read }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFeedbacks((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, is_read: !item.is_read } : f))
        );
        router.refresh();
      }
    } catch {
      alert("Network error.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: Feedback) => {
    if (!confirm("Delete this feedback message?")) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/feedback/${item.id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.success) {
        setFeedbacks((prev) => prev.filter((f) => f.id !== item.id));
        router.refresh();
      }
    } catch {
      alert("Network error.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-sans text-primary flex items-center gap-2.5">
            <Inbox className="w-6 h-6 text-accent" />
            <span>Reader Feedback</span>
          </h1>
          <p className="text-xs text-secondary mt-1">
            Messages submitted from the footer Feedback form (also emailed to admin when Resend is configured).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-accent-light text-accent text-xs font-bold">
            {unreadCount} Unread
          </span>
          <span className="px-3 py-1 rounded-full bg-gray-100 text-secondary text-xs font-semibold">
            {feedbacks.length} Total
          </span>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
        {feedbacks.length === 0 ? (
          <div className="py-16 text-center text-xs text-muted">
            No reader feedback received yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {feedbacks.map((item) => (
              <div
                key={item.id}
                className={`p-5 sm:p-6 transition-colors ${
                  item.is_read ? "bg-white" : "bg-accent-light/20"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                        <User className="w-3.5 h-3.5 text-accent" />
                        {item.contact || "Anonymous Reader"}
                      </span>
                      <span className="text-[11px] text-muted">
                        {formatDate(item.created_at)}
                      </span>
                      {!item.is_read && (
                        <span className="px-2 py-0.5 rounded-full bg-accent text-white text-[10px] font-bold uppercase tracking-wider">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-secondary leading-relaxed whitespace-pre-wrap font-malayalam">
                      {item.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleRead(item)}
                      disabled={busyId === item.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-secondary hover:text-primary hover:bg-gray-50 transition-colors disabled:opacity-50"
                      title={item.is_read ? "Mark as unread" : "Mark as read"}
                    >
                      {busyId === item.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : item.is_read ? (
                        <>
                          <Circle className="w-3.5 h-3.5" />
                          <span>Mark Unread</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                          <span>Mark Read</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={busyId === item.id}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50"
                      title="Delete feedback"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
