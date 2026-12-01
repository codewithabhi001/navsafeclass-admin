"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  QrCode,
  Ship,
  Sparkles,
  X,
} from "lucide-react";
import {
  createCompany,
  type CertificatePayload,
  type CertificateRecord,
  type CertificateStatus,
  type CompanyRecord,
  type VesselRecord,
} from "@/lib/api";
import {
  CERTIFICATE_CATEGORIES,
  CERTIFICATE_TEMPLATES,
  CERTIFICATE_TYPE_PRESETS,
  PORT_OF_REGISTRY_PRESETS,
  getNextCertificateNumber,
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
  companies?: CompanyRecord[];
  existingRecords?: CertificateRecord[];
  lastSavedRecord?: CertificateRecord | null;
  onChange: (next: CertificatePayload) => void;
  onClearFieldError: (field: keyof CertificatePayload) => void;
  onCompanyCreated?: () => Promise<void>;
  onOpenQr?: (record: CertificateRecord) => void;
  onUnauthorized?: () => void;
  onClose: () => void;
  onSubmit: (issueNext: boolean) => void;
}

const CUSTOM_OPTION_VALUE = "__CUSTOM__";
const NEW_COMPANY_VALUE = "__NEW_COMPANY__";
const NEW_VESSEL_VALUE = "__NEW_VESSEL__";

