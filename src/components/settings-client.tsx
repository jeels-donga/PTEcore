"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Camera, Lock, UserCheck, CheckCircle2, AlertCircle } from "lucide-react";

interface SettingsUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export function SettingsClient({ initialUser }: { initialUser: SettingsUser }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initialUser.name);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    initialUser.avatarUrl
  );
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setAvatarFile(f);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarPreview(reader.result);
      }
    };
    reader.readAsDataURL(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    if (newPassword && newPassword !== confirmPassword) {
      setStatus({ type: "err", text: "New passwords do not match." });
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      if (currentPassword) formData.append("currentPassword", currentPassword);
      if (newPassword) formData.append("newPassword", newPassword);
      if (avatarFile) formData.append("avatar", avatarFile);

      const res = await fetch("/api/student/settings", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: "err", text: data.error || "Update failed." });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setStatus({ type: "ok", text: "Account settings saved successfully." });
      router.refresh();
    } catch {
      setStatus({ type: "err", text: "Network error while saving settings." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-6 py-8 sm:px-12 sm:py-10">
      <div className="mx-auto max-w-[800px]">
        <header className="mb-6">
          <h1 className="text-[24px] font-extrabold text-[#181b3a]">
            Account Settings
          </h1>
          <p className="mt-1 text-sm text-[#64748b]">
            Update your profile information and manage your password
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white"
        >
          {/* Profile Information */}
          <div className="border-b border-[#e2e8f0] p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-2 text-base font-bold text-[#181b3a]">
              <UserCheck className="h-5 w-5 text-[#6366f1]" />
              <h2>Profile Information</h2>
            </div>

            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="group relative flex h-[100px] w-[100px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-[#cbd5e1] bg-[#f1f5f9]"
              >
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarPreview}
                    alt={name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-7 w-7 text-[#64748b]" />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/40 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
                  Change
                </div>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />

              <div className="flex-1 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#1e293b]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-[43px] w-full rounded-xl border border-[#e2e8f0] px-4 text-sm text-[#1e293b] outline-none focus:border-[#6366f1]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#1e293b]">
                    Email Address (Cannot be changed)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={initialUser.email}
                    className="h-[43px] w-full cursor-not-allowed rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 text-sm text-[#94a3b8]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Change Password */}
          <div className="p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-2 text-base font-bold text-[#181b3a]">
              <Lock className="h-5 w-5 text-[#6366f1]" />
              <h2>Change Password</h2>
            </div>

            <div className="max-w-[400px] space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#1e293b]">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Leave blank to keep current"
                  className="h-[43px] w-full rounded-xl border border-[#e2e8f0] px-4 text-sm outline-none focus:border-[#6366f1]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#1e293b]">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="h-[43px] w-full rounded-xl border border-[#e2e8f0] px-4 text-sm outline-none focus:border-[#6366f1]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#1e293b]">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="h-[43px] w-full rounded-xl border border-[#e2e8f0] px-4 text-sm outline-none focus:border-[#6366f1]"
                />
              </div>
            </div>

            {status && (
              <div
                className={`mt-5 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
                  status.type === "ok"
                    ? "bg-[#ecfdf5] text-[#047857]"
                    : "bg-[#fef2f2] text-[#b91c1c]"
                }`}
              >
                {status.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <span>{status.text}</span>
              </div>
            )}
          </div>

          {/* Card Footer */}
          <div className="flex justify-end border-t border-[#e2e8f0] bg-[#f8fafc]/60 px-6 py-4 sm:px-8">
            <button
              type="submit"
              disabled={saving}
              style={{
                backgroundImage: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              }}
              className="h-[43px] cursor-pointer rounded-xl px-8 text-[15.2px] font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
