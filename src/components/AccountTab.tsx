"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Shield } from "lucide-react";
import type { AdminUser } from "@/lib/api";
import { STRONG_PASSWORD_REGEX } from "@/lib/constants";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AccountTabProps {
  admin: AdminUser | null;
  onSaveAccount: (payload: {
    email?: string;
    name: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<void>;
}

export function AccountTab({ admin, onSaveAccount }: AccountTabProps) {
  const [accountEmail, setAccountEmail] = useState(admin?.email ?? "");
  const [accountName, setAccountName] = useState(admin?.name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    const normalizedEmail = accountEmail.trim().toLowerCase();
    const emailChanged =
      Boolean(admin?.email) && normalizedEmail !== admin?.email.toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setError("Enter a valid administrator login email.");
      return;
    }

    if (accountName.trim().length < 2) {
      setError("Display name must be at least 2 characters.");
      return;
    }

    if (emailChanged && !currentPassword) {
      setError("Enter your current password to change the login email.");
      return;
    }

    if (newPassword.trim()) {
      if (!currentPassword) {
        setError("Enter your current password to set a new password.");
        return;
      }
      if (!STRONG_PASSWORD_REGEX.test(newPassword.trim())) {
        setError(
          "New password must be 8+ characters with uppercase, lowercase, number, and special character."
        );
        return;
      }
      if (newPassword !== confirmPassword) {
        setError("New password and confirmation do not match.");
        return;
      }
    }

    setSaving(true);
    try {
      await onSaveAccount({
        email: emailChanged ? normalizedEmail : undefined,
        name: accountName.trim(),
        currentPassword: currentPassword || undefined,
        newPassword: newPassword.trim() || undefined,
      });
      setAccountEmail(normalizedEmail);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Administrator account updated in database.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update account."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div>
        <div className="flex items-center gap-2.5">
          <span className="h-[2px] w-6 rounded-full bg-[#B88628]" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0D4D56]">
            Access Control
          </span>
        </div>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#062B40] sm:text-[26px]">
          Administrator Account &amp; Security
        </h1>
        <p className="mt-1 text-sm text-[#526174]">
          Manage your London HQ registry profile, login email, and access
          credentials. Changing email or password revokes all prior sessions.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-[#DFE4E8] bg-white shadow-xs lg:col-span-5">
          <div className="border-b-2 border-[#B88628] bg-[#062B40] px-6 py-5 text-white">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F2C46D]/40 bg-[#032233] text-[#F2C46D]">
                <Shield className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">
                  {admin?.name}
                </div>
                <div className="truncate font-mono text-xs text-[#F2C46D]">
                  {admin?.email}
                </div>
              </div>
            </div>
          </div>

          <dl className="space-y-3.5 p-6 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-[#526174]">Authority Role</dt>
              <dd className="rounded bg-[#062B40] px-2.5 py-0.5 font-mono font-bold text-[#F2C46D]">
                {admin?.role}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#526174]">Registered Office</dt>
              <dd className="text-right font-semibold text-[#101D30]">
                13 London Wall, London 5PD, UK
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#526174]">Session Storage</dt>
              <dd className="rounded bg-[#EFF7F8] px-2.5 py-0.5 font-mono font-bold text-[#0D4D56]">
                HttpOnly + Secure + Token Check
              </dd>
            </div>
          </dl>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="overflow-hidden rounded-xl border border-[#DFE4E8] bg-white shadow-xs lg:col-span-7"
        >
          <div className="border-b-2 border-[#B88628] bg-[#062B40] px-6 py-4 text-white">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#F2C46D]">
              CREDENTIAL MANAGEMENT
            </div>
            <div className="mt-0.5 text-sm font-bold">
              Update Profile, Login Email &amp; Password
            </div>
          </div>
          <div className="space-y-4 p-6">
          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
              {message}
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="account-display-name"
                className="block text-xs font-semibold text-[#101D30]"
              >
                Display Name
              </label>
              <input
                id="account-display-name"
                type="text"
                required
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="mt-1.5 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3.5 py-2.5 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="account-login-email"
                className="block text-xs font-semibold text-[#101D30]"
              >
                Administrator Login Email
              </label>
              <input
                id="account-login-email"
                type="email"
                required
                value={accountEmail}
                onChange={(e) => setAccountEmail(e.target.value)}
                className="mt-1.5 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3.5 py-2.5 font-mono text-xs sm:text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#F1F4F7] pt-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-[#101D30]">
                  Security Verification &amp; Password Rotation
                </div>
                <p className="mt-0.5 text-[11px] text-[#526174]">
                  Current password is required to change login email or set a
                  new 8+ char strong password.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D4D56] hover:text-[#083B43]"
              >
                {showPasswords ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                <span>{showPasswords ? "Hide" : "Show"}</span>
              </button>
            </div>

            <div className="mt-3 space-y-3">
              <input
                type={showPasswords ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password (required for email or password change)"
                className="w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3.5 py-2.5 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type={showPasswords ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (optional)"
                  className="w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3.5 py-2.5 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                />
                <input
                  type={showPasswords ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3.5 py-2.5 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-[6px] bg-[#0D4D56] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#083B43] disabled:opacity-60"
            >
              {saving ? "Updating..." : "Save Account Changes"}
            </button>
          </div>
          </div>
        </form>
      </div>
    </div>
  );
}
