"use client";

import React from "react";
import { RefreshCw, Trash2 } from "lucide-react";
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
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-[2px] w-5 rounded-full bg-[#B88628]" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D4D56]">
              Survey Requests
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#101D30]">
            Survey &amp; Contact Inquiries
          </h1>
          <p className="mt-1 text-sm text-[#526174]">
            Live inquiries submitted from the public website Contact Desk.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter inquiries by status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-[6px] border border-[#DFE4E8] bg-white px-3 py-2 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#DFE4E8] bg-white text-[#526174] transition-colors hover:border-[#0D4D56] hover:text-[#101D30]"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {inquiries.length === 0 ? (
          <div className="rounded-xl border border-[#DFE4E8] bg-white p-12 text-center text-sm text-[#526174] shadow-sm">
            No inquiries received yet. Submissions from the website Contact form
            appear here automatically.
          </div>
        ) : (
          inquiries.map((inq) => (
            <div
              key={inq.id}
              className="overflow-hidden rounded-xl border border-[#DFE4E8] bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div
                className={`h-[3px] w-full ${
                  inq.status === "NEW"
                    ? "bg-[#B88628]"
                    : inq.status === "IN_REVIEW"
                      ? "bg-[#0D4D56]"
                      : "bg-emerald-600"
                }`}
              />
              <div className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#062B40] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#F2C46D]">
                        {inq.referenceCode}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#0D4D56]">
                        {inq.deskCity} Desk
                      </span>
                      <span className="text-xs text-[#526174]">
                        {inq.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#101D30]">
                      {inq.subject}
                    </h3>
                    <p className="text-xs text-[#526174]">
                      From <span className="font-semibold">{inq.name}</span> (
                      {inq.email})
                      {inq.companyOrImo ? ` · ${inq.companyOrImo}` : ""}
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
                      className="rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
                    >
                      <option value="NEW">NEW</option>
                      <option value="IN_REVIEW">IN_REVIEW</option>
                      <option value="RESOLVED">RESOLVED</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(inq)}
                      aria-label={`Delete ${inq.referenceCode}`}
                      className="rounded-[6px] border border-[#DFE4E8] p-1.5 text-[#526174] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-4 rounded-lg border border-[#F1F4F7] bg-[#F8F9FA] p-4 text-sm leading-relaxed text-[#526174]">
                  {inq.message}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
