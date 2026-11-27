"use client";

import React, { useEffect, useState } from "react";
import { FileText, Clock, Download, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface PredictionItem {
  id: string;
  title: string;
  category: string;
  file_path: string;
  file_size: number;
  is_new: number;
  created_at: string;
}

export function PredictionsClient() {
  const [files, setFiles] = useState<PredictionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/student/predictions");
        if (!res.ok) throw new Error("Failed to fetch prediction files");
        const data = await res.json();
        if (active) setFiles(data.files ?? []);
      } catch {
        if (active) setError("Could not load prediction files. Please refresh.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="px-6 py-8 sm:px-12 sm:py-10">
      <div className="mx-auto max-w-[1060px]">
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <FileText className="h-7 w-7 text-[#6366f1]" />
            <h1 className="text-[24px] font-extrabold text-[#181b3a]">
              Prediction Files
            </h1>
          </div>
          <p className="mt-1.5 text-[14.4px] text-[#64748b]">
            Download the latest prediction files and materials uploaded by your
            instructors.
          </p>
        </header>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-[#e2e8f0] bg-white p-6"
              >
                <div className="flex items-start gap-4">
                  <Skeleton className="h-12 w-12 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-[#f1f5f9] pt-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-9 w-28 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex items-center gap-3 rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-6 text-sm text-[#b91c1c]">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : files.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-12 text-center text-sm text-[#64748b]">
            No prediction files uploaded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {files.map((file) => (
              <article
                key={file.id}
                className="flex flex-col justify-between rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e0e7ff] text-[#4f46e5]">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[16.8px] font-bold leading-snug text-[#1e293b]">
                      {file.title}
                    </h2>
                    <span className="mt-2 inline-block rounded-full bg-[#f1f5f9] px-3 py-0.5 text-xs font-semibold text-[#475569]">
                      {file.category}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#f1f5f9] pt-4">
                  <div className="inline-flex items-center gap-1.5 text-[12.8px] text-[#94a3b8]">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {new Date(file.created_at).toLocaleDateString("en-GB")}
                    </span>
                  </div>

                  <a
                    href={file.file_path}
                    download
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#eff6ff] px-4 py-2 text-sm font-semibold text-[#3b82f6] transition hover:bg-[#dbeafe]"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
