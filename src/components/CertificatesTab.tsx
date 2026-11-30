"use client";

import React from "react";
import {
  AlertTriangle,
  Building2,
  Clock,
  ExternalLink,
  FileBadge2,
  MapPin,
  Pencil,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Ship,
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

function getValidityBadge(item: CertificateRecord) {
  if (item.effectiveStatus === "SUSPENDED") {
    return {
      label: "Suspended",
      className: "border-red-200 bg-red-50 text-red-700",
    };
  }
  if (item.daysRemaining < 0) {
    return {
      label: `Expired ${Math.abs(item.daysRemaining)}d ago`,
      className: "border-red-200 bg-red-50 text-red-700",
    };
  }
  if (item.daysRemaining <= 60) {
    return {
      label: `${item.daysRemaining}d left`,
      className: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  return {
    label: `${item.daysRemaining}d remaining`,
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  };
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
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-[2px] w-6 rounded-full bg-[#B88628]" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0D4D56]">
              Registry Control
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#062B40] sm:text-[26px]">
            Vessel Certificates &amp; QR Registry
          </h1>
          <p className="mt-1 text-sm text-[#526174]">
            Issue, audit, and monitor classification certificates, IMO numbers,
            and scannable verification QR codes.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#DFE4E8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#101D30] shadow-2xs">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>London HQ · Live Registry</span>
        </div>
      </div>

      {/* Color-Coded Enterprise KPI Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DFE4E8] bg-white p-5 shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#526174]">
                Total Certificates
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-[#062B40] tabular-nums">
                {stats.total}
              </div>
              <div className="mt-2 text-xs font-medium text-[#526174]">
                All vessel classes
              </div>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#062B40] text-[#F2C46D] shadow-xs">
              <FileBadge2 className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#0D4D56]/25 bg-gradient-to-br from-white to-[#EFF7F8] p-5 shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0D4D56]">
                Active Valid
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-[#0D4D56] tabular-nums">
                {stats.valid}
              </div>
              <div className="mt-2 text-xs font-medium text-[#083B43]">
                Verified &amp; current
              </div>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0D4D56] text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#B88628]/35 bg-gradient-to-br from-white to-[#FFFBF2] p-5 shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9A6B16]">
                Expiring (&le; 60d)
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-[#9A6B16] tabular-nums">
                {stats.expiringSoon}
              </div>
              <div className="mt-2 text-xs font-medium text-[#8C6214]">
                Renewal attention window
              </div>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2C46D]/35 text-[#8C6214]">
              <Clock className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-red-200 bg-gradient-to-br from-white to-red-50/45 p-5 shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-red-700">
                Expired / Suspended
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-red-700 tabular-nums">
                {stats.expired + stats.suspended}
              </div>
              <div className="mt-2 text-xs font-medium text-red-600/90">
                Audit or re-issuance needed
              </div>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#DFE4E8] bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitSearch();
          }}
          className="flex flex-1 gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526174]" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by Vessel Name, 7-digit IMO, Certificate No., or Owner..."
              className="w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] py-2.5 pl-10 pr-3.5 text-sm text-[#101D30] placeholder:text-[#64748B] focus:border-[#0D4D56] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-[6px] bg-[#0D4D56] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#083B43]"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2.5 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
          >
            <option value="ALL">All Statuses ({stats.total})</option>
            <option value="VALID">Valid Only ({stats.valid})</option>
            <option value="EXPIRED">Expired ({stats.expired})</option>
            <option value="SUSPENDED">Suspended ({stats.suspended})</option>
          </select>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh records"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#DFE4E8] bg-white text-[#526174] transition-colors hover:border-[#0D4D56] hover:text-[#0D4D56]"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Certificates Data Table */}
      <div className="overflow-hidden rounded-xl border border-[#DFE4E8] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#062B40] font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-slate-200">
                <th className="px-5 py-3.5">Certificate &amp; Class</th>
                <th className="px-5 py-3.5">Vessel &amp; Particulars</th>
                <th className="px-4 py-3.5">IMO Number</th>
                <th className="px-4 py-3.5">Validity Window</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions &amp; QR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F5]">
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-14 text-center text-sm text-[#526174]"
                  >
                    <div className="mx-auto flex max-w-md flex-col items-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#062B40]/5 text-[#062B40]">
                        <FileBadge2 className="h-6 w-6" />
                      </div>
                      <p className="mt-3 text-base font-bold text-[#101D30]">
                        No vessel certificates found
                      </p>
                      <p className="mt-1 text-xs text-[#526174]">
                        Click{" "}
                        <span className="font-semibold text-[#0D4D56]">
                          &ldquo;+ Add Certificate &amp; QR&rdquo;
                        </span>{" "}
                        above to issue your first official record.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const validityBadge = getValidityBadge(item);
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="px-5 py-4 align-top">
                        <span className="inline-flex items-center rounded-[5px] bg-[#062B40] px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-[#F2C46D]">
                          {item.certificateNumber}
                        </span>
                        <div className="mt-2 max-w-[260px] text-xs font-semibold leading-snug text-[#0D4D56]">
                          {item.certificateType}
                        </div>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center gap-2">
                          <Ship className="h-4 w-4 shrink-0 text-[#B88628]" />
                          <span className="font-heading text-sm font-extrabold tracking-tight text-[#101D30]">
                            {item.vesselName}
                          </span>
                        </div>
                        {item.ownerClient && (
                          <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#526174]">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                            <span>{item.ownerClient}</span>
                          </div>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#334155]">
                            <MapPin className="h-3 w-3 text-[#B88628]" />
                            <span>{item.portOfRegistry}</span>
                          </span>
                          {item.grossTonnage && (
                            <span className="rounded border border-[#DFE4E8] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#526174]">
                              GT {item.grossTonnage}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <span className="inline-flex items-center rounded-[5px] border border-[#0D4D56]/25 bg-[#EFF7F8] px-2.5 py-1 font-mono text-xs font-bold text-[#083B43]">
                          {item.imoNumber}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <div className="space-y-1 font-mono text-xs">
                          <div className="text-[11px] text-[#526174]">
                            Issued:{" "}
                            <span className="font-medium text-[#334155]">
                              {item.issueDate}
                            </span>
                          </div>
                          <div className="font-bold text-[#101D30]">
                            Until: {item.validUntil}
                          </div>
                        </div>
                        <span
                          className={`mt-2 inline-flex rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${validityBadge.className}`}
                        >
                          {validityBadge.label}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold ${
                            item.effectiveStatus === "VALID"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : item.effectiveStatus === "EXPIRED"
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : "border-red-200 bg-red-50 text-red-800"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.effectiveStatus === "VALID"
                                ? "bg-emerald-600"
                                : item.effectiveStatus === "EXPIRED"
                                  ? "bg-amber-600"
                                  : "bg-red-600"
                            }`}
                          />
                          <span>{item.effectiveStatus}</span>
                        </span>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenQr(item)}
                            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0D4D56] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#083B43]"
                          >
                            <QrCode className="h-3.5 w-3.5 text-[#F2C46D]" />
                            <span>QR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenEdit(item)}
                            aria-label={`Edit ${item.certificateNumber}`}
                            title="Edit certificate"
                            className="rounded-[6px] border border-[#DFE4E8] bg-white p-1.5 text-[#526174] transition-colors hover:border-[#B88628] hover:text-[#B88628]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <a
                            href={item.qrTargetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Verify ${item.certificateNumber} on Website`}
                            title="Open live verification"
                            className="rounded-[6px] border border-[#DFE4E8] bg-white p-1.5 text-[#526174] transition-colors hover:border-[#0D4D56] hover:text-[#0D4D56]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => onOpenDelete(item)}
                            aria-label={`Delete ${item.certificateNumber}`}
                            title="Delete certificate"
                            className="rounded-[6px] border border-[#DFE4E8] bg-white p-1.5 text-[#526174] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
