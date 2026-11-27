import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Folder } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { IMPORTANT_SUBMODULES } from "@/lib/pte-catalog";

export const dynamic = "force-dynamic";

export default async function ImportantModuleFolderPage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { module } = await params;
  const decodedModule = decodeURIComponent(module);
  const subs = IMPORTANT_SUBMODULES.filter(
    (s) => s.module.toLowerCase() === decodedModule.toLowerCase()
  );

  return (
    <div className="px-6 py-8 sm:px-12 sm:py-10">
      <div className="mx-auto max-w-[1060px]">
        <div className="flex items-center gap-4">
          <Link
            href={`/important-questions?tab=${decodedModule.toLowerCase()}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e2e8f0] bg-white text-[#181b3a] hover:bg-slate-50"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-[#181b3a]">
              {decodedModule}
            </h1>
            <p className="text-sm text-[#64748b]">
              Select a category to start studying
            </p>
            <div className="mt-2 h-[3px] w-12 rounded-full bg-[#6366f1]" />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {subs.map((sub) => (
            <Link
              key={sub.slug}
              href={`/important-questions/${encodeURIComponent(sub.module)}/${encodeURIComponent(sub.slug)}`}
              className="flex items-center gap-4 rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#c7d2fe] hover:shadow-md"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#d97706]">
                <Folder className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#181b3a]">
                  {sub.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#64748b]">
                  Folder with interactive practice items
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
