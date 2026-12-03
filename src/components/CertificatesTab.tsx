"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Clock,
  ExternalLink,
  FileBadge2,
  Filter,
  LayoutList,
  MapPin,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Ship,
  Trash2,
  X,
} from "lucide-react";
import type {
  CertificatePayload,
  CertificateRecord,
  CertificateStats,
} from "@/lib/api";
import { getTemplateByTitle } from "@/lib/constants";

type RegistryViewMode = "table" | "vessel" | "company";

const UNASSIGNED_COMPANY_KEY = "__UNASSIGNED__";

interface VesselGroup {
  key: string;
  vesselName: string;
  imoNumber: string;
  ownerClient: string;
  portOfRegistry: string;
  grossTonnage: string;
  certificates: CertificateRecord[];
  validCount: number;
  expiringCount: number;
  attentionCount: number;
}

interface CompanyGroup {
  key: string;
  companyName: string;
  isUnassigned: boolean;
  vessels: VesselGroup[];
  certificates: CertificateRecord[];
  validCount: number;
  expiringCount: number;
  attentionCount: number;
}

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
  onOpenCreatePreset?: (overrides?: Partial<CertificatePayload>) => void;
  onOpenCompaniesTab?: () => void;
}

function getVesselKey(item: CertificateRecord): string {
  return `${item.imoNumber}::${item.vesselName.trim().toUpperCase()}`;
}

function getCompanyKey(item: CertificateRecord): string {
  return item.ownerClient.trim() || UNASSIGNED_COMPANY_KEY;
}

function isRecentlyIssued(item: CertificateRecord): boolean {
  if (typeof item.isNew === "boolean") return item.isNew;
  const createdMs = new Date(item.createdAt).getTime();
  return (
    Number.isFinite(createdMs) &&
    Date.now() - createdMs <= 36 * 60 * 60 * 1000
  );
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

function countStatuses(records: CertificateRecord[]) {
  let validCount = 0;
  let expiringCount = 0;
  let attentionCount = 0;

  for (const item of records) {
    if (item.effectiveStatus === "VALID" && item.daysRemaining >= 0) {
      validCount += 1;
      if (item.daysRemaining <= 60) {
        expiringCount += 1;
      }
    } else {
      attentionCount += 1;
    }
  }

  return { validCount, expiringCount, attentionCount };
}

function buildVesselPreset(group: {
  certificateScope?: "VESSEL" | "COMPANY";
  vesselName: string;
  imoNumber: string;
  ownerClient: string;
  portOfRegistry: string;
  grossTonnage: string;
}): Partial<CertificatePayload> {
  return {
    certificateScope: group.certificateScope ?? "VESSEL",
    vesselName: group.vesselName,
    imoNumber: group.imoNumber,
    ownerClient: group.ownerClient,
    portOfRegistry: group.portOfRegistry,
    grossTonnage: group.grossTonnage,
  };
}

function groupRecordsByVessel(records: CertificateRecord[]): VesselGroup[] {
  const map = new Map<string, VesselGroup>();

  for (const item of records) {
    const key = getVesselKey(item);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        key,
        vesselName: item.vesselName.trim(),
        imoNumber: item.imoNumber,
        ownerClient: item.ownerClient.trim(),
        portOfRegistry: item.portOfRegistry.trim(),
        grossTonnage: item.grossTonnage.trim(),
        certificates: [item],
        validCount: 0,
        expiringCount: 0,
        attentionCount: 0,
      });
    } else {
      existing.certificates.push(item);
      if (!existing.ownerClient && item.ownerClient.trim()) {
        existing.ownerClient = item.ownerClient.trim();
      }
      if (!existing.portOfRegistry && item.portOfRegistry.trim()) {
        existing.portOfRegistry = item.portOfRegistry.trim();
      }
      if (!existing.grossTonnage && item.grossTonnage.trim()) {
        existing.grossTonnage = item.grossTonnage.trim();
      }
    }
  }

  return Array.from(map.values())
    .map((group) => ({
      ...group,
      ...countStatuses(group.certificates),
    }))
    .sort((a, b) => {
      const nameCompare = a.vesselName.localeCompare(b.vesselName);
      return nameCompare !== 0
        ? nameCompare
        : a.imoNumber.localeCompare(b.imoNumber);
    });
}

