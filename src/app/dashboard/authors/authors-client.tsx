"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, X, User } from "lucide-react";
import type { Author } from "@/lib/types";
import { ImageUploader } from "@/components/image-uploader";

type Form = { id?: string; name: string; photo_url: string; bio: string };
const empty: Form = { name: "", photo_url: "", bio: "" };

const inputCls =
  "w-full px-3 py-2 text-sm font-normal border border-gray-200 rounded-xl focus:outline-none focus:border-accent";

export function AuthorsClient({ authors }: { authors: Author[] }) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(form.id ? `/api/authors/${form.id}` : "/api/authors", {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save author");
      } else {
        setForm(null);
        router.refresh();
      }
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (author: Author) => {
    if (!confirm(`Delete author "${author.name}"? Existing articles will keep their saved author details.`)) return;
    const res = await fetch(`/api/authors/${author.id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
    else alert("Could not delete author.");
  };

  const startEdit = (author: Author) => {
    setError("");
    setForm({
      id: author.id,
      name: author.name,
      photo_url: author.photo_url || "",
      bio: author.bio || "",
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-sans text-primary">Authors &amp; Writers</h1>
          <p className="text-xs text-secondary mt-1">
            Add authors once and reuse them when creating or editing articles.
          </p>
        </div>
        <button
          onClick={() => {
            setError("");
            setForm(empty);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-accent text-white text-xs font-semibold rounded-xl hover:bg-accent-hover shadow-royal"
        >
          <Plus className="w-4 h-4" /> New Author
        </button>
      </div>

      {form && (
        <form onSubmit={save} className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-primary">
              {form.id ? "Edit Author" : "New Author"}
            </h2>
            <button type="button" onClick={() => setForm(null)} className="p-1.5 rounded-lg hover:bg-gray-100">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="space-y-4">
              <label className="text-xs font-semibold text-primary space-y-1.5 block">
                Author Name
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. ഹാഷിർ.കെ"
                  className={inputCls + " font-malayalam"}
                />
              </label>
              <label className="text-xs font-semibold text-primary space-y-1.5 block">
                Author Description / Bio (Optional)
                <textarea
                  rows={4}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Short bio about the author..."
                  className={inputCls + " font-malayalam resize-y"}
                />
              </label>
            </div>
            <div>
              <ImageUploader
                value={form.photo_url}
                onChange={(url) => setForm({ ...form, photo_url: url })}
                label="Author Photo (Optional)"
              />
            </div>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-accent text-white text-xs font-semibold rounded-xl disabled:opacity-60"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Author
          </button>
        </form>
      )}

      <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6">
        {authors.length === 0 ? (
          <div className="text-center py-12 text-secondary">
            <User className="w-10 h-10 mx-auto mb-3 text-gray-300" />
            <p className="text-sm font-semibold text-primary">No authors added yet</p>
            <p className="text-xs text-muted mt-1">
              Click &ldquo;New Author&rdquo; above to add your first writer.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-muted">
                  <th className="py-3 pr-4 font-semibold">Author</th>
                  <th className="py-3 pr-4 font-semibold">Description</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {authors.map((author) => (
                  <tr key={author.id} className="hover:bg-gray-50/60">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        {author.photo_url ? (
                          <img
                            src={author.photo_url}
                            alt={author.name}
                            className="w-9 h-9 rounded-full object-cover border border-gray-200 flex-shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-accent/10 text-accent flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {author.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="font-semibold text-primary font-malayalam">{author.name}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-secondary max-w-md">
                      <p className="line-clamp-2 font-malayalam">{author.bio || "—"}</p>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => startEdit(author)}
                          className="p-2 rounded-lg text-secondary hover:text-accent hover:bg-accent-light/40 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => remove(author)}
                          className="p-2 rounded-lg text-secondary hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
