import React, { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/AdminDashboard";
import { NavSafeLogo } from "@/components/NavSafeLogo";
import { RetryConnectionButton } from "@/components/RetryConnectionButton";
import type { AdminUser } from "@/lib/api";

function resolveInternalApiBase(): string {
  const raw = (
    process.env.INTERNAL_API_URL || "http://127.0.0.1:4000/api"
  ).replace(/\/$/, "");
  return raw.endsWith("/api") ? raw : `${raw}/api`;
}

function ConsoleLoadingShell() {
  return (
    <div className="flex min-h-screen bg-[#F8F9FA] text-[#101D30]">
      <aside className="hidden w-64 shrink-0 border-r border-[#0D4D56]/40 bg-[#062B40] lg:sticky lg:top-0 lg:block lg:h-screen">
        <div className="border-b border-white/10 bg-[#032233] px-5 py-5">
          <NavSafeLogo variant="light" subtitle="London Registry · UK HQ" />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="h-16 border-b border-[#DFE4E8] bg-white" />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-7 sm:px-6 lg:px-8">
          <div className="h-28 animate-pulse rounded-2xl border border-[#DFE4E8] bg-white" />
        </main>
      </div>
    </div>
  );
}

function BackendUnavailableFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4 text-[#101D30]">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#DFE4E8] bg-white shadow-xl">
        <div className="h-1 w-full bg-[#B88628]" />
        <div className="p-7">
          <NavSafeLogo variant="dark" subtitle="London Registry · UK HQ" />
          <h1 className="mt-6 text-xl font-bold text-[#101D30]">
            Registry Service Temporarily Unavailable
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#526174]">
            The administration console could not reach the classification
            registry backend. Please retry in a few seconds.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <RetryConnectionButton />
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-[6px] border border-[#DFE4E8] bg-white px-4 py-2.5 text-xs font-semibold text-[#101D30] hover:border-[#0D4D56]"
            >
              Return to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

async function AuthenticatedConsole() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("navsafe_session")?.value;

  if (!sessionToken) {
    redirect("/login");
  }

  let admin: AdminUser | null = null;
  let unauthorized = false;
  let backendError = false;

  try {
    const res = await fetch(`${resolveInternalApiBase()}/auth/me`, {
      method: "GET",
      headers: {
        cookie: `navsafe_session=${sessionToken}`,
        accept: "application/json",
      },
      cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
      unauthorized = true;
    } else if (res.ok) {
      const payload = (await res.json()) as {
        admin?: AdminUser;
        user?: AdminUser;
      } & Partial<AdminUser>;
      const resolved = payload.admin ?? payload.user ?? payload;
      if (resolved && typeof resolved.email === "string") {
        admin = resolved as AdminUser;
      } else {
        unauthorized = true;
      }
    } else {
      backendError = true;
    }
  } catch {
    backendError = true;
  }

  if (unauthorized) {
    redirect("/login?reason=session_expired");
  }

  if (backendError || !admin) {
    return <BackendUnavailableFallback />;
  }

  return <AdminDashboard initialAdmin={admin} />;
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<ConsoleLoadingShell />}>
      <AuthenticatedConsole />
    </Suspense>
  );
}
