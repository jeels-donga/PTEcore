"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Globe, Mail, Lock, Activity, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("student@coreprepx.com");
  const [password, setPassword] = useState("Student@123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }
      router.push(data.redirect || "/dashboard");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left Brand & Preview Column (hidden below 900px) */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#f8fafc] via-[#f5f3ff] to-[#eef2ff] p-12 lg:flex">
        <div>
          <BrandLogo />
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-5xl font-black tracking-tight text-[#181b3a] leading-[1.1]">
            Master PTE.
            <br />
            Achieve <span className="text-[#6366f1]">79+.</span>
          </h1>
          <p className="mt-5 text-base text-[#64748b] leading-relaxed">
            AI-powered practice tests, instant feedback and detailed analytics to
            help you reach your target PTE Core score faster.
          </p>

          <div className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-[#e2e8f0] bg-white/90 px-4 py-3 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef2ff] text-[#6366f1]">
              <Activity className="h-5 w-5" />
            </div>
            <div className="text-sm font-medium text-[#334155]">
              AI Scoring for Speaking, Writing, Reading &amp; Listening
            </div>
          </div>
        </div>

        {/* Tilted Mock Dashboard Card Preview */}
        <div className="pointer-events-none absolute right-8 bottom-12 w-[280px] -rotate-6 rounded-3xl border border-[#e2e8f0] bg-white p-5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-3">
            <span className="text-sm font-bold text-[#181b3a]">Dashboard</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-semibold text-[#6366f1]">
              <Sparkles className="h-3 w-3" /> Live
            </span>
          </div>
          <div className="mt-4 flex flex-col items-center rounded-2xl bg-[#f8fafc] p-4">
            <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full border-[7px] border-[#22c55e] bg-white">
              <span className="text-2xl font-extrabold text-[#181b3a]">72</span>
              <span className="text-[11px] text-[#64748b]">/90</span>
            </div>
          </div>
          <div className="mt-3 rounded-xl border border-[#f1f5f9] p-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#181b3a]">
              <span>Speaking</span>
              <span className="text-[#6366f1]">75 / 90</span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#e2e8f0]">
              <div className="h-full w-4/5 rounded-full bg-[#6366f1]" />
            </div>
          </div>
        </div>

        <p className="text-xs text-[#94a3b8]">
          CorePrep X Independent PTE Core Student Portal
        </p>
      </div>

      {/* Right Auth Form Column */}
      <div className="flex w-full flex-col justify-between px-6 py-8 sm:px-14 lg:w-[540px] lg:shrink-0">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6366f1] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748b]">
            <Globe className="h-4 w-4" />
            <span>English</span>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[440px] py-10">
          <div className="mb-6 lg:hidden">
            <BrandLogo />
          </div>
          <h2 className="text-3xl font-extrabold text-[#181b3a]">Welcome back</h2>
          <p className="mt-2 text-sm text-[#64748b]">
            Sign in to continue your PTE preparation
          </p>

          <div className="mt-4 rounded-xl border border-[#e0e7ff] bg-[#f5f7ff] px-4 py-3 text-xs text-[#4338ca]">
            <strong>Seeded Student Account:</strong>{" "}
            <code className="font-mono">student@coreprepx.com</code> /{" "}
            <code className="font-mono">Student@123</code>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm font-medium text-[#b91c1c]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-sm font-semibold text-[#1e293b]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-[51px] w-full rounded-xl border border-[#e2e8f0] bg-white pr-4 pl-11 text-sm text-[#1e293b] outline-none transition focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-2 block text-sm font-semibold text-[#1e293b]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-[51px] w-full rounded-xl border border-[#e2e8f0] bg-white pr-4 pl-11 text-sm text-[#1e293b] outline-none transition focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/20"
                />
              </div>
              <div className="mt-2 flex justify-end">
                <Link
                  href="/settings"
                  className="text-xs font-semibold text-[#6366f1] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-[53px] w-full cursor-pointer rounded-xl bg-[#6366f1] text-sm font-semibold text-white shadow-sm transition hover:bg-[#4f46e5] disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#64748b]">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#6366f1] hover:underline"
            >
              Register here
            </Link>
          </p>
        </div>

        <div />
      </div>
    </div>
  );
}
