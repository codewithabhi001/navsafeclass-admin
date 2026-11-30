"use client";

import React from "react";
import { Inbox, Mail, RefreshCw, Trash2 } from "lucide-react";
import type { InquiryRecord, InquiryStats, InquiryStatus } from "@/lib/api";

interface InquiriesTabProps {
  inquiries: InquiryRecord[];
  inquiryStats: InquiryStats;
  statusFilter: string;
  onStatusFilterChange: (nextStatus: string) => void;
  onRefresh: () => void;
  onInquiryStatusChange: (id: number, nextStatus: InquiryStatus) => void;
  onRequestDelete: (inq: InquiryRecord) => void;
}

export function InquiriesTab({
  inquiries,
  inquiryStats,
  statusFilter,
  onStatusFilterChange,
  onRefresh,
  onInquiryStatusChange,
  onRequestDelete,
}: InquiriesTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-[2px] w-6 rounded-full bg-[#B88628]" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0D4D56]">
              Survey Requests
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#062B40] sm:text-[26px]">
            Survey &amp; Contact Inquiries
          </h1>
          <p className="mt-1 text-sm text-[#526174]">
            Live survey requests submitted from the public website Contact Desk.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter inquiries by status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-[6px] border border-[#DFE4E8] bg-white px-3 py-2.5 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
          >
            <option value="ALL">All Inquiries ({inquiryStats.total})</option>
            <option value="NEW">New ({inquiryStats.newCount})</option>
            <option value="IN_REVIEW">
              In Review ({inquiryStats.inReview})
            </option>
            <option value="RESOLVED">
              Resolved ({inquiryStats.resolved})
            </option>
          </select>
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh inquiries"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#DFE4E8] bg-white text-[#526174] transition-colors hover:border-[#0D4D56] hover:text-[#0D4D56]"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {inquiries.length === 0 ? (
          <div className="rounded-xl border border-[#DFE4E8] bg-white p-14 text-center shadow-xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#062B40]/5 text-[#062B40]">
              <Inbox className="h-6 w-6" />
            </div>
            <p className="mt-3 text-base font-bold text-[#101D30]">
              No inquiries found
            </p>
            <p className="mt-1 text-xs text-[#526174]">
              Submissions from the website Contact form appear here
              automatically.
            </p>
          </div>
        ) : (
          inquiries.map((inq) => {
            const statusStyle =
              inq.status === "NEW"
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : inq.status === "IN_REVIEW"
                  ? "border-[#0D4D56]/30 bg-[#EFF7F8] text-[#083B43]"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800";

            return (
              <div
                key={inq.id}
                className="rounded-xl border border-[#DFE4E8] bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-[5px] bg-[#062B40] px-2.5 py-1 font-mono text-xs font-bold text-[#F2C46D]">
                        {inq.referenceCode}
                      </span>
                      <span className="rounded-[5px] border border-[#0D4D56]/25 bg-[#EFF7F8] px-2.5 py-1 font-mono text-[11px] font-bold text-[#0D4D56]">
                        {inq.deskCity} Desk
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${statusStyle}`}
                      >
                        {inq.status}
                      </span>
                      <span className="font-mono text-xs text-[#526174]">
                        {inq.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-lg font-extrabold tracking-tight text-[#062B40]">
                      {inq.subject}
                    </h3>
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#526174]">
                      <Mail className="h-3.5 w-3.5 text-[#B88628]" />
                      <span>
                        From{" "}
                        <strong className="text-[#101D30]">{inq.name}</strong> (
                        <span className="font-mono text-[#0D4D56]">
                          {inq.email}
                        </span>
                        ){inq.companyOrImo ? ` · ${inq.companyOrImo}` : ""}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${inq.referenceCode}`}
                      value={inq.status}
                      onChange={(e) =>
                        onInquiryStatusChange(
                          inq.id,
                          e.target.value as InquiryStatus
                        )
                      }
                      className="rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-1.5 font-mono text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
                    >
                      <option value="NEW">NEW</option>
                      <option value="IN_REVIEW">IN_REVIEW</option>
                      <option value="RESOLVED">RESOLVED</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(inq)}
                      aria-label={`Delete ${inq.referenceCode}`}
                      className="rounded-[6px] border border-[#DFE4E8] bg-white p-2 text-[#526174] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-4 rounded-lg border border-[#EEF2F5] bg-[#F8F9FA] p-4 text-sm leading-relaxed text-[#334155]">
                  {inq.message}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
