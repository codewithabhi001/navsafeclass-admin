"use client";

import React from "react";
import {
  Search,
  RefreshCw,
  QrCode,
  Pencil,
  ExternalLink,
  Trash2,
} from "lucide-react";
import type { CertificateRecord, CertificateStats } from "@/lib/api";

interface CertificatesTabProps {
  items: CertificateRecord[];
  stats: CertificateStats;
  search: string;
  statusFilter: string;
  onSearchChange: (value: string) => void;
  onSubmitSearch: () => void;
  onStatusFilterChange: (nextStatus: string) => void;
  onRefresh: () => void;
  onOpenQr: (item: CertificateRecord) => void;
  onOpenEdit: (item: CertificateRecord) => void;
  onOpenDelete: (item: CertificateRecord) => void;
}

export function CertificatesTab({
  items,
  stats,
  search,
  statusFilter,
  onSearchChange,
  onSubmitSearch,
  onStatusFilterChange,
  onRefresh,
  onOpenQr,
  onOpenEdit,
  onOpenDelete,
}: CertificatesTabProps) {
  return (
    <div>
      <div>
        <div className="flex items-center gap-2">
          <span className="h-[2px] w-5 rounded-full bg-[#B88628]" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D4D56]">
            Registry Control
          </span>
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#101D30]">
          Vessel Certificates &amp; QR Registry
        </h1>
        <p className="mt-1 text-sm text-[#526174]">
          Issue and manage vessel classification certificates, IMO numbers, and
          scannable verification QR codes.
        </p>
      </div>

      {/* Curated KPI Strip Matching Website Assurance Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#DFE4E8] border-t-2 border-t-[#062B40] bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#526174]">
            Total Certificates
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#101D30]">
            {stats.total}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DFE4E8] border-t-2 border-t-[#0D4D56] bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#526174]">Active Valid</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#0D4D56]">
            {stats.valid}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DFE4E8] border-t-2 border-t-[#B88628] bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#526174]">
            Expiring (&le; 60d)
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#B88628]">
            {stats.expiringSoon}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DFE4E8] border-t-2 border-t-red-600 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#526174]">
            Expired / Suspended
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-red-600">
            {stats.expired + stats.suspended}
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#DFE4E8] bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitSearch();
          }}
          className="flex flex-1 gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526174]" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by Vessel Name, IMO No., Certificate No., or Client..."
              className="w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] py-2 pl-9 pr-3 text-sm text-[#101D30] focus:border-[#0D4D56] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-[6px] bg-[#062B40] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0D4D56]"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="VALID">Valid Only</option>
            <option value="EXPIRED">Expired</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh records"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#DFE4E8] bg-white text-[#526174] transition-colors hover:border-[#0D4D56] hover:text-[#101D30]"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Certificates Table */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-[#DFE4E8] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DFE4E8] bg-[#F8F9FA] font-mono text-[11px] uppercase tracking-wider text-[#526174]">
                <th className="px-4 py-3.5">Certificate</th>
                <th className="px-4 py-3.5">Vessel &amp; Client</th>
                <th className="px-4 py-3.5">IMO</th>
                <th className="px-4 py-3.5">Validity</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions &amp; QR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F7]">
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-[#526174]"
                  >
                    No vessel certificates in database yet. Click{" "}
                    <span className="font-semibold text-[#101D30]">
                      &ldquo;Add Certificate &amp; QR&rdquo;
                    </span>{" "}
                    to issue your first real record.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-[#F8F9FA]">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-mono text-xs font-bold text-[#101D30]">
                        {item.certificateNumber}
                      </div>
                      <div className="mt-0.5 max-w-[220px] text-xs text-[#526174]">
                        {item.certificateType}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-[#101D30]">
                        {item.vesselName}
                      </div>
                      <div className="text-xs text-[#526174]">
                        {item.ownerClient || item.portOfRegistry}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top font-mono text-xs text-[#526174]">
                      {item.imoNumber}
                    </td>
                    <td className="px-4 py-3.5 align-top font-mono text-xs text-[#526174]">
                      <div>{item.issueDate}</div>
                      <div className="font-semibold text-[#101D30]">
                        &rarr; {item.validUntil}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                          item.effectiveStatus === "VALID"
                            ? "bg-emerald-50 text-emerald-700"
                            : item.effectiveStatus === "EXPIRED"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-700"
                        }`}
                      >
                        {item.effectiveStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenQr(item)}
                          className="inline-flex items-center gap-1 rounded-[6px] border border-[#0D4D56]/35 bg-[#0D4D56]/10 px-2.5 py-1.5 text-xs font-semibold text-[#0D4D56] transition-colors hover:bg-[#0D4D56] hover:text-white"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          <span>QR</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEdit(item)}
                          aria-label={`Edit ${item.certificateNumber}`}
                          className="rounded-[6px] border border-[#DFE4E8] p-1.5 text-[#526174] transition-colors hover:border-[#062B40] hover:text-[#101D30]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <a
                          href={item.qrTargetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Verify ${item.certificateNumber} on Website`}
                          className="rounded-[6px] border border-[#DFE4E8] p-1.5 text-[#526174] transition-colors hover:border-[#0D4D56] hover:text-[#0D4D56]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onOpenDelete(item)}
                          aria-label={`Delete ${item.certificateNumber}`}
                          className="rounded-[6px] border border-[#DFE4E8] p-1.5 text-[#526174] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