function groupRecordsByCompany(records: CertificateRecord[]): CompanyGroup[] {
  const map = new Map<string, CertificateRecord[]>();

  for (const item of records) {
    const key = getCompanyKey(item);
    const bucket = map.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      map.set(key, [item]);
    }
  }

  return Array.from(map.entries())
    .map(([key, certificates]) => {
      const isUnassigned = key === UNASSIGNED_COMPANY_KEY;
      return {
        key,
        companyName: isUnassigned ? "Unassigned Company" : key,
        isUnassigned,
        vessels: groupRecordsByVessel(certificates),
        certificates,
        ...countStatuses(certificates),
      };
    })
    .sort((a, b) => {
      if (a.isUnassigned !== b.isUnassigned) {
        return a.isUnassigned ? 1 : -1;
      }
      return a.companyName.localeCompare(b.companyName);
    });
}

function StatusPill({
  effectiveStatus,
}: {
  effectiveStatus: CertificateRecord["effectiveStatus"];
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold ${
        effectiveStatus === "VALID"
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : effectiveStatus === "EXPIRED"
            ? "border-amber-200 bg-amber-50 text-amber-800"
            : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          effectiveStatus === "VALID"
            ? "bg-emerald-600"
            : effectiveStatus === "EXPIRED"
              ? "bg-amber-600"
              : "bg-red-600"
        }`}
      />
      <span>{effectiveStatus}</span>
    </span>
  );
}

function CertificateActionButtons({
  item,
  onOpenQr,
  onOpenEdit,
  onOpenDelete,
  onOpenCreatePreset,
  showVesselAdd = false,
}: {
  item: CertificateRecord;
  onOpenQr: (item: CertificateRecord) => void;
  onOpenEdit: (item: CertificateRecord) => void;
  onOpenDelete: (item: CertificateRecord) => void;
  onOpenCreatePreset?: (overrides?: Partial<CertificatePayload>) => void;
  showVesselAdd?: boolean;
}) {
  return (
    <div className="flex items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={() => onOpenQr(item)}
        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0D4D56] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#083B43]"
      >
        <QrCode className="h-3.5 w-3.5 text-[#F2C46D]" />
        <span>QR</span>
      </button>
      {showVesselAdd && onOpenCreatePreset && (
        <button
          type="button"
          onClick={() => onOpenCreatePreset(buildVesselPreset(item))}
          aria-label={`Issue another certificate for ${item.vesselName}`}
          title={`Issue another certificate for ${item.vesselName}`}
          className="rounded-[6px] border border-[#DFE4E8] bg-white p-1.5 text-[#0D4D56] transition-colors hover:border-[#0D4D56] hover:bg-[#EFF7F8]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      )}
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
  );
}

function GroupedCertificateRows({
  certificates,
  onOpenQr,
  onOpenEdit,
  onOpenDelete,
}: {
  certificates: CertificateRecord[];
  onOpenQr: (item: CertificateRecord) => void;
  onOpenEdit: (item: CertificateRecord) => void;
  onOpenDelete: (item: CertificateRecord) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[740px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-[#EEF2F5] bg-[#FAFCFD] font-mono text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
            <th className="px-5 py-2.5">Cert No.</th>
            <th className="px-4 py-2.5">Certificate Format</th>
            <th className="px-4 py-2.5">Issued</th>
            <th className="px-4 py-2.5">Valid Until</th>
            <th className="px-4 py-2.5">Status</th>
            <th className="px-5 py-2.5 text-right">Actions &amp; QR</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EEF2F5]">
          {certificates.map((item) => {
            const validityBadge = getValidityBadge(item);
            const tpl = getTemplateByTitle(item.certificateType);
            return (
              <tr key={item.id} className="transition-colors hover:bg-[#F8FAFC]">
                <td className="whitespace-nowrap px-5 py-3 align-middle">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center rounded-[5px] bg-[#062B40] px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-[#F2C46D]">
                      {item.certificateNumber}
                    </span>
                    {isRecentlyIssued(item) && (
                      <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">
                        NEW
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 align-middle">
                  <div className="flex items-center gap-2 font-semibold text-[#0D4D56]">
                    {tpl && (
                      <span className="shrink-0 rounded bg-[#062B40]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#062B40]">
                        {tpl.code}
                      </span>
                    )}
                    <span>{item.certificateType}</span>
                  </div>
                  {item.remarks && (
                    <p className="mt-0.5 max-w-md truncate text-[11px] text-[#64748B]">
                      {item.remarks}
                    </p>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-middle font-mono text-[#526174]">
                  {item.issueDate}
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-middle">
                  <div className="font-mono font-bold text-[#101D30]">
                    {item.validUntil}
                  </div>
                  <span
                    className={`mt-1 inline-flex rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${validityBadge.className}`}
                  >
                    {validityBadge.label}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-middle">
                  <StatusPill effectiveStatus={item.effectiveStatus} />
                </td>
                <td className="whitespace-nowrap px-5 py-3 align-middle">
                  <CertificateActionButtons
                    item={item}
                    onOpenQr={onOpenQr}
                    onOpenEdit={onOpenEdit}
                    onOpenDelete={onOpenDelete}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function EmptyRegistryState({
  hasSubFilters,
  onClearSubFilters,
}: {
  hasSubFilters: boolean;
  onClearSubFilters: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#DFE4E8] bg-white px-6 py-14 text-center text-sm text-[#526174] shadow-sm">
      <div className="mx-auto flex max-w-md flex-col items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#062B40]/5 text-[#062B40]">
          <FileBadge2 className="h-6 w-6" />
        </div>
        <p className="mt-3 text-base font-bold text-[#101D30]">
          {hasSubFilters
            ? "No certificates match the selected filters"
            : "No vessel certificates found"}
        </p>
        <p className="mt-1 text-xs text-[#526174]">
          {hasSubFilters ? (
            "Adjust the company, vessel, or certificate type filter, or clear filters to inspect all records."
          ) : (
            <>
              Click{" "}
              <span className="font-semibold text-[#0D4D56]">
                &ldquo;+ Add Certificate &amp; QR&rdquo;
              </span>{" "}
              above to issue your first official record.
            </>
          )}
        </p>
        {hasSubFilters && (
          <button
            type="button"
            onClick={onClearSubFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] border border-[#0D4D56]/30 bg-[#EFF7F8] px-3.5 py-2 text-xs font-semibold text-[#0D4D56] transition-colors hover:bg-[#0D4D56] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            <span>Clear Filters</span>
          </button>
        )}
      </div>
    </div>
  );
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
  onOpenCreatePreset,
  onOpenCompaniesTab,
}: CertificatesTabProps) {
  const [viewMode, setViewMode] = useState<RegistryViewMode>("table");
  const [companyFilter, setCompanyFilter] = useState<string>("ALL");
  const [vesselFilter, setVesselFilter] = useState<string>("ALL");
  const [certTypeFilter, setCertTypeFilter] = useState<string>("ALL");

  const companyOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const key = getCompanyKey(item);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([value, count]) => ({
        value,
        label: value === UNASSIGNED_COMPANY_KEY ? "Unassigned Company" : value,
        count,
      }))
      .sort((a, b) => {
        if (a.value === UNASSIGNED_COMPANY_KEY) return 1;
        if (b.value === UNASSIGNED_COMPANY_KEY) return -1;
        return a.label.localeCompare(b.label);
      });
  }, [items]);

  const vesselOptions = useMemo(() => {
    const map = new Map<
      string,
      { key: string; vesselName: string; imoNumber: string; count: number }
    >();
    for (const item of items) {
      const key = getVesselKey(item);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          key,
          vesselName: item.vesselName.trim(),
          imoNumber: item.imoNumber,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const nameCompare = a.vesselName.localeCompare(b.vesselName);
      return nameCompare !== 0
        ? nameCompare
        : a.imoNumber.localeCompare(b.imoNumber);
    });
  }, [items]);

  const certTypeOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const type = item.certificateType.trim();
      if (type) {
        counts.set(type, (counts.get(type) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value));
  }, [items]);

  const activeCompanyFilter =
    companyFilter === "ALL" ||
    companyOptions.some((opt) => opt.value === companyFilter)
      ? companyFilter
      : "ALL";

  const activeVesselFilter =
    vesselFilter === "ALL" ||
    vesselOptions.some((opt) => opt.key === vesselFilter)
      ? vesselFilter
      : "ALL";

  const activeCertTypeFilter =
    certTypeFilter === "ALL" ||
    certTypeOptions.some((opt) => opt.value === certTypeFilter)
      ? certTypeFilter
      : "ALL";

  const hasActiveSubFilters =
    activeCompanyFilter !== "ALL" ||
    activeVesselFilter !== "ALL" ||
    activeCertTypeFilter !== "ALL";

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (
        activeCompanyFilter !== "ALL" &&
        getCompanyKey(item) !== activeCompanyFilter
      ) {
        return false;
      }
      if (
        activeVesselFilter !== "ALL" &&
        getVesselKey(item) !== activeVesselFilter
      ) {
        return false;
      }
      if (
        activeCertTypeFilter !== "ALL" &&
        item.certificateType.trim() !== activeCertTypeFilter
      ) {
        return false;
      }
      return true;
    });
  }, [items, activeCompanyFilter, activeVesselFilter, activeCertTypeFilter]);

  const vesselGroups = useMemo(
    () => groupRecordsByVessel(filteredItems),
    [filteredItems],
  );

  const companyGroups = useMemo(
    () => groupRecordsByCompany(filteredItems),
    [filteredItems],
  );

  const handleClearSubFilters = () => {
    setCompanyFilter("ALL");
    setVesselFilter("ALL");
    setCertTypeFilter("ALL");
  };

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
            company fleets, and scannable verification QR codes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenCompaniesTab && (
            <button
              type="button"
              onClick={onOpenCompaniesTab}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#062B40]/20 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#062B40] shadow-2xs transition-colors hover:border-[#0D4D56] hover:bg-[#EFF7F8]"
            >
              <Building2 className="h-3.5 w-3.5 text-[#B88628]" />
              <span>Companies &amp; Fleet Hub &rarr;</span>
            </button>
          )}
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#DFE4E8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#101D30] shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>London HQ · Live Registry</span>
          </div>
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

      {/* Search, View Mode & Grouping Filter Toolbar */}
      <div className="space-y-3 rounded-xl border border-[#DFE4E8] bg-white p-3.5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

        {/* View Mode Switcher + Company / Vessel / Certificate Type Filters */}
        <div className="flex flex-col gap-3 border-t border-[#EEF2F5] pt-3 xl:flex-row xl:items-center xl:justify-between">
          <div
            role="tablist"
            aria-label="Registry view mode"
            className="inline-flex w-fit flex-wrap items-center gap-1 rounded-[7px] border border-[#DFE4E8] bg-[#F8F9FA] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "table"
                  ? "bg-[#062B40] text-white shadow-2xs"
                  : "text-[#526174] hover:text-[#062B40]"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>All Records</span>
              <span
                className={`rounded px-1.5 py-0.2 font-mono text-[10px] ${
                  viewMode === "table"
                    ? "bg-white/15 text-[#F2C46D]"
                    : "bg-[#DFE4E8]/70 text-[#334155]"
                }`}
              >
                {filteredItems.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "vessel"}
              onClick={() => setViewMode("vessel")}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "vessel"
                  ? "bg-[#062B40] text-white shadow-2xs"
                  : "text-[#526174] hover:text-[#062B40]"
              }`}
            >
              <Ship className="h-3.5 w-3.5" />
              <span>Vessel-Wise</span>
              <span
                className={`rounded px-1.5 py-0.2 font-mono text-[10px] ${
                  viewMode === "vessel"
                    ? "bg-white/15 text-[#F2C46D]"
                    : "bg-[#DFE4E8]/70 text-[#334155]"
                }`}
              >
                {vesselGroups.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "company"}
              onClick={() => setViewMode("company")}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "company"
                  ? "bg-[#062B40] text-white shadow-2xs"
                  : "text-[#526174] hover:text-[#062B40]"
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Company-Wise</span>
              <span
                className={`rounded px-1.5 py-0.2 font-mono text-[10px] ${
                  viewMode === "company"
                    ? "bg-white/15 text-[#F2C46D]"
                    : "bg-[#DFE4E8]/70 text-[#334155]"
                }`}
              >
                {companyGroups.length}
              </span>
            </button>
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2 xl:justify-end">
            <div className="hidden items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#526174] sm:inline-flex">
              <Filter className="h-3.5 w-3.5 text-[#B88628]" />
              <span>Filter:</span>
            </div>

            <select
              aria-label="Filter by company"
              value={activeCompanyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="max-w-[230px] rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-2.5 py-2 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:bg-white focus:outline-none"
            >
              <option value="ALL">
                All Companies ({companyOptions.length})
              </option>
              {companyOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by vessel"
              value={activeVesselFilter}
              onChange={(e) => setVesselFilter(e.target.value)}
              className="max-w-[240px] rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-2.5 py-2 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Vessels ({vesselOptions.length})</option>
              {vesselOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.vesselName} · IMO {opt.imoNumber} ({opt.count})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by certificate type"
              value={activeCertTypeFilter}
              onChange={(e) => setCertTypeFilter(e.target.value)}
              className="max-w-[260px] rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-2.5 py-2 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:bg-white focus:outline-none"
            >
              <option value="ALL">
                All Certificate Types ({certTypeOptions.length})
              </option>
              {certTypeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value} ({opt.count})
                </option>
              ))}
            </select>

            {hasActiveSubFilters && (
              <button
                type="button"
                onClick={handleClearSubFilters}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#B88628]/40 bg-[#FFFBF2] px-2.5 py-2 text-xs font-semibold text-[#9A6B16] transition-colors hover:bg-[#F2C46D]/25"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* View Content */}
      {filteredItems.length === 0 ? (
        <EmptyRegistryState
          hasSubFilters={hasActiveSubFilters}
          onClearSubFilters={handleClearSubFilters}
        />
      ) : viewMode === "table" ? (
        <div className="overflow-hidden rounded-xl border border-[#DFE4E8] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#062B40] font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-slate-200">
                  <th className="px-4 py-3.5">Cert No.</th>
                  <th className="px-4 py-3.5">Certificate Format</th>
                  <th className="px-4 py-3.5">Company / Client</th>
                  <th className="px-4 py-3.5">Vessel &amp; IMO</th>
                  <th className="px-4 py-3.5">Validity Window</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions &amp; QR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F5]">
                {filteredItems.map((item) => {
                  const validityBadge = getValidityBadge(item);
                  const tpl = getTemplateByTitle(item.certificateType);
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="whitespace-nowrap px-4 py-4 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded-[5px] bg-[#062B40] px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-[#F2C46D]">
                            {item.certificateNumber}
                          </span>
                          {isRecentlyIssued(item) && (
                            <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">
                              NEW
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="max-w-[260px] px-4 py-4 align-top">
                        <div className="flex items-start gap-2">
                          {tpl && (
                            <span className="mt-0.5 shrink-0 rounded bg-[#062B40]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#062B40]">
                              {tpl.code}
                            </span>
                          )}
                          <span className="text-xs font-semibold leading-snug text-[#0D4D56]">
                            {item.certificateType}
                          </span>
                        </div>
                      </td>

                      <td className="max-w-[200px] px-4 py-4 align-top">
                        {item.ownerClient ? (
                          <button
                            type="button"
                            onClick={() => setCompanyFilter(getCompanyKey(item))}
                            className="inline-flex items-start gap-1.5 text-left text-xs font-bold text-[#062B40] hover:text-[#0D4D56] hover:underline"
                            title="Filter by this company"
                          >
                            <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D4D56]" />
                            <span>{item.ownerClient}</span>
                          </button>
                        ) : (
                          <span className="text-xs italic text-[#94A3B8]">
                            Unassigned Company
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top">
                        {item.certificateScope === "COMPANY" ? (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <Building2 className="h-4 w-4 shrink-0 text-[#0D4D56]" />
                              <span className="font-heading text-sm font-extrabold tracking-tight text-[#101D30]">
                                {item.vesselName}
                              </span>
                              <span className="inline-flex items-center rounded-[4px] border border-[#B88628]/40 bg-[#FFFBF2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#8C6214]">
                                COMPANY
                                {item.imoNumber &&
                                item.imoNumber !== "COMPANY"
                                  ? ` · ID ${item.imoNumber}`
                                  : ""}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 rounded bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#334155]">
                                <MapPin className="h-3 w-3 text-[#B88628]" />
                                <span>{item.portOfRegistry}</span>
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <Ship className="h-4 w-4 shrink-0 text-[#B88628]" />
                              <span className="font-heading text-sm font-extrabold tracking-tight text-[#101D30]">
                                {item.vesselName}
                              </span>
                              <span className="inline-flex items-center rounded-[4px] border border-[#0D4D56]/25 bg-[#EFF7F8] px-2 py-0.5 font-mono text-[11px] font-bold text-[#083B43]">
                                IMO {item.imoNumber}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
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
                          </>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 align-top">
                        <div className="space-y-0.5 font-mono text-xs">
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
                          className={`mt-1.5 inline-flex rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${validityBadge.className}`}
                        >
                          {validityBadge.label}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 align-top">
                        <StatusPill effectiveStatus={item.effectiveStatus} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 align-top">
                        <CertificateActionButtons
                          item={item}
                          onOpenQr={onOpenQr}
                          onOpenEdit={onOpenEdit}
                          onOpenDelete={onOpenDelete}
                          onOpenCreatePreset={onOpenCreatePreset}
                          showVesselAdd
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : viewMode === "vessel" ? (
        <div className="space-y-4">
          {vesselGroups.map((group) => (
            <div
              key={group.key}
              className="overflow-hidden rounded-xl border border-[#DFE4E8] bg-white shadow-sm"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-[#DFE4E8] bg-[#F8FAFC] px-5 py-4 lg:flex-row lg:items-center">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#062B40] text-[#F2C46D]">
                      <Ship className="h-4 w-4" />
                    </div>
                    <h2 className="font-heading text-base font-extrabold tracking-tight text-[#062B40]">
                      {group.vesselName}
                    </h2>
                    <span className="inline-flex items-center rounded-[5px] border border-[#0D4D56]/25 bg-[#EFF7F8] px-2.5 py-0.5 font-mono text-xs font-bold text-[#083B43]">
                      IMO {group.imoNumber}
                    </span>
                    {group.grossTonnage && (
                      <span className="rounded border border-[#DFE4E8] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#526174]">
                        GT {group.grossTonnage}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#526174]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Building2 className="h-3.5 w-3.5 text-[#0D4D56]" />
                      <span>
                        {group.ownerClient || "Unassigned Company"}
                      </span>
                    </span>
                    {group.portOfRegistry && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#B88628]" />
                        <span>{group.portOfRegistry}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#DFE4E8] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#062B40]">
                    {group.certificates.length}{" "}
                    {group.certificates.length === 1 ? "Cert" : "Certs"}
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-800">
                    {group.validCount} Valid
                  </span>
                  {group.expiringCount > 0 && (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-800">
                      {group.expiringCount} Expiring
                    </span>
                  )}
                  {group.attentionCount > 0 && (
                    <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 font-mono text-[11px] font-bold text-red-700">
                      {group.attentionCount} Expired / Susp
                    </span>
                  )}

                  {onOpenCreatePreset && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCreatePreset(buildVesselPreset(group))
                      }
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#062B40] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0D4D56]"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#F2C46D]" />
                      <span>Issue Certificate for Vessel</span>
                    </button>
                  )}
                </div>
              </div>

              <GroupedCertificateRows
                certificates={group.certificates}
                onOpenQr={onOpenQr}
                onOpenEdit={onOpenEdit}
                onOpenDelete={onOpenDelete}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {companyGroups.map((company) => (
            <div
              key={company.key}
              className="overflow-hidden rounded-xl border border-[#DFE4E8] bg-white shadow-sm"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-[#DFE4E8] bg-[#062B40]/[0.03] px-5 py-4 lg:flex-row lg:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#062B40] text-[#F2C46D] shadow-2xs">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-heading text-base font-extrabold tracking-tight text-[#062B40]">
                      {company.companyName}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#526174]">
                      {company.vessels.length}{" "}
                      {company.vessels.length === 1 ? "vessel" : "vessels"} ·{" "}
                      {company.certificates.length}{" "}
                      {company.certificates.length === 1
                        ? "certificate"
                        : "certificates"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#0D4D56]/25 bg-[#EFF7F8] px-2.5 py-1 font-mono text-[11px] font-bold text-[#083B43]">
                    {company.vessels.length}{" "}
                    {company.vessels.length === 1 ? "Vessel" : "Vessels"}
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-800">
                    {company.validCount} Valid
                  </span>
                  {company.expiringCount > 0 && (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-800">
                      {company.expiringCount} Expiring
                    </span>
                  )}
                  {company.attentionCount > 0 && (
                    <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 font-mono text-[11px] font-bold text-red-700">
                      {company.attentionCount} Expired / Susp
                    </span>
                  )}

                  {onOpenCreatePreset && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCreatePreset(
                          company.isUnassigned
                            ? {}
                            : { ownerClient: company.companyName },
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#062B40] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0D4D56]"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#F2C46D]" />
                      <span>Issue Certificate for Company</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[#DFE4E8]">
                {company.vessels.map((vessel) => (
                  <div key={vessel.key}>
                    <div className="flex flex-col justify-between gap-2 bg-[#F8FAFC] px-5 py-2.5 sm:flex-row sm:items-center">
                      <div className="flex flex-wrap items-center gap-2">
                        <Ship className="h-4 w-4 text-[#B88628]" />
                        <span className="font-heading text-sm font-extrabold text-[#101D30]">
                          {vessel.vesselName}
                        </span>
                        <span className="rounded-[4px] border border-[#0D4D56]/25 bg-[#EFF7F8] px-2 py-0.5 font-mono text-[11px] font-bold text-[#083B43]">
                          IMO {vessel.imoNumber}
                        </span>
                        {vessel.portOfRegistry && (
                          <span className="inline-flex items-center gap-1 text-xs text-[#526174]">
                            <MapPin className="h-3 w-3 text-[#B88628]" />
                            <span>{vessel.portOfRegistry}</span>
                          </span>
                        )}
                        {vessel.grossTonnage && (
                          <span className="rounded border border-[#DFE4E8] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#526174]">
                            GT {vessel.grossTonnage}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#526174]">
                          {vessel.certificates.length}{" "}
                          {vessel.certificates.length === 1 ? "Cert" : "Certs"}
                        </span>
                        {onOpenCreatePreset && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCreatePreset(buildVesselPreset(vessel))
                            }
                            className="inline-flex items-center gap-1 rounded-[5px] border border-[#0D4D56]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0D4D56] transition-colors hover:bg-[#0D4D56] hover:text-white"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Add Cert</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <GroupedCertificateRows
                      certificates={vessel.certificates}
                      onOpenQr={onOpenQr}
                      onOpenEdit={onOpenEdit}
                      onOpenDelete={onOpenDelete}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
