"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Send, CheckCircle2 } from "lucide-react";
import { DEFAULT_SECTION_VISIBILITY, type Category, type SectionVisibility } from "@/lib/types";

export function Footer() {
  const [contact, setContact] = useState("");
  const [feedback, setFeedback] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [sections, setSections] = useState<SectionVisibility>(DEFAULT_SECTION_VISIBILITY);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => { if (d.categories) setCategories(d.categories); })
      .catch(() => {});

    const fetchSections = () => {
      fetch("/api/settings/sections")
        .then((r) => r.json())
        .then((d) => { if (d.visibility) setSections(d.visibility); })
        .catch(() => {});
    };
    fetchSections();
    window.addEventListener("sections-changed", fetchSections);
    return () => window.removeEventListener("sections-changed", fetchSections);
  }, []);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState("");

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (feedback.trim().length < 3) return;

    setStatus("loading");
    setStatusMessage("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact: contact.trim(),
          message: feedback.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus("success");
        setStatusMessage(data.message || "Thank you for your feedback!");
        setContact("");
        setFeedback("");
      } else {
        setStatus("error");
        setStatusMessage(data.error || "Could not send feedback. Please try again.");
      }
    } catch {
      setStatus("error");
      setStatusMessage("Could not send feedback. Please try again.");
    }
  };

  return (
    <footer className="mt-20 bg-gradient-to-b from-[#553216] to-[#452003] text-[#F3E2D3] border-t border-[#65340B]">
      <div className="max-w-7xl mx-auto px-4 md:px-12 py-12 md:py-16">
        {/* Footer Brand Logo */}
        <div className="mb-10 pb-8 border-b border-[#65340B]/70">
          <Link href="/" className="inline-block">
            <div className="h-11 w-64 opacity-90 hover:opacity-100 transition-opacity flex items-center">
              <img
                src="/images/white-logo.webp"
                alt="Al Irshad"
                className="h-full w-full object-contain object-left"
              />
            </div>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 lg:gap-16 mb-16">
          {/* Column 1: Editorial Links */}
          <div className="flex flex-col w-full border-b md:border-b-0 border-[#65340B]/70 pb-8 md:pb-0">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#E7C3AB] mb-4">
              Explore
            </h3>
            <div className="divide-y divide-[#65340B]/60">
              {sections.podcasts && (
                <Link
                  href="/podcasts"
                  className="py-3.5 text-xs font-bold text-[#FAF2E7] hover:text-white uppercase tracking-[0.15em] transition-all duration-300 group flex items-center"
                >
                  <ArrowRight className="w-3 h-3 text-[#F4B685] opacity-0 -ml-3 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 mr-2" />
                  Podcasts
                </Link>
              )}
              {sections.documentaries && (
                <Link
                  href="/documentaries"
                  className="py-3.5 text-xs font-bold text-[#FAF2E7] hover:text-white uppercase tracking-[0.15em] transition-all duration-300 group flex items-center"
                >
                  <ArrowRight className="w-3 h-3 text-[#F4B685] opacity-0 -ml-3 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 mr-2" />
                  Documentaries
                </Link>
              )}
              <Link
                href="/authors"
                className="py-3.5 text-xs font-bold text-[#FAF2E7] hover:text-white uppercase tracking-[0.15em] transition-all duration-300 group flex items-center"
              >
                <ArrowRight className="w-3 h-3 text-[#F4B685] opacity-0 -ml-3 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 mr-2" />
                Authors
              </Link>
              {sections.about && (
                <Link
                  href="/about"
                  className="py-3.5 text-xs font-bold text-[#FAF2E7] hover:text-white uppercase tracking-[0.15em] transition-all duration-300 group flex items-center"
                >
                  <ArrowRight className="w-3 h-3 text-[#F4B685] opacity-0 -ml-3 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 mr-2" />
                  About Us
                </Link>
              )}
              <Link
                href="/contact"
                className="py-3.5 text-xs font-bold text-[#FAF2E7] hover:text-white uppercase tracking-[0.15em] transition-all duration-300 group flex items-center"
              >
                <ArrowRight className="w-3 h-3 text-[#F4B685] opacity-0 -ml-3 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 mr-2" />
                Contact & Feedback
              </Link>
              <a
                href="https://mail.google.com/mail/?view=cm&to=alirshadwebmonthly@gmail.com&su=Content%20Submission%20Proposal"
                target="_blank"
                rel="noreferrer"
                className="py-3.5 text-xs font-bold text-[#FAF2E7] hover:text-white uppercase tracking-[0.15em] transition-all duration-300 group flex items-center"
              >
                <ArrowRight className="w-3 h-3 text-[#F4B685] opacity-0 -ml-3 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 mr-2" />
                Submit Writing
              </a>
            </div>
          </div>

          {/* Column 2: Categories */}
          <div className="flex flex-col w-full border-b md:border-b-0 border-[#65340B]/70 pb-8 md:pb-0">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#E7C3AB] mb-4">
              Categories
            </h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {categories
                .filter((cat) => {
                  const s = cat.slug.toLowerCase();
                  return s !== "podcast" && s !== "podcasts";
                })
                .map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.slug}`}
                    className="text-xs text-[#E7C3AB]/85 hover:text-white hover:underline transition-colors py-1 uppercase tracking-wider"
                  >
                    {cat.name}
                  </Link>
                ))}
              {sections.issues && (
                <Link
                  href="/issues"
                  className="text-xs text-[#E7C3AB]/85 hover:text-white hover:underline transition-colors py-1 uppercase tracking-wider"
                >
                  Issues
                </Link>
              )}
              {sections.podcasts && (
                <Link
                  href="/podcasts"
                  className="text-xs text-[#E7C3AB]/85 hover:text-white hover:underline transition-colors py-1 uppercase tracking-wider"
                >
                  Podcasts
                </Link>
              )}
              {sections.documentaries && (
                <Link
                  href="/documentaries"
                  className="text-xs text-[#E7C3AB]/85 hover:text-white hover:underline transition-colors py-1 uppercase tracking-wider"
                >
                  Documentaries
                </Link>
              )}
              {sections.topics && (
                <Link
                  href="/topics"
                  className="text-xs text-[#E7C3AB]/85 hover:text-white hover:underline transition-colors py-1 uppercase tracking-wider"
                >
                  Archive
                </Link>
              )}
            </div>
          </div>

          {/* Column 3: Reader Feedback & Community */}
          <div className="flex flex-col">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#E7C3AB] mb-4">
              Feedback
            </h3>
            <p className="text-xs text-[#E7C3AB]/85 leading-relaxed mb-4">
              Share your thoughts, suggestions, or reader feedback with our editorial team.
            </p>

            <form onSubmit={handleFeedback} className="space-y-3">
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Name or email (optional)"
                className="block w-full px-4 py-2.5 bg-[#3B1B02]/70 border border-[#7A4419]/80 rounded-xl text-xs text-white placeholder:text-[#E7C3AB]/55 focus:outline-none focus:border-[#F4B685] focus:bg-[#3B1B02] transition-colors"
              />
              <textarea
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Write your feedback..."
                required
                className="block w-full px-4 py-3 bg-[#3B1B02]/70 border border-[#7A4419]/80 rounded-xl text-xs text-white placeholder:text-[#E7C3AB]/55 focus:outline-none focus:border-[#F4B685] focus:bg-[#3B1B02] transition-colors resize-none leading-relaxed"
              />
              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex-1 min-w-0">
                  {status === "success" && (
                    <p className="text-xs text-green-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{statusMessage}</span>
                    </p>
                  )}
                  {status === "error" && (
                    <p className="text-xs text-red-300">{statusMessage}</p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-accent hover:bg-[#F4B685] hover:text-[#452003] text-white text-xs font-semibold rounded-xl shadow-sm transition-all disabled:opacity-60 shrink-0"
                >
                  <span>{status === "loading" ? "Sending..." : "Send Feedback"}</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            <div className="mt-8 pt-6 border-t border-[#65340B]/70">
              <span className="text-[11px] text-[#E7C3AB]/70 block mb-2 uppercase tracking-wider">Community</span>
              <a
                href="https://chat.whatsapp.com/KfuGEUkyS6E7HiZcClmglW?s=sh&p=a&iam=2"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-xs text-[#F4B685] hover:text-white font-medium transition-colors"
              >
                <span>Join our WhatsApp Group</span>
                <ArrowRight className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom copyright & attribution */}
        <div className="pt-8 border-t border-[#65340B]/70 flex flex-col sm:flex-row justify-between items-center text-xs text-[#E7C3AB]/75 gap-4">
          <p>
            &copy; {new Date().getFullYear()} Al Irshad. All rights reserved.
          </p>
          <div className="flex items-center space-x-6 text-[#E7C3AB]">
            <Link href="/about" className="hover:text-white transition-colors">About</Link>
            <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
            <a href="mailto:info@alirshad.in" className="hover:text-white transition-colors">
              info@alirshad.in
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
