"use client";

import React from "react";
import {
  Building2,
  ExternalLink,
  FileBadge2,
  Inbox,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Plus,
  Shield,
  X,
} from "lucide-react";
import { NavSafeLogo } from "@/components/NavSafeLogo";
import type { AdminUser, CertificateStats, InquiryStats } from "@/lib/api";
import { WEBSITE_URL } from "@/lib/api";

export type ActiveTab = "companies" | "certificates" | "inquiries" | "account";

interface AdminSidebarProps {
  admin: AdminUser | null;
  activeTab: ActiveTab;
  companyCount: number;
  certStats: CertificateStats;
  inquiryStats: InquiryStats;
  onSelectTab: (tab: ActiveTab) => void;
  onRequestLogout: () => void;
}

export function AdminSidebar({
  admin,
  activeTab,
  companyCount,
  certStats,
  inquiryStats,
  onSelectTab,
  onRequestLogout,
}: AdminSidebarProps) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#0D4D56]/40 bg-[#062B40] text-white lg:sticky lg:top-0 lg:flex lg:h-screen print:hidden">
      <div className="overflow-y-auto">
        <div className="border-b border-white/10 bg-[#032233] px-5 py-5">
          <NavSafeLogo variant="light" subtitle="London Registry · UK HQ" />
        </div>

        <nav aria-label="Admin sections" className="space-y-1.5 p-3">
          <button
            type="button"
            onClick={() => onSelectTab("companies")}
            className={`relative flex w-full items-center justify-between rounded-[6px] py-2.5 pl-4 pr-3.5 text-left text-xs font-semibold transition-colors ${
              activeTab === "companies"
                ? "bg-[#0D4D56] text-white shadow-xs before:absolute before:inset-y-2 before:left-1 before:w-[3px] before:rounded-full before:bg-[#F2C46D]"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Building2
                className={`h-4 w-4 ${
                  activeTab === "companies" ? "text-[#F2C46D]" : ""
                }`}
              />
              <span>Companies &amp; Clients</span>
            </span>
            <span className="rounded bg-[#032233]/75 px-1.5 py-0.5 font-mono text-[10px] text-[#F2C46D]">
              {companyCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("certificates")}
            className={`relative flex w-full items-center justify-between rounded-[6px] py-2.5 pl-4 pr-3.5 text-left text-xs font-semibold transition-colors ${
              activeTab === "certificates"
                ? "bg-[#0D4D56] text-white shadow-xs before:absolute before:inset-y-2 before:left-1 before:w-[3px] before:rounded-full before:bg-[#F2C46D]"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <FileBadge2
                className={`h-4 w-4 ${
                  activeTab === "certificates" ? "text-[#F2C46D]" : ""
                }`}
              />
              <span>Vessel Certificates</span>
            </span>
            <span className="rounded bg-[#032233]/75 px-1.5 py-0.5 font-mono text-[10px] text-[#F2C46D]">
              {certStats.total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("inquiries")}
            className={`relative flex w-full items-center justify-between rounded-[6px] py-2.5 pl-4 pr-3.5 text-left text-xs font-semibold transition-colors ${
              activeTab === "inquiries"
                ? "bg-[#0D4D56] text-white shadow-xs before:absolute before:inset-y-2 before:left-1 before:w-[3px] before:rounded-full before:bg-[#F2C46D]"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Inbox
                className={`h-4 w-4 ${
                  activeTab === "inquiries" ? "text-[#F2C46D]" : ""
                }`}
              />
              <span>Survey Inquiries</span>
            </span>
            <span className="rounded bg-[#032233]/75 px-1.5 py-0.5 font-mono text-[10px] text-[#F2C46D]">
              {inquiryStats.newCount > 0
                ? `${inquiryStats.newCount} new`
                : inquiryStats.total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("account")}
            className={`relative flex w-full items-center gap-2.5 rounded-[6px] py-2.5 pl-4 pr-3.5 text-left text-xs font-semibold transition-colors ${
              activeTab === "account"
                ? "bg-[#0D4D56] text-white shadow-xs before:absolute before:inset-y-2 before:left-1 before:w-[3px] before:rounded-full before:bg-[#F2C46D]"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Shield
              className={`h-4 w-4 ${
                activeTab === "account" ? "text-[#F2C46D]" : ""
              }`}
            />
            <span>Account &amp; Security</span>
          </button>
        </nav>

        <div className="mx-3 mt-3 border-t border-white/10 pt-4">
          <a
            href={`${WEBSITE_URL}/verification`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-[6px] border border-white/15 bg-[#032233]/75 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-[#F2C46D] hover:text-white"
          >
            <span>Public Verification</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#F2C46D]" />
          </a>
        </div>
      </div>

      {/* Officer Identity Footer */}
      <div className="border-t border-white/10 bg-[#032233]/70 p-4">
        <div className="mb-3">
          <div className="truncate text-xs font-semibold text-white">
            {admin?.name}
          </div>
          <div className="truncate font-mono text-[11px] text-slate-400">
            {admin?.email}
          </div>
        </div>
        <button
          type="button"
          onClick={onRequestLogout}
          className="flex w-full items-center justify-center gap-2 rounded-[6px] border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-red-400/50 hover:bg-red-500/15 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}

interface AdminTopBarProps {
  activeTab: ActiveTab;
  mobileNavOpen: boolean;
  companyCount: number;
  certTotal: number;
  inquiryTotal: number;
  onToggleMobileNav: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenAddCompany: () => void;
  onOpenCreate: () => void;
  onRequestLogout: () => void;
}

export function AdminTopBar({
  activeTab,
  mobileNavOpen,
  companyCount,
  certTotal,
  inquiryTotal,
  onToggleMobileNav,
  onSelectTab,
  onOpenAddCompany,
  onOpenCreate,
  onRequestLogout,
}: AdminTopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#DFE4E8] bg-white/95 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileNav}
            aria-label="Toggle admin menu"
            className="rounded-[6px] border border-[#DFE4E8] p-2 text-[#101D30] lg:hidden"
          >
            {mobileNavOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
          <div className="lg:hidden">
            <NavSafeLogo variant="dark" compact />
          </div>
          <div className="hidden items-center gap-5 text-xs text-[#526174] lg:flex">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#B88628]" />
              <span>13 London Wall, London 5PD, UK</span>
            </div>
            <span className="h-3.5 w-px bg-[#DFE4E8]" aria-hidden="true" />
            <div className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#0D4D56]" />
              <span>info@navsafeclass.com</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`${WEBSITE_URL}/verification`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-xs font-semibold text-[#101D30] hover:border-[#0D4D56] sm:inline-flex lg:hidden"
          >
            <span>Public Verify</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#0D4D56]" />
          </a>

          {activeTab === "companies" && (
            <button
              type="button"
              onClick={onOpenAddCompany}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#062B40] bg-white px-3.5 py-2 text-xs font-semibold text-[#062B40] transition-colors hover:bg-[#F8FAFC] sm:text-sm"
            >
              <Building2 className="h-4 w-4 text-[#B88628]" />
              <span>+ Add Company</span>
            </button>
          )}

          {(activeTab === "certificates" || activeTab === "companies") && (
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0D4D56] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#083B43] sm:text-sm"
            >
              <Plus className="h-4 w-4 text-[#F2C46D]" />
              <span>Add Certificate &amp; QR</span>
            </button>
          )}
        </div>
      </div>

      {mobileNavOpen && (
        <div className="space-y-1 border-t border-[#DFE4E8] bg-white p-3 lg:hidden">
          <button
            type="button"
            onClick={() => onSelectTab("companies")}
            className={`flex w-full items-center justify-between rounded-[6px] px-3 py-2 text-xs font-semibold ${
              activeTab === "companies"
                ? "bg-[#062B40] text-white"
                : "text-[#101D30] hover:bg-[#F8F9FA]"
            }`}
          >
            <span>Companies &amp; Clients</span>
            <span>{companyCount}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("certificates")}
            className={`flex w-full items-center justify-between rounded-[6px] px-3 py-2 text-xs font-semibold ${
              activeTab === "certificates"
                ? "bg-[#062B40] text-white"
                : "text-[#101D30] hover:bg-[#F8F9FA]"
            }`}
          >
            <span>Vessel Certificates</span>
            <span>{certTotal}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("inquiries")}
            className={`flex w-full items-center justify-between rounded-[6px] px-3 py-2 text-xs font-semibold ${
              activeTab === "inquiries"
                ? "bg-[#062B40] text-white"
                : "text-[#101D30] hover:bg-[#F8F9FA]"
            }`}
          >
            <span>Survey Inquiries</span>
            <span>{inquiryTotal}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("account")}
            className={`flex w-full items-center justify-between rounded-[6px] px-3 py-2 text-xs font-semibold ${
              activeTab === "account"
                ? "bg-[#062B40] text-white"
                : "text-[#101D30] hover:bg-[#F8F9FA]"
            }`}
          >
            <span>Account &amp; Security</span>
          </button>
          <button
            type="button"
            onClick={onRequestLogout}
            className="flex w-full items-center gap-2 rounded-[6px] px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </header>
  );
}
