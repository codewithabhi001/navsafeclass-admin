"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  MapPin,
} from "lucide-react";
import { NavSafeLogo } from "@/components/NavSafeLogo";
import { loginAdmin, WEBSITE_URL } from "@/lib/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function LoginFormPanel() {
  const searchParams = useSearchParams();
  const expiredReason = searchParams.get("reason") === "session_expired";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const validate = () => {
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = "Administrator email is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length < 6) {
      errors.password = "Password must be at least 6 characters.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      await loginAdmin(email.trim(), password);
      window.location.replace("/");
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "Authentication failed. Please verify your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#DFE4E8] bg-white shadow-sm">
      <div className="h-1 w-full bg-[#B88628]" />
      <div className="p-7 sm:p-9">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0D4D56]">
          <ShieldCheck className="h-4 w-4 text-[#B88628]" />
          <span>Authorized Access Only</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#101D30]">
          Admin Registry Sign In
        </h1>
        <p className="mt-1.5 text-sm text-[#526174]">
          Enter your London HQ registry credentials to manage fleet certificates
          and survey inquiries.
        </p>

        {expiredReason && !serverError && (
          <div
            role="status"
            className="mt-5 rounded-[6px] border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800"
          >
            Your administrator session expired or was signed out. Sign in again
            to continue.
          </div>
        )}

        {serverError && (
          <div
            role="alert"
            className="mt-5 rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold uppercase tracking-wider text-[#101D30]"
            >
              Administrator Email
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526174]" />
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      email: undefined,
                    }));
                  }
                }}
                placeholder="Enter administrator email"
                aria-invalid={Boolean(fieldErrors.email)}
                className={`w-full rounded-[6px] border bg-[#F8F9FA] py-3 pl-10 pr-3.5 text-sm text-[#101D30] focus:bg-white focus:outline-none ${
                  fieldErrors.email
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-wider text-[#101D30]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526174]" />
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }
                }}
                placeholder="Enter password"
                aria-invalid={Boolean(fieldErrors.password)}
                className={`w-full rounded-[6px] border bg-[#F8F9FA] py-3 pl-10 pr-10 text-sm text-[#101D30] focus:bg-white focus:outline-none ${
                  fieldErrors.password
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#526174] hover:text-[#101D30]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0D4D56] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#083B43] disabled:opacity-60"
          >
            <span>{loading ? "Signing In..." : "Sign In to Registry"}</span>
            <ArrowRight className="h-4 w-4 text-[#F2C46D]" />
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#032233] lg:grid lg:grid-cols-12">
      {/* Left Maritime Image Backdrop Panel */}
      <div className="relative hidden overflow-hidden bg-[#062B40] text-white lg:col-span-7 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image
          src="/images/hero-vessel-ocean.jpg"
          alt="Deep-sea vessel operating under NavSafe Classification & Survey standards"
          fill
          preload
          className="object-cover object-[70%_center] opacity-85"
          sizes="60vw"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(108deg, #062B40 0%, #062B40 34%, rgba(6, 43, 64, 0.90) 56%, rgba(6, 43, 64, 0.48) 78%, rgba(6, 43, 64, 0.25) 100%)",
          }}
          aria-hidden="true"
        />

        <div className="relative z-10">
          <NavSafeLogo variant="light" subtitle="Classification & Survey" />
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-3.5 flex items-center gap-3">
            <span className="h-[2px] w-7 rounded-full bg-[#F2C46D]" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-200">
              Statutory Registry Console
            </span>
          </div>
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Vessel Classification &amp; Statutory Certificate Administration
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-200">
            Authorized registry console for issuing ship classification
            certificates, tracking IMO validity windows, and generating
            verifiable QR verification records.
          </p>
        </div>

        <div className="relative z-20 flex items-center justify-between border-t border-white/15 pb-3 pt-6 text-xs text-slate-200">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#F2C46D]" />
            <span>13 London Wall, London 5PD, UK</span>
          </div>
          <span className="font-mono text-[11px] text-slate-300">
            ISO/IEC 17020 Aligned
          </span>
        </div>

        {/* Subtle Curved Teal & Gold Contour Accent Matching Main Website */}
        <svg
          viewBox="0 0 1200 72"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 w-full"
        >
          <path
            d="M0,18 Q320,66 640,56 T1200,22 L1200,72 L0,72 Z"
            fill="#0D4D56"
            fillOpacity="0.65"
          />
          <path
            d="M0,44 Q360,72 680,62 T1200,36"
            fill="none"
            stroke="#F2C46D"
            strokeWidth="2"
            strokeOpacity="0.8"
          />
        </svg>
      </div>

      {/* Right Sign-In Form Panel */}
      <div className="relative flex min-h-screen flex-col justify-between bg-[#F8F9FA] px-5 py-8 sm:px-10 lg:col-span-5 lg:px-12 lg:py-12">
        <div className="relative mb-8 overflow-hidden rounded-2xl bg-[#062B40] p-5 text-white lg:hidden">
          <Image
            src="/images/hero-vessel-ocean.jpg"
            alt="NavSafe vessel at sea"
            fill
            preload
            className="object-cover opacity-40"
            sizes="100vw"
          />
          <div
            className="absolute inset-0 bg-[#062B40]/70"
            aria-hidden="true"
          />
          <div className="relative z-10">
            <NavSafeLogo variant="light" subtitle="Registry Admin · London HQ" />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
          <Suspense
            fallback={
              <div className="rounded-2xl border border-[#DFE4E8] bg-white p-8 font-mono text-xs text-[#526174]">
                Loading sign-in form...
              </div>
            }
          >
            <LoginFormPanel />
          </Suspense>

          <div className="mt-6 text-center text-xs text-[#526174]">
            <a
              href={`${WEBSITE_URL}/verification`}
              className="font-semibold text-[#101D30] transition-colors hover:text-[#0D4D56] hover:underline"
            >
              Open Public Vessel Verification &rarr;
            </a>
          </div>
        </div>

        <footer className="mt-8 text-center text-xs text-[#526174]">
          &copy; 2026 NavSafe Classification &amp; Survey · 13 London Wall,
          London 5PD, UK · Email: info@navsafeclass.com
        </footer>
      </div>
    </div>
  );
}
