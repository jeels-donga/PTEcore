import React from "react";
import Link from "next/link";
import { FileEdit, ClipboardList, BarChart2 } from "lucide-react";

interface PteHeroBannerProps {
  activeTab: "practice" | "mock" | "analytics";
}

export function PteHeroBanner({ activeTab }: PteHeroBannerProps) {
  return (
    <section className="pte-hero-banner">
      <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div>
          <h1 className="pte-hero-title">
            Practice <span className="text-[#8b5cf6]">Mocks</span>{" "}
            <span className="text-[#0284c7]">Review</span>
          </h1>

          <nav className="pte-hero-nav" aria-label="Test views">
            <Link
              href="/practice-tests"
              className={`pte-nav-item ${activeTab === "practice" ? "active" : ""}`}
            >
              <FileEdit className="h-4 w-4" />
              <span>Practice Tests</span>
            </Link>

            <Link
              href="/mock-tests"
              className={`pte-nav-item ${activeTab === "mock" ? "active" : ""}`}
            >
              <ClipboardList className="h-4 w-4" />
              <span>Mock Tests</span>
            </Link>

            <Link
              href="/results"
              className={`pte-nav-item ${activeTab === "analytics" ? "active" : ""}`}
            >
              <BarChart2 className="h-4 w-4" />
              <span>Analytics</span>
            </Link>
          </nav>
        </div>

        <div className="hidden shrink-0 md:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/hero-illustration.svg"
            alt="Practice and mock test analytics"
            className="h-[175px] w-[250px] object-contain"
          />
        </div>
      </div>
    </section>
  );
}
