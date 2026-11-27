"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, Star, Upload, CheckCircle2 } from "lucide-react";

export default function WriteReviewPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [name, setName] = useState("");
  const [feedback, setFeedback] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setAvatarFile(f);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAvatarPreview(reader.result);
    };
    reader.readAsDataURL(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("rating", String(rating));
      formData.append("feedback", feedback);
      if (avatarFile) formData.append("avatar", avatarFile);

      const res = await fetch("/api/public/reviews", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit review.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Network error while submitting review.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setRating(5);
    setName("");
    setFeedback("");
    setAvatarFile(null);
    setAvatarPreview(null);
    setSubmitted(false);
    setError("");
  };

  return (
    <div className="flex min-h-screen flex-col items-center bg-[#f8fafc] px-4 py-12">
      <div className="w-full max-w-[600px]">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#64748b] hover:text-[#181b3a]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="rounded-3xl border border-black/[0.03] bg-white p-8 shadow-[0_20px_40px_rgba(0,0,0,0.04),0_1px_3px_rgba(0,0,0,0.05)] sm:p-12">
          {submitted ? (
            <div className="py-10 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ecfdf5] text-[#10b981]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h1 className="mt-5 text-3xl font-extrabold text-[#0f172a]">
                Thank You!
              </h1>
              <p className="mt-2 text-base text-[#64748b]">
                Your review has been saved and helps fellow PTE Core learners.
              </p>
              <div className="mt-8 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="cursor-pointer rounded-xl bg-[#6366f1] px-6 py-3 text-sm font-semibold text-white hover:bg-[#4f46e5]"
                >
                  Write Another
                </button>
                <Link
                  href="/dashboard"
                  className="rounded-xl border border-[#cbd5e1] px-6 py-3 text-sm font-semibold text-[#334155] hover:bg-[#f8fafc]"
                >
                  Return to Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center">
                <h1 className="text-[32px] font-extrabold text-[#0f172a]">
                  Share Your Experience
                </h1>
                <p className="mt-2 text-base text-[#64748b]">
                  Your feedback helps us improve and helps others succeed.
                </p>
              </div>

              {error && (
                <div className="mt-6 rounded-xl bg-[#fef2f2] px-4 py-3 text-sm font-medium text-[#b91c1c]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                <div>
                  <label className="mb-3 block text-sm font-semibold text-[#1e293b]">
                    How would you rate your experience?{" "}
                    <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = (hoverRating || rating) >= star;
                      return (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRating(star)}
                          className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className="h-9 w-9"
                            fill={active ? "#f59e0b" : "#e2e8f0"}
                            stroke={active ? "#f59e0b" : "#e2e8f0"}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1e293b]">
                    Your Name <span className="text-[#ef4444]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full rounded-xl border border-[#cbd5e1] px-4 py-3.5 text-sm outline-none focus:border-[#6366f1]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1e293b]">
                    Your Feedback <span className="text-[#ef4444]">*</span>
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Tell us what you liked..."
                    className="w-full rounded-xl border border-[#cbd5e1] px-4 py-3.5 text-sm outline-none focus:border-[#6366f1]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1e293b]">
                    Profile Image (Optional)
                  </label>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-6 text-center transition hover:border-[#6366f1]"
                  >
                    {avatarPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarPreview}
                        alt="Avatar preview"
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#6366f1] shadow-sm">
                        <Upload className="h-5 w-5" />
                      </div>
                    )}
                    <span className="mt-2 text-sm font-semibold text-[#6366f1]">
                      Click to upload
                    </span>
                    <span className="mt-0.5 text-xs text-[#94a3b8]">
                      JPG, PNG or GIF (max. 2MB)
                    </span>
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-[52px] w-full cursor-pointer rounded-xl bg-[#6366f1] text-base font-semibold text-white shadow-[0_4px_14px_rgba(99,102,241,0.3)] transition hover:bg-[#4f46e5] disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