export function CertificateFormModal({
  open,
  isEditing,
  editingCertNumber,
  form,
  fieldErrors,
  formError,
  saving,
  companies = [],
  existingRecords = [],
  lastSavedRecord = null,
  onChange,
  onClearFieldError,
  onCompanyCreated,
  onOpenQr,
  onUnauthorized,
  onClose,
  onSubmit,
}: CertificateFormModalProps) {
  const [customCertInputOpen, setCustomCertInputOpen] = useState(false);
  const [quickCompanyOpen, setQuickCompanyOpen] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState("");
  const [newCompanyPort, setNewCompanyPort] = useState(
    PORT_OF_REGISTRY_PRESETS[0]
  );
  const [creatingCompany, setCreatingCompany] = useState(false);
  const [quickCompanyErr, setQuickCompanyErr] = useState<string | null>(null);

  const companyNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of companies) {
      map.set(c.name.trim().toLowerCase(), c.name.trim());
    }
    for (const r of existingRecords) {
      const owner = r.ownerClient?.trim();
      if (owner && !map.has(owner.toLowerCase())) {
        map.set(owner.toLowerCase(), owner);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [companies, existingRecords]);

  const selectedCompanyRecord = useMemo(() => {
    const current = form.ownerClient.trim().toLowerCase();
    if (!current) return null;
    return (
      companies.find((c) => c.name.trim().toLowerCase() === current) ?? null
    );
  }, [companies, form.ownerClient]);

  const availableVessels = useMemo(() => {
    const map = new Map<
      string,
      {
        vesselName: string;
        imoNumber: string;
        ownerClient: string;
        portOfRegistry: string;
        grossTonnage: string;
      }
    >();

    const currentOwnerLower = form.ownerClient.trim().toLowerCase();

    const addCandidate = (v: {
      vesselName: string;
      imoNumber: string;
      ownerClient: string;
      portOfRegistry: string;
      grossTonnage: string;
    }) => {
      if (
        currentOwnerLower &&
        v.ownerClient.trim().toLowerCase() !== currentOwnerLower
      ) {
        return;
      }
      const key = `${v.imoNumber.trim()}|${v.vesselName.trim().toUpperCase()}`;
      if (!map.has(key)) {
        map.set(key, v);
      }
    };

    for (const c of companies) {
      for (const v of c.vessels as VesselRecord[]) {
        addCandidate({
          vesselName: v.vesselName,
          imoNumber: v.imoNumber,
          ownerClient: c.name,
          portOfRegistry: v.portOfRegistry || c.defaultPort,
          grossTonnage: v.grossTonnage,
        });
      }
    }

    for (const rec of existingRecords) {
      addCandidate({
        vesselName: rec.vesselName,
        imoNumber: rec.imoNumber,
        ownerClient: rec.ownerClient,
        portOfRegistry: rec.portOfRegistry,
        grossTonnage: rec.grossTonnage,
      });
    }

    return Array.from(map.values()).sort((a, b) =>
      a.vesselName.localeCompare(b.vesselName)
    );
  }, [companies, existingRecords, form.ownerClient]);

  const issuedTypesForCurrentVessel = useMemo(() => {
    const imo = form.imoNumber.trim();
    if (!imo) return new Set<string>();
    return new Set(
      existingRecords
        .filter((r) => r.imoNumber.trim() === imo)
        .map((r) => r.certificateType.trim().toLowerCase())
    );
  }, [existingRecords, form.imoNumber]);

  const allPorts = useMemo(() => {
    const set = new Set<string>(PORT_OF_REGISTRY_PRESETS);
    for (const rec of existingRecords) {
      if (rec.portOfRegistry?.trim()) set.add(rec.portOfRegistry.trim());
    }
    return Array.from(set);
  }, [existingRecords]);

  if (!open) return null;

  const matchesPreset = CERTIFICATE_TYPE_PRESETS.includes(form.certificateType);
  const showCustomCertInput =
    customCertInputOpen ||
    (Boolean(form.certificateType.trim()) && !matchesPreset);
  const selectCertValue = showCustomCertInput
    ? CUSTOM_OPTION_VALUE
    : matchesPreset
      ? form.certificateType
      : CERTIFICATE_TYPE_PRESETS[0];

  const matchedCompanyDropdownValue =
    companyNames.find(
      (n) => n.toLowerCase() === form.ownerClient.trim().toLowerCase()
    ) ?? NEW_COMPANY_VALUE;

  const matchedVesselDropdownValue =
    availableVessels.find(
      (v) =>
        v.imoNumber.trim() === form.imoNumber.trim() &&
        v.vesselName.trim().toUpperCase() ===
          form.vesselName.trim().toUpperCase()
    )?.imoNumber ?? NEW_VESSEL_VALUE;

  const handleClose = () => {
    setCustomCertInputOpen(false);
    setQuickCompanyOpen(false);
    setQuickCompanyErr(null);
    onClose();
  };

  const handleSelectCompanyDropdown = (val: string) => {
    if (val === NEW_COMPANY_VALUE) {
      onChange({
        ...form,
        ownerClient: "",
      });
      return;
    }

    const companyObj = companies.find(
      (c) => c.name.trim().toLowerCase() === val.toLowerCase()
    );
    const firstVessel = companyObj?.vessels?.[0];

    onChange({
      ...form,
      ownerClient: val,
      portOfRegistry:
        firstVessel?.portOfRegistry ||
        companyObj?.defaultPort ||
        form.portOfRegistry,
      vesselName: firstVessel ? firstVessel.vesselName : "",
      imoNumber: firstVessel ? firstVessel.imoNumber : "",
      grossTonnage: firstVessel ? firstVessel.grossTonnage : "",
    });
    onClearFieldError("ownerClient");
    if (firstVessel) {
      onClearFieldError("vesselName");
      onClearFieldError("imoNumber");
      onClearFieldError("portOfRegistry");
    }
  };

  const handleSaveQuickCompany = async () => {
    const trimmed = newCompanyName.trim();
    if (trimmed.length < 2) {
      setQuickCompanyErr("Enter at least 2 characters for the company name.");
      return;
    }
    setQuickCompanyErr(null);
    setCreatingCompany(true);
    try {
      const created = await createCompany({
        name: trimmed,
        defaultPort: newCompanyPort,
      });
      onChange({
        ...form,
        ownerClient: created.name,
        portOfRegistry: created.defaultPort || form.portOfRegistry,
      });
      onClearFieldError("ownerClient");
      setNewCompanyName("");
      setQuickCompanyOpen(false);
      if (onCompanyCreated) {
        await onCompanyCreated();
      }
    } catch (err) {
      if (
        err instanceof Error &&
        "status" in err &&
        (err as { status: number }).status === 401
      ) {
        onUnauthorized?.();
        return;
      }
      setQuickCompanyErr(
        err instanceof Error ? err.message : "Failed to save company."
      );
    } finally {
      setCreatingCompany(false);
    }
  };

  const handleSelectVesselDropdown = (imoVal: string) => {
    if (imoVal === NEW_VESSEL_VALUE) {
      onChange({
        ...form,
        vesselName: "",
        imoNumber: "",
        grossTonnage: "",
        portOfRegistry:
          selectedCompanyRecord?.defaultPort || form.portOfRegistry,
      });
      return;
    }

    const match = availableVessels.find((v) => v.imoNumber === imoVal);
    if (!match) return;
    onChange({
      ...form,
      ownerClient: match.ownerClient || form.ownerClient,
      vesselName: match.vesselName,
      imoNumber: match.imoNumber,
      portOfRegistry: match.portOfRegistry || form.portOfRegistry,
      grossTonnage: match.grossTonnage || "",
    });
    onClearFieldError("vesselName");
    onClearFieldError("imoNumber");
    onClearFieldError("ownerClient");
    onClearFieldError("portOfRegistry");
  };

  const handleSelectCertType = (nextVal: string) => {
    if (nextVal === CUSTOM_OPTION_VALUE) {
      setCustomCertInputOpen(true);
      onChange({
        ...form,
        certificateType: matchesPreset ? "" : form.certificateType,
      });
      return;
    }

    setCustomCertInputOpen(false);
    const shouldUpdateNumber =
      !isEditing && isAutoCertPrefix(form.certificateNumber);
    onChange({
      ...form,
      certificateType: nextVal,
      certificateNumber: shouldUpdateNumber
        ? getNextCertificateNumber(nextVal, existingRecords)
        : form.certificateNumber,
    });
    if (fieldErrors.certificateType) onClearFieldError("certificateType");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/65 p-4 backdrop-blur-xs print:hidden">
      <div
        data-lenis-prevent
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b-2 border-[#B88628] bg-[#062B40] px-6 py-4 text-white">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#F2C46D]">
              SEQUENCE ISSUANCE · COMPANY &rarr; VESSEL &rarr; CERTIFICATE (22
              FORMATS)
            </div>
            <h2 className="text-lg font-bold text-white">
              {isEditing && editingCertNumber
                ? `Edit Certificate (${editingCertNumber})`
                : "Issue Vessel Certificate & QR"}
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(false);
          }}
          noValidate
          className="space-y-5 p-6"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
            >
              {formError}
            </div>
          )}

          {!isEditing && lastSavedRecord && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Issued{" "}
                  <strong className="font-mono">
                    {lastSavedRecord.certificateNumber}
                  </strong>{" "}
                  ({lastSavedRecord.certificateType}) for{" "}
                  <strong>{lastSavedRecord.vesselName}</strong>. Ready for next
                  certificate below!
                </span>
              </div>
              {onOpenQr && (
                <button
                  type="button"
                  onClick={() => onOpenQr(lastSavedRecord)}
                  className="inline-flex items-center gap-1 rounded-[5px] bg-[#0D4D56] px-2.5 py-1 font-semibold text-white hover:bg-[#083B43]"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#F2C46D]" />
                  <span>Open QR</span>
                </button>
              )}
            </div>
          )}

          {/* STEP 1: COMPANY / CLIENT SELECTION */}
          <div className="rounded-xl border border-[#DFE4E8] bg-[#F8FAFC] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#062B40] font-mono text-[10px] font-bold text-[#F2C46D]">
                  1
                </span>
                <Building2 className="h-4 w-4 text-[#0D4D56]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#062B40]">
                  Company / Client Owner <span className="text-red-600">*</span>
                </span>
              </div>

              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setQuickCompanyOpen((prev) => !prev)}
                  className="text-xs font-semibold text-[#0D4D56] underline-offset-2 hover:underline"
                >
                  {quickCompanyOpen
                    ? "Close Quick Add"
                    : "+ Quick Add New Client / Company"}
                </button>
              )}
            </div>

            {quickCompanyOpen && (
              <div className="mt-3 space-y-2.5 rounded-lg border border-[#0D4D56]/30 bg-white p-3">
                <div className="text-[11px] font-bold text-[#062B40]">
                  Register New Company in Fleet Database:
                </div>
                {quickCompanyErr && (
                  <div className="text-xs font-medium text-red-600">
                    {quickCompanyErr}
                  </div>
                )}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newCompanyName}
                    onChange={(e) => setNewCompanyName(e.target.value)}
                    placeholder="New Company / Client Name"
                    className="rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-xs focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  />
                  <select
                    value={newCompanyPort}
                    onChange={(e) => setNewCompanyPort(e.target.value)}
                    className="rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-xs focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  >
                    {PORT_OF_REGISTRY_PRESETS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={creatingCompany}
                    onClick={() => void handleSaveQuickCompany()}
                    className="rounded-[6px] bg-[#0D4D56] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#083B43] disabled:opacity-60"
                  >
                    {creatingCompany ? "Adding..." : "Save & Select Company"}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#526174]">
                  Select Registered Company / Client
                </label>
                <select
                  aria-label="Company dropdown"
                  value={matchedCompanyDropdownValue}
                  onChange={(e) => handleSelectCompanyDropdown(e.target.value)}
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-white px-3 py-2 text-sm font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
                >
                  <option value={NEW_COMPANY_VALUE}>
                    {companyNames.length > 0
                      ? "-- Type or Enter Company Name Manually --"
                      : "-- No Saved Companies Yet (Type Name Right) --"}
                  </option>
                  {companyNames.map((company) => (
                    <option key={company} value={company}>
                      {company}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#526174]">
                  Company / Client Name on Certificate{" "}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.ownerClient}
                  onChange={(e) => {
                    onChange({ ...form, ownerClient: e.target.value });
                    if (fieldErrors.ownerClient) {
                      onClearFieldError("ownerClient");
                    }
                  }}
                  placeholder="Shipping Company / Client Name"
                  className={`mt-1 w-full rounded-[6px] border bg-white px-3 py-2 text-sm focus:outline-none ${
                    fieldErrors.ownerClient
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#DFE4E8] focus:border-[#0D4D56]"
                  }`}
                />
                {fieldErrors.ownerClient && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {fieldErrors.ownerClient}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* STEP 2: VESSEL PARTICULARS (FILTERED BY COMPANY) */}
          <div className="rounded-xl border border-[#DFE4E8] bg-[#F8FAFC] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#062B40] font-mono text-[10px] font-bold text-[#F2C46D]">
                  2
                </span>
                <Ship className="h-4 w-4 text-[#B88628]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#062B40]">
                  Vessel Particulars
                </span>
              </div>
              <span className="text-[11px] text-[#526174]">
                {form.ownerClient.trim()
                  ? `Showing vessels for ${form.ownerClient.trim()}`
                  : "All registered fleet vessels"}
              </span>
            </div>

            <div className="mt-3">
              <label className="block text-[11px] font-semibold text-[#526174]">
                Select Vessel (Auto-fills Name, IMO, Port &amp; GT)
              </label>
              <select
                aria-label="Vessel dropdown"
                value={matchedVesselDropdownValue}
                onChange={(e) => handleSelectVesselDropdown(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-white px-3 py-2 text-sm font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
              >
                <option value={NEW_VESSEL_VALUE}>
                  {availableVessels.length > 0
                    ? "-- Enter / Add New Vessel Manually Below --"
                    : "-- Enter New Vessel Details Below (Auto-saved on Issue) --"}
                </option>
                {availableVessels.map((v) => (
                  <option
                    key={`${v.imoNumber}|${v.vesselName}`}
                    value={v.imoNumber}
                  >
                    {v.vesselName} (IMO {v.imoNumber}) —{" "}
                    {v.ownerClient || "Unassigned"}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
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
                  className={`mt-1 w-full rounded-[6px] border bg-white px-3 py-2 text-sm focus:outline-none ${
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
                  placeholder="7-digit IMO"
                  className={`mt-1 w-full rounded-[6px] border bg-white px-3 py-2 font-mono text-sm focus:outline-none ${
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
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-white px-3 py-2 text-sm focus:border-[#0D4D56] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3">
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
                className={`mt-1 w-full rounded-[6px] border bg-white px-3 py-2 text-sm focus:outline-none ${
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
          </div>

          {/* STEP 3: CERTIFICATE TYPE & AUTO-SEQUENCED NUMBER */}
          <div className="rounded-xl border border-[#DFE4E8] bg-white p-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#062B40] font-mono text-[10px] font-bold text-[#F2C46D]">
                3
              </span>
              <Sparkles className="h-4 w-4 text-[#0D4D56]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#062B40]">
                Certificate Type &amp; Sequence Number
              </span>
            </div>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#101D30]">
                  Certificate Type (All 22 Formats){" "}
                  <span className="text-red-600">*</span>
                </label>
                <select
                  aria-label="Certificate Type"
                  value={selectCertValue}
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
                      ).map((tpl) => {
                        const alreadyIssued = issuedTypesForCurrentVessel.has(
                          tpl.title.toLowerCase()
                        );
                        return (
                          <option key={tpl.code} value={tpl.title}>
                            {tpl.code}. {tpl.title}
                            {alreadyIssued ? " ✓ (Issued)" : ""}
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
                  <option value={CUSTOM_OPTION_VALUE}>
                    Custom / Manual Certificate Type...
                  </option>
                </select>

                {showCustomCertInput && (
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
                  placeholder="e.g. NV-COC-2026-001"
                  className={`mt-1 w-full rounded-[6px] border bg-[#F8F9FA] px-3 py-2 font-mono text-sm font-semibold focus:bg-white focus:outline-none ${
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

            <div className="mt-3 grid gap-4 sm:grid-cols-3">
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

            <div className="mt-3">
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
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#F1F4F7] pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-[6px] border border-[#DFE4E8] px-4 py-2 text-sm font-semibold text-[#526174] hover:border-[#101D30] hover:text-[#101D30]"
            >
              {lastSavedRecord ? "Done" : "Cancel"}
            </button>

            {isEditing ? (
              <button
                type="submit"
                disabled={saving}
                className="rounded-[6px] bg-[#0D4D56] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#083B43] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Update & Refresh QR"}
              </button>
            ) : (
              <>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-[6px] border border-[#0D4D56] bg-white px-4 py-2 text-sm font-semibold text-[#0D4D56] transition-colors hover:bg-[#EFF7F8] disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save & View QR"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onSubmit(true)}
                  className="rounded-[6px] bg-[#062B40] px-5 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0D4D56] disabled:opacity-60"
                >
                  {saving
                    ? "Issuing..."
                    : "Save & Issue Next Certificate →"}
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
