"use client";

import React from "react";
import { X } from "lucide-react";
import type { CertificatePayload, CertificateStatus } from "@/lib/api";
import {
  CERTIFICATE_TYPE_PRESETS,
  PORT_OF_REGISTRY_PRESETS,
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
  onChange: (next: CertificatePayload) => void;
  onClearFieldError: (field: keyof CertificatePayload) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CertificateFormModal({
  open,
  isEditing,
  editingCertNumber,
  form,
  fieldErrors,
  formError,
  saving,
  onChange,
  onClearFieldError,
  onClose,
  onSubmit,
}: CertificateFormModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/65 p-4 backdrop-blur-xs print:hidden">
      <div
        data-lenis-prevent
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b-2 border-[#B88628] bg-[#062B40] px-6 py-4 text-white">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#F2C46D]">
              VESSEL CLASSIFICATION REGISTRY
            </div>
            <h2 className="text-lg font-bold text-white">
              {isEditing && editingCertNumber
                ? `Edit Certificate (${editingCertNumber})`
                : "Issue New Vessel Certificate"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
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
                placeholder="Vessel Name"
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
                placeholder="Certificate Number"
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
            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Certificate Type <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                list="cert-type-presets"
                value={form.certificateType}
                onChange={(e) => {
                  onChange({ ...form, certificateType: e.target.value });
                  if (fieldErrors.certificateType) {
                    onClearFieldError("certificateType");
                  }
                }}
                className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 text-sm focus:bg-white focus:outline-none ${
                  fieldErrors.certificateType
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#DFE4E8] focus:border-[#0D4D56]"
                }`}
              />
              <datalist id="cert-type-presets">
                {CERTIFICATE_TYPE_PRESETS.map((preset) => (
                  <option key={preset} value={preset} />
                ))}
              </datalist>
              {fieldErrors.certificateType && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {fieldErrors.certificateType}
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
              <label className="block text-xs font-semibold text-[#101D30]">
                Port of Registry
              </label>
              <input
                type="text"
                list="port-registry-presets"
                value={form.portOfRegistry}
                onChange={(e) =>
                  onChange({ ...form, portOfRegistry: e.target.value })
                }
                className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
              />
              <datalist id="port-registry-presets">
                {PORT_OF_REGISTRY_PRESETS.map((port) => (
                  <option key={port} value={port} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101D30]">
                Client / Vessel Owner
              </label>
              <input
                type="text"
                value={form.ownerClient}
                onChange={(e) =>
                  onChange({ ...form, ownerClient: e.target.value })
                }
                placeholder="Shipping Company"
                className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
              />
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
                placeholder="Gross Tonnage"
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
              placeholder="Optional class notation or endorsement notes"
              className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#F1F4F7] pt-4">
            <button
              type="button"
              onClick={onClose}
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
