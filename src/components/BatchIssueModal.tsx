"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Layers, Ship, X } from "lucide-react";
import {
  createCertificatesBatch,
  type BatchCertificateResult,
  type CertificatePayload,
  type CertificateRecord,
  type CertificateStatus,
} from "@/lib/api";
import {
  CERTIFICATE_CATEGORIES,
  CERTIFICATE_TEMPLATES,
  getNextCertificateNumber,
} from "@/lib/constants";

export interface BatchTargetVessel {
  companyName: string;
  vesselName: string;
  imoNumber: string;
  portOfRegistry: string;
  grossTonnage: string;
}

interface BatchIssueModalProps {
  target: BatchTargetVessel | null;
  existingRecords: CertificateRecord[];
  onClose: () => void;
  onCompleted: () => Promise<void>;
  onUnauthorized: () => void;
}

function getDefaultDates() {
  const now = new Date();
  const issueDate = now.toISOString().slice(0, 10);
  const fiveYears = new Date(now);
  fiveYears.setFullYear(fiveYears.getFullYear() + 5);
  const validUntil = fiveYears.toISOString().slice(0, 10);
  return { issueDate, validUntil };
}

export function BatchIssueModal({
  target,
  existingRecords,
  onClose,
  onCompleted,
  onUnauthorized,
}: BatchIssueModalProps) {
  const initialDates = useMemo(() => getDefaultDates(), []);
  const [issueDate, setIssueDate] = useState(initialDates.issueDate);
  const [validUntil, setValidUntil] = useState(initialDates.validUntil);
  const [status, setStatus] = useState<CertificateStatus>("VALID");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchCertificateResult | null>(null);

  const issuedMap = useMemo(() => {
    const map = new Map<string, CertificateRecord>();
    if (!target) return map;
    const imo = target.imoNumber.trim();
    for (const rec of existingRecords) {
      if (rec.imoNumber.trim() === imo) {
        map.set(rec.certificateType.trim().toLowerCase(), rec);
      }
    }
    return map;
  }, [target, existingRecords]);

  const initialSelectedCodes = useMemo(() => {
    return CERTIFICATE_TEMPLATES.filter(
      (tpl) => !issuedMap.has(tpl.title.toLowerCase())
    ).map((tpl) => tpl.code);
  }, [issuedMap]);

  const [selectedCodes, setSelectedCodes] =
    useState<string[]>(initialSelectedCodes);

  const defaultNumbersByCode = useMemo(() => {
    const map: Record<string, string> = {};
    const reserved: string[] = [];
    for (const tpl of CERTIFICATE_TEMPLATES) {
      const nextNo = getNextCertificateNumber(
        tpl.title,
        existingRecords,
        reserved
      );
      map[tpl.code] = nextNo;
      reserved.push(nextNo);
    }
    return map;
  }, [existingRecords]);

  const [certNoOverrides, setCertNoOverrides] = useState<
    Record<string, string>
  >({});

  if (!target) return null;

  const toggleCode = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const selectUnissued = () => {
    setSelectedCodes(
      CERTIFICATE_TEMPLATES.filter(
        (tpl) => !issuedMap.has(tpl.title.toLowerCase())
      ).map((tpl) => tpl.code)
    );
  };

  const selectAll = () => {
    setSelectedCodes(CERTIFICATE_TEMPLATES.map((tpl) => tpl.code));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedCodes.length === 0) {
      setError("Select at least one certificate format to issue.");
      return;
    }
    if (!issueDate || !validUntil || validUntil <= issueDate) {
      setError("Valid Until date must be later than Issue Date.");
      return;
    }

    const payloads: CertificatePayload[] = CERTIFICATE_TEMPLATES.filter((tpl) =>
      selectedCodes.includes(tpl.code)
    ).map((tpl) => ({
      certificateNumber: (
        certNoOverrides[tpl.code] ?? defaultNumbersByCode[tpl.code]
      )
        .trim()
        .toUpperCase(),
      imoNumber: target.imoNumber.trim(),
      vesselName: target.vesselName.trim().toUpperCase(),
      certificateType: tpl.title,
      ownerClient: target.companyName.trim(),
      portOfRegistry: target.portOfRegistry.trim(),
      grossTonnage: target.grossTonnage.trim(),
      issueDate,
      validUntil,
      status,
      remarks: remarks.trim(),
    }));

    setSubmitting(true);
    try {
      const batchResult = await createCertificatesBatch(payloads);
      setResult(batchResult);
      await onCompleted();
    } catch (err) {
      if (
        err instanceof Error &&
        "status" in err &&
        (err as { status: number }).status === 401
      ) {
        onUnauthorized();
        return;
      }
      setError(
        err instanceof Error ? err.message : "Batch issuance failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/65 p-4 backdrop-blur-xs print:hidden">
      <div
        data-lenis-prevent
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#B88628] bg-[#062B40] px-6 py-4 text-white">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#F2C46D]">
              SEQUENTIAL MULTI-CERTIFICATE ISSUANCE · 22 FORMATS
            </div>
            <h2 className="mt-0.5 flex flex-wrap items-center gap-2 text-lg font-bold">
              <Ship className="h-4 w-4 text-[#F2C46D]" />
              <span>{target.vesselName}</span>
              <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs text-[#F2C46D]">
                IMO {target.imoNumber}
              </span>
              <span className="text-xs font-medium text-slate-300">
                · {target.companyName}
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close batch issue modal"
            className="rounded-[6px] p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            {result && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    Issued {result.created.length} certificate(s) with QR codes
                    successfully.
                  </span>
                </div>
                {result.failed.length > 0 && (
                  <div className="mt-2 rounded border border-red-200 bg-white p-2.5 text-red-700">
                    <div className="font-semibold">
                      Skipped ({result.failed.length}):
                    </div>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {result.failed.map((f) => (
                        <li key={f.certificateNumber}>
                          {f.certificateNumber} ({f.certificateType}): {f.error}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Shared Issuance Window */}
            <div className="grid gap-3 rounded-xl border border-[#DFE4E8] bg-[#F8FAFC] p-4 sm:grid-cols-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#526174]">
                  Issue Date *
                </label>
                <input
                  type="date"
                  required
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-white px-2.5 py-2 font-mono text-xs focus:border-[#0D4D56] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#526174]">
                  Valid Until *
                </label>
                <input
                  type="date"
                  required
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-white px-2.5 py-2 font-mono text-xs focus:border-[#0D4D56] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#526174]">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as CertificateStatus)
                  }
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-white px-2.5 py-2 text-xs font-semibold focus:border-[#0D4D56] focus:outline-none"
                >
                  <option value="VALID">VALID</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#526174]">
                  Shared Remarks
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional fleet / survey remarks"
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-white px-2.5 py-2 text-xs focus:border-[#0D4D56] focus:outline-none"
                />
              </div>
            </div>

            {/* Quick Select Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#062B40]">
                <Layers className="h-4 w-4 text-[#0D4D56]" />
                <span>
                  Select Formats to Issue ({selectedCodes.length} selected)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={selectUnissued}
                  className="rounded-[5px] border border-[#0D4D56]/30 bg-[#EFF7F8] px-2.5 py-1 text-xs font-semibold text-[#0D4D56] hover:bg-[#0D4D56] hover:text-white"
                >
                  Select Missing Only
                </button>
                <button
                  type="button"
                  onClick={selectAll}
                  className="rounded-[5px] border border-[#DFE4E8] bg-white px-2.5 py-1 text-xs font-semibold text-[#101D30] hover:border-[#062B40]"
                >
                  Select All 22
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCodes([])}
                  className="rounded-[5px] border border-[#DFE4E8] bg-white px-2.5 py-1 text-xs font-semibold text-[#526174] hover:text-red-700"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Grouped 22 Formats Checklist */}
            <div className="space-y-4">
              {CERTIFICATE_CATEGORIES.map((category) => {
                const templates = CERTIFICATE_TEMPLATES.filter(
                  (t) => t.category === category
                );
                return (
                  <div
                    key={category}
                    className="overflow-hidden rounded-xl border border-[#DFE4E8]"
                  >
                    <div className="border-b border-[#DFE4E8] bg-[#F1F5F9] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#062B40]">
                      {category}
                    </div>
                    <div className="divide-y divide-[#EEF2F5]">
                      {templates.map((tpl) => {
                        const checked = selectedCodes.includes(tpl.code);
                        const existing = issuedMap.get(
                          tpl.title.toLowerCase()
                        );
                        const certNoValue =
                          certNoOverrides[tpl.code] ??
                          defaultNumbersByCode[tpl.code];

                        return (
                          <div
                            key={tpl.code}
                            className={`flex flex-col justify-between gap-2 px-4 py-2.5 sm:flex-row sm:items-center ${
                              checked ? "bg-[#EFF7F8]/40" : "bg-white"
                            }`}
                          >
                            <label className="flex flex-1 cursor-pointer items-center gap-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCode(tpl.code)}
                                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0D4D56]"
                              />
                              <span className="inline-flex w-7 justify-center rounded bg-[#062B40]/10 py-0.5 font-mono text-[11px] font-bold text-[#062B40]">
                                {tpl.code}
                              </span>
                              <span className="text-xs font-semibold text-[#101D30]">
                                {tpl.title}
                              </span>
                              {existing && (
                                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                                  Issued ({existing.certificateNumber})
                                </span>
                              )}
                            </label>

                            <div className="flex items-center gap-2 pl-7 sm:pl-0">
                              <span className="font-mono text-[10px] font-semibold uppercase text-[#64748B]">
                                Cert No:
                              </span>
                              <input
                                type="text"
                                value={certNoValue}
                                disabled={!checked}
                                onChange={(e) =>
                                  setCertNoOverrides((prev) => ({
                                    ...prev,
                                    [tpl.code]: e.target.value,
                                  }))
                                }
                                className="w-44 rounded-[5px] border border-[#DFE4E8] bg-white px-2.5 py-1 font-mono text-xs font-semibold text-[#062B40] focus:border-[#0D4D56] focus:outline-none disabled:bg-[#F8FAFC] disabled:text-slate-400"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#DFE4E8] bg-[#F8FAFC] px-6 py-4">
            <div className="text-xs text-[#526174]">
              Port: <strong className="text-[#101D30]">{target.portOfRegistry}</strong>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[6px] border border-[#DFE4E8] bg-white px-4 py-2 text-xs font-semibold text-[#526174] hover:border-[#101D30] hover:text-[#101D30]"
              >
                {result ? "Close" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={submitting || selectedCodes.length === 0}
                className="rounded-[6px] bg-[#0D4D56] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#083B43] disabled:opacity-50"
              >
                {submitting
                  ? "Issuing Certificates..."
                  : `Issue ${selectedCodes.length} Certificate${
                      selectedCodes.length === 1 ? "" : "s"
                    } & Generate QR`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
