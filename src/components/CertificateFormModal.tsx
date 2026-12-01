"use client";

import React, { useMemo, useState } from "react";
import { Building2, Ship, X } from "lucide-react";
import type {
  CertificatePayload,
  CertificateRecord,
  CertificateStatus,
} from "@/lib/api";
import {
  CERTIFICATE_CATEGORIES,
  CERTIFICATE_TEMPLATES,
  CERTIFICATE_TYPE_PRESETS,
  PORT_OF_REGISTRY_PRESETS,
  getSuggestedCertPrefix,
  isAutoCertPrefix,
} from "@/lib/constants";

export type CertificateFieldErrors = Partial<
  Record<keyof CertificatePayload, string>
>;

interface CertificateFormModalProps {
  open: boolean;
  isEditing: boolean;
  editingCertNumber?: string;
  form: CertificatePayload;
  fieldErrors: CertificateFieldErrors;
  formError: string | null;
  saving: boolean;
  existingRecords?: CertificateRecord[];
  onChange: (next: CertificatePayload) => void;
  onClearFieldError: (field: keyof CertificatePayload) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const CUSTOM_OPTION_VALUE = "__CUSTOM__";

export function CertificateFormModal({
  open,
  isEditing,
  editingCertNumber,
  form,
  fieldErrors,
  formError,
  saving,
  existingRecords = [],
  onChange,
  onClearFieldError,
  onClose,
  onSubmit,
}: CertificateFormModalProps) {
  const [customInputOpen, setCustomInputOpen] = useState(false);

  const uniqueVessels = useMemo(() => {
    const map = new Map<string, CertificateRecord>();
    for (const rec of existingRecords) {
      const key = `${rec.imoNumber}|${rec.vesselName.toUpperCase()}`;
      if (!map.has(key)) map.set(key, rec);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.vesselName.localeCompare(b.vesselName)
    );
  }, [existingRecords]);

  const uniqueCompanies = useMemo(() => {
    const set = new Set<string>();
    for (const rec of existingRecords) {
      if (rec.ownerClient?.trim()) set.add(rec.ownerClient.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [existingRecords]);

  const allPorts = useMemo(() => {
    const set = new Set<string>(PORT_OF_REGISTRY_PRESETS);
    for (const rec of existingRecords) {
      if (rec.portOfRegistry?.trim()) set.add(rec.portOfRegistry.trim());
    }
    return Array.from(set);
  }, [existingRecords]);

  if (!open) return null;

  const matchesPreset = CERTIFICATE_TYPE_PRESETS.includes(form.certificateType);
  const showCustomInput =
    customInputOpen || (Boolean(form.certificateType.trim()) && !matchesPreset);
  const selectValue = showCustomInput
    ? CUSTOM_OPTION_VALUE
    : matchesPreset
      ? form.certificateType
      : CERTIFICATE_TYPE_PRESETS[0];

  const handleClose = () => {
    setCustomInputOpen(false);
    onClose();
  };

  const handleSelectVesselPreset = (key: string) => {
    if (!key) return;
    const match = uniqueVessels.find(
      (v) => `${v.imoNumber}|${v.vesselName.toUpperCase()}` === key
    );
    if (!match) return;
    onChange({
      ...form,
      vesselName: match.vesselName,
      imoNumber: match.imoNumber,
      ownerClient: match.ownerClient || form.ownerClient,
      portOfRegistry: match.portOfRegistry || form.portOfRegistry,
      grossTonnage: match.grossTonnage || form.grossTonnage,
    });
    onClearFieldError("vesselName");
    onClearFieldError("imoNumber");
    onClearFieldError("ownerClient");
    onClearFieldError("portOfRegistry");
  };

  const handleSelectCertType = (nextVal: string) => {
    if (nextVal === CUSTOM_OPTION_VALUE) {
      setCustomInputOpen(true);
      onChange({
        ...form,
        certificateType: matchesPreset ? "" : form.certificateType,
      });
      return;
    }

    setCustomInputOpen(false);
    const shouldUpdatePrefix =
      !isEditing && isAutoCertPrefix(form.certificateNumber);
    onChange({
      ...form,
      certificateType: nextVal,
      certificateNumber: shouldUpdatePrefix
        ? getSuggestedCertPrefix(nextVal)
        : form.certificateNumber,
    });
    if (fieldErrors.certificateType) onClearFieldError("certificateType");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/65 p-4 backdrop-blur-xs print:hidden">
      <div
        data-lenis-prevent
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b-2 border-[#B88628] bg-[#062B40] px-6 py-4 text-white">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#F2C46D]">
              VESSEL CLASSIFICATION REGISTRY · 22 OFFICIAL FORMATS
            </div>
            <h2 className="text-lg font-bold text-white">
              {isEditing && editingCertNumber
                ? `Edit Certificate (${editingCertNumber})`
                : "Issue New Vessel Certificate"}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-[6px] p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-4 p-6">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
            >
              {formError}
            </div>
          )}

          {/* Quick-Fill Bar for Issuing Additional Certificates for an Existing Vessel / Company */}
          {!isEditing && uniqueVessels.length > 0 && (
            <div className="rounded-xl border border-[#0D4D56]/25 bg-[#EFF7F8]/70 p-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-[#062B40]">
                  <Ship className="h-4 w-4 text-[#0D4D56]" />
                  <span>Quick-Fill from Registered Vessel / Company</span>
                </div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0D4D56]">
                  Auto-fills Vessel, IMO &amp; Owner
                </span>
              </div>
              <select
                aria-label="Quick fill from existing vessel"
                defaultValue=""
                onChange={(e) => handleSelectVesselPreset(e.target.value)}
                className="mt-2 w-full rounded-[6px] border border-[#0D4D56]/30 bg-white px-3 py-2 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
              >
                <option value="">
                  -- Select an existing vessel to issue another certificate --
                </option>
                {uniqueVessels.map((v) => (
                  <option
                    key={`${v.imoNumber}|${v.vesselName}`}
                    value={`${v.imoNumber}|${v.vesselName.toUpperCase()}`}
                  >
                    {v.vesselName} (IMO {v.imoNumber}) —{" "}
                    {v.ownerClient || "Unassigned Company"}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Vessel Name <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.vesselName}
                onChange={(e) => {
                  onChange({ ...form, vesselName: e.target.value });
                  if (fieldErrors.vesselName) onClearFieldError("vesselName");
                }}
                placeholder="e.g. MV FUJI CHEM"
                className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 text-sm focus:bg-white focus:outline-none ${
                  fieldErrors.vesselName
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
              {fieldErrors.vesselName && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.vesselName}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                IMO Number <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={10}
                value={form.imoNumber}
                onChange={(e) => {
                  onChange({ ...form, imoNumber: e.target.value });
                  if (fieldErrors.imoNumber) onClearFieldError("imoNumber");
                }}
                placeholder="7-digit IMO Number"
                className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none ${
                  fieldErrors.imoNumber
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
              {fieldErrors.imoNumber && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.imoNumber}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Certificate Type (All 22 Formats){" "}
                <span className="text-red-600">*</span>
              </label>
              <select
                aria-label="Certificate Type"
                value={selectValue}
                onChange={(e) => handleSelectCertType(e.target.value)}
                className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 text-sm font-medium text-[#101D30] focus:bg-white focus:outline-none ${
                  fieldErrors.certificateType
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              >
                {CERTIFICATE_CATEGORIES.map((category) => (
                  <optgroup key={category} label={category}>
                    {CERTIFICATE_TEMPLATES.filter(
                      (tpl) => tpl.category === category
                    ).map((tpl) => (
                      <option key={tpl.code} value={tpl.title}>
                        {tpl.code}. {tpl.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
                <option value={CUSTOM_OPTION_VALUE}>
                  Custom / Manual Certificate Type...
                </option>
              </select>

              {showCustomInput && (
                <input
                  type="text"
                  required
                  value={form.certificateType}
                  onChange={(e) => {
                    onChange({ ...form, certificateType: e.target.value });
                    if (fieldErrors.certificateType) {
                      onClearFieldError("certificateType");
                    }
                  }}
                  placeholder="Enter custom certificate or record title"
                  className="mt-2 w-full rounded-[6px] border border-[#0D4D56]/40 bg-white px-3 py-2 text-sm focus:border-[#0D4D56] focus:outline-none"
                />
              )}

              {fieldErrors.certificateType && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.certificateType}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Certificate Number <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={form.certificateNumber}
                onChange={(e) => {
                  onChange({ ...form, certificateNumber: e.target.value });
                  if (fieldErrors.certificateNumber) {
                    onClearFieldError("certificateNumber");
                  }
                }}
                placeholder="e.g. NV-COC-2026-0001"
                className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none ${
                  fieldErrors.certificateNumber
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
              {fieldErrors.certificateNumber && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.certificateNumber}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Issue Date <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                required
                value={form.issueDate}
                onChange={(e) => {
                  onChange({ ...form, issueDate: e.target.value });
                  if (fieldErrors.issueDate) onClearFieldError("issueDate");
                }}
                className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none ${
                  fieldErrors.issueDate
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
              {fieldErrors.issueDate && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.issueDate}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Valid Until <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                required
                value={form.validUntil}
                onChange={(e) => {
                  onChange({ ...form, validUntil: e.target.value });
                  if (fieldErrors.validUntil) onClearFieldError("validUntil");
                }}
                className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none ${
                  fieldErrors.validUntil
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
              {fieldErrors.validUntil && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.validUntil}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Status <span className="text-red-600">*</span>
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  onChange({
                    ...form,
                    status: e.target.value as CertificateStatus,
                  })
                }
                className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm font-semibold focus:border-[#0D4D56] focus:bg-white focus:outline-none"
              >
                <option value="VALID">VALID</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#101D30]">
                <Building2 className="h-3.5 w-3.5 text-[#0D4D56]" />
                <span>
                  Company / Client Owner <span className="text-red-600">*</span>
                </span>
              </label>
              <input
                type="text"
                required
                list="owner-client-presets"
                value={form.ownerClient}
                onChange={(e) => {
                  onChange({ ...form, ownerClient: e.target.value });
                  if (fieldErrors.ownerClient) {
                    onClearFieldError("ownerClient");
                  }
                }}
                placeholder="Shipping Company Name"
                className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 text-sm focus:bg-white focus:outline-none ${
                  fieldErrors.ownerClient
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
              <datalist id="owner-client-presets">
                {uniqueCompanies.map((company) => (
                  <option key={company} value={company} />
                ))}
              </datalist>
              {fieldErrors.ownerClient && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.ownerClient}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Port of Registry <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                list="port-registry-presets"
                value={form.portOfRegistry}
                onChange={(e) => {
                  onChange({ ...form, portOfRegistry: e.target.value });
                  if (fieldErrors.portOfRegistry) {
                    onClearFieldError("portOfRegistry");
                  }
                }}
                className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 text-sm focus:bg-white focus:outline-none ${
                  fieldErrors.portOfRegistry
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
              <datalist id="port-registry-presets">
                {allPorts.map((port) => (
                  <option key={port} value={port} />
                ))}
              </datalist>
              {fieldErrors.portOfRegistry && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.portOfRegistry}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Gross Tonnage
              </label>
              <input
                type="text"
                value={form.grossTonnage}
                onChange={(e) =>
                  onChange({ ...form, grossTonnage: e.target.value })
                }
                placeholder="e.g. 9550"
                className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101D30]">
              Survey Remarks / Notations
            </label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => onChange({ ...form, remarks: e.target.value })}
              placeholder="Optional class notation, Algeria International Ship Registry endorsement, or notes"
              className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#F1F4F7] pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-[6px] border border-[#DFE4E8] px-4 py-2 text-sm font-semibold text-[#526174] hover:border-[#101D30] hover:text-[#101D30]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-[6px] bg-[#0D4D56] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#083B43] disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : isEditing
                  ? "Update & Refresh QR"
                  : "Save & Generate QR"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
