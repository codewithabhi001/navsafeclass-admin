"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileBadge2,
  Globe2,
  Layers,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Ship,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  createCompany,
  createVessel,
  deleteCompany,
  deleteVessel,
  updateCompany,
  updateVessel,
  type CertificatePayload,
  type CertificateRecord,
  type CompanyPayload,
  type CompanyRecord,
  type VesselPayload,
  type VesselRecord,
} from "@/lib/api";
import {
  CERTIFICATE_TEMPLATES,
  PORT_OF_REGISTRY_PRESETS,
  getNextCertificateNumber,
  getNextUnissuedCertificateType,
  getTemplateByTitle,
} from "@/lib/constants";
import type { BatchTargetVessel } from "@/components/BatchIssueModal";
import { ConfirmModal } from "@/components/ConfirmModal";

interface CompaniesTabProps {
  companies: CompanyRecord[];
  certificates: CertificateRecord[];
  loading: boolean;
  createCompanyOpen: boolean;
  onOpenCreateCompany: () => void;
  onCloseCreateCompany: () => void;
  onRefresh: () => Promise<void>;
  onOpenIssueSingle: (overrides?: Partial<CertificatePayload>) => void;
  onOpenBatchIssue: (target: BatchTargetVessel) => void;
  onOpenQr: (item: CertificateRecord) => void;
  onOpenEditCert: (item: CertificateRecord) => void;
  onOpenDeleteCert: (item: CertificateRecord) => void;
  onUnauthorized: () => void;
}

function isAuthFailure(err: unknown): boolean {
  return (
    err instanceof Error &&
    "status" in err &&
    (err as { status: number }).status === 401
  );
}

export function CompaniesTab({
  companies,
  certificates,
  loading,
  createCompanyOpen,
  onOpenCreateCompany,
  onCloseCreateCompany,
  onRefresh,
  onOpenIssueSingle,
  onOpenBatchIssue,
  onOpenQr,
  onOpenEditCert,
  onOpenDeleteCert,
  onUnauthorized,
}: CompaniesTabProps) {
  const [companySearch, setCompanySearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(
    null
  );
  const [expandedPendingVesselIds, setExpandedPendingVesselIds] = useState<
    Record<number, boolean>
  >({});

  // Add / Edit Company Modal
  const [editingCompany, setEditingCompany] = useState<CompanyRecord | null>(
    null
  );
  const [companyForm, setCompanyForm] = useState<CompanyPayload>({
    name: "",
    contactPerson: "",
    email: "",
    phone: "",
    country: "",
    defaultPort: PORT_OF_REGISTRY_PRESETS[0],
    address: "",
    notes: "",
  });
  const [companyError, setCompanyError] = useState<string | null>(null);
  const [savingCompany, setSavingCompany] = useState(false);

  // Add / Edit Vessel Modal
  const [vesselModalOpen, setVesselModalOpen] = useState(false);
  const [editingVessel, setEditingVessel] = useState<VesselRecord | null>(null);
  const [vesselForm, setVesselForm] = useState<VesselPayload>({
    companyId: 0,
    vesselName: "",
    imoNumber: "",
    portOfRegistry: PORT_OF_REGISTRY_PRESETS[0],
    grossTonnage: "",
    vesselType: "",
  });
  const [vesselError, setVesselError] = useState<string | null>(null);
  const [savingVessel, setSavingVessel] = useState(false);

  // Confirmations
  const [confirmDeleteCompany, setConfirmDeleteCompany] =
    useState<CompanyRecord | null>(null);
  const [deletingCompany, setDeletingCompany] = useState(false);
  const [confirmDeleteVessel, setConfirmDeleteVessel] =
    useState<VesselRecord | null>(null);
  const [deletingVessel, setDeletingVessel] = useState(false);

  const filteredCompanies = useMemo(() => {
    const q = companySearch.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.contactPerson.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.vessels.some(
          (v) =>
            v.vesselName.toLowerCase().includes(q) ||
            v.imoNumber.toLowerCase().includes(q)
        )
    );
  }, [companies, companySearch]);

  const activeCompany = useMemo(() => {
    if (companies.length === 0) return null;
    if (selectedCompanyId !== null) {
      const matched = companies.find((c) => c.id === selectedCompanyId);
      if (matched) return matched;
    }
    return filteredCompanies[0] ?? companies[0];
  }, [companies, filteredCompanies, selectedCompanyId]);

  const totalVessels = useMemo(
    () => companies.reduce((sum, c) => sum + c.vessels.length, 0),
    [companies]
  );

  const certsByImo = useMemo(() => {
    const map = new Map<string, CertificateRecord[]>();
    for (const cert of certificates) {
      const imo = cert.imoNumber.trim();
      const bucket = map.get(imo);
      if (bucket) {
        bucket.push(cert);
      } else {
        map.set(imo, [cert]);
      }
    }
    return map;
  }, [certificates]);

  const companyModalVisible = createCompanyOpen || editingCompany !== null;

  const openAddCompanyModal = () => {
    setEditingCompany(null);
    setCompanyForm({
      name: "",
      contactPerson: "",
      email: "",
      phone: "",
      country: "",
      defaultPort: PORT_OF_REGISTRY_PRESETS[0],
      address: "",
      notes: "",
    });
    setCompanyError(null);
    onOpenCreateCompany();
  };

  const openEditCompanyModal = (company: CompanyRecord) => {
    onCloseCreateCompany();
    setEditingCompany(company);
    setCompanyForm({
      name: company.name,
      contactPerson: company.contactPerson,
      email: company.email,
      phone: company.phone,
      country: company.country,
      defaultPort: company.defaultPort || PORT_OF_REGISTRY_PRESETS[0],
      address: company.address,
      notes: company.notes,
    });
    setCompanyError(null);
  };

  const closeCompanyModal = () => {
    setEditingCompany(null);
    setCompanyError(null);
    onCloseCreateCompany();
  };

  const handleSubmitCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompanyError(null);
    if (companyForm.name.trim().length < 2) {
      setCompanyError("Enter a valid company or client name.");
      return;
    }

    setSavingCompany(true);
    try {
      const saved = editingCompany
        ? await updateCompany(editingCompany.id, companyForm)
        : await createCompany(companyForm);
      setSelectedCompanyId(saved.id);
      closeCompanyModal();
      await onRefresh();
    } catch (err) {
      if (isAuthFailure(err)) {
        onUnauthorized();
        return;
      }
      setCompanyError(
        err instanceof Error ? err.message : "Failed to save company."
      );
    } finally {
      setSavingCompany(false);
    }
  };

  const openAddVesselModal = (company: CompanyRecord) => {
    setEditingVessel(null);
    setVesselForm({
      companyId: company.id,
      vesselName: "",
      imoNumber: "",
      portOfRegistry: company.defaultPort || PORT_OF_REGISTRY_PRESETS[0],
      grossTonnage: "",
      vesselType: "",
    });
    setVesselError(null);
    setVesselModalOpen(true);
  };

  const openEditVesselModal = (vessel: VesselRecord) => {
    setEditingVessel(vessel);
    setVesselForm({
      companyId: vessel.companyId,
      vesselName: vessel.vesselName,
      imoNumber: vessel.imoNumber,
      portOfRegistry: vessel.portOfRegistry || PORT_OF_REGISTRY_PRESETS[0],
      grossTonnage: vessel.grossTonnage,
      vesselType: vessel.vesselType,
    });
    setVesselError(null);
    setVesselModalOpen(true);
  };

  const handleSubmitVessel = async (e: React.FormEvent) => {
    e.preventDefault();
    setVesselError(null);
    if (!vesselForm.companyId) {
      setVesselError("Select a company first.");
      return;
    }
    if (vesselForm.vesselName.trim().length < 2) {
      setVesselError("Enter a valid vessel name.");
      return;
    }
    if (!/^\d{7}$/.test(vesselForm.imoNumber.trim())) {
      setVesselError("IMO Number must be exactly 7 digits.");
      return;
    }

    setSavingVessel(true);
    try {
      if (editingVessel) {
        await updateVessel(editingVessel.id, vesselForm);
      } else {
        await createVessel(vesselForm);
      }
      setVesselModalOpen(false);
      setEditingVessel(null);
      await onRefresh();
    } catch (err) {
      if (isAuthFailure(err)) {
        onUnauthorized();
        return;
      }
      setVesselError(
        err instanceof Error ? err.message : "Failed to save vessel."
      );
    } finally {
      setSavingVessel(false);
    }
  };

  const handleConfirmDeleteCompany = async () => {
    if (!confirmDeleteCompany) return;
    setDeletingCompany(true);
    try {
      await deleteCompany(confirmDeleteCompany.id);
      if (selectedCompanyId === confirmDeleteCompany.id) {
        setSelectedCompanyId(null);
      }
      setConfirmDeleteCompany(null);
      await onRefresh();
    } catch (err) {
      if (isAuthFailure(err)) {
        onUnauthorized();
        return;
      }
    } finally {
      setDeletingCompany(false);
    }
  };

  const handleConfirmDeleteVessel = async () => {
    if (!confirmDeleteVessel) return;
    setDeletingVessel(true);
    try {
      await deleteVessel(confirmDeleteVessel.id);
      setConfirmDeleteVessel(null);
      await onRefresh();
    } catch (err) {
      if (isAuthFailure(err)) {
        onUnauthorized();
        return;
      }
    } finally {
      setDeletingVessel(false);
    }
  };

  const issueNextForVessel = (
    company: CompanyRecord,
    vessel: VesselRecord,
    specificCertType?: string
  ) => {
    const nextType =
      specificCertType ||
      getNextUnissuedCertificateType(vessel.imoNumber, certificates);
    const nextNumber = getNextCertificateNumber(nextType, certificates);
    onOpenIssueSingle({
      ownerClient: company.name,
      vesselName: vessel.vesselName,
      imoNumber: vessel.imoNumber,
      portOfRegistry:
        vessel.portOfRegistry ||
        company.defaultPort ||
        PORT_OF_REGISTRY_PRESETS[0],
      grossTonnage: vessel.grossTonnage,
      certificateType: nextType,
      certificateNumber: nextNumber,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-[2px] w-6 rounded-full bg-[#B88628]" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0D4D56]">
              Client &amp; Fleet Hub
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#062B40] sm:text-[26px]">
            Companies, Clients &amp; Fleet Registry
          </h1>
          <p className="mt-1 text-sm text-[#526174]">
            Step 1: Register shipping companies · Step 2: Add fleet vessels ·
            Step 3: Issue single or batch certificates (All 22 formats).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void onRefresh()}
            aria-label="Refresh companies and fleet"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#DFE4E8] bg-white text-[#526174] hover:border-[#0D4D56] hover:text-[#0D4D56]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={openAddCompanyModal}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#062B40] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0D4D56]"
          >
            <Plus className="h-4 w-4 text-[#F2C46D]" />
            <span>Add Company / Client</span>
          </button>
        </div>
      </div>

      {/* Compact Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#DFE4E8] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#526174]">
                Registered Companies / Clients
              </div>
              <div className="mt-1.5 font-mono text-2xl font-extrabold text-[#062B40]">
                {companies.length}
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#062B40] text-[#F2C46D]">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#0D4D56]/25 bg-gradient-to-br from-white to-[#EFF7F8] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0D4D56]">
                Registered Fleet Vessels
              </div>
              <div className="mt-1.5 font-mono text-2xl font-extrabold text-[#0D4D56]">
                {totalVessels}
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D4D56] text-white">
              <Ship className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#B88628]/35 bg-gradient-to-br from-white to-[#FFFBF2] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9A6B16]">
                Issued Certificates
              </div>
              <div className="mt-1.5 font-mono text-2xl font-extrabold text-[#9A6B16]">
                {certificates.length}
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2C46D]/35 text-[#8C6214]">
              <FileBadge2 className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      {companies.length === 0 ? (
        <div className="rounded-2xl border border-[#DFE4E8] bg-white px-6 py-14 text-center shadow-sm">
          <div className="mx-auto flex max-w-md flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#062B40] text-[#F2C46D] shadow-xs">
              <Building2 className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#062B40]">
              No Companies or Clients Registered Yet
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#526174]">
              Add your first shipping company / client once. Its vessels and
              company details will immediately appear in all certificate issuance
              dropdowns — ready for sequential or batch certificate creation.
            </p>
            <button
              type="button"
              onClick={openAddCompanyModal}
              className="mt-5 inline-flex items-center gap-2 rounded-[6px] bg-[#0D4D56] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#083B43]"
            >
              <Plus className="h-4 w-4 text-[#F2C46D]" />
              <span>Add First Company / Client</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Panel: Company Directory */}
          <div className="space-y-3 lg:col-span-4">
            <div className="rounded-xl border border-[#DFE4E8] bg-white p-3 shadow-xs">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  placeholder="Search company, vessel, or IMO..."
                  className="w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] py-2 pl-9 pr-3 text-xs text-[#101D30] focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredCompanies.length === 0 ? (
                <div className="rounded-xl border border-[#DFE4E8] bg-white p-6 text-center text-xs text-[#526174]">
                  No company matched &ldquo;{companySearch}&rdquo;.
                </div>
              ) : (
                filteredCompanies.map((company) => {
                  const isSelected = activeCompany?.id === company.id;
                  return (
                    <button
                      key={company.id}
                      type="button"
                      onClick={() => setSelectedCompanyId(company.id)}
                      className={`w-full rounded-xl border p-4 text-left transition-all ${
                        isSelected
                          ? "border-[#0D4D56] bg-[#EFF7F8]/80 shadow-sm ring-1 ring-[#0D4D56]/25"
                          : "border-[#DFE4E8] bg-white hover:border-[#0D4D56]/40 hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-heading text-sm font-extrabold text-[#062B40]">
                            {company.name}
                          </div>
                          {(company.contactPerson || company.country) && (
                            <div className="mt-0.5 truncate text-xs text-[#526174]">
                              {[company.contactPerson, company.country]
                                .filter(Boolean)
                                .join(" · ")}
                            </div>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                            isSelected
                              ? "bg-[#062B40] text-[#F2C46D]"
                              : "bg-[#F1F5F9] text-[#334155]"
                          }`}
                        >
                          {company.vessels.length}{" "}
                          {company.vessels.length === 1 ? "Ship" : "Ships"}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] font-medium text-[#526174]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0 text-[#B88628]" />
                          <span className="truncate">{company.defaultPort}</span>
                        </span>
                        <span className="ml-2 shrink-0 font-mono font-bold text-[#0D4D56]">
                          {company.certificateCount} Certs
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel: Selected Company Workspace */}
          {activeCompany && (
            <div className="space-y-5 lg:col-span-8">
              {/* Company Profile & Actions Card */}
              <div className="rounded-2xl border border-[#DFE4E8] bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-4 border-b border-[#EEF2F5] pb-4 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#062B40] text-[#F2C46D] shadow-xs">
                      <Building2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="font-heading text-xl font-extrabold text-[#062B40]">
                        {activeCompany.name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#526174]">
                        {activeCompany.contactPerson && (
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3.5 w-3.5 text-[#0D4D56]" />
                            {activeCompany.contactPerson}
                          </span>
                        )}
                        {activeCompany.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3.5 w-3.5 text-[#0D4D56]" />
                            {activeCompany.email}
                          </span>
                        )}
                        {activeCompany.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5 text-[#0D4D56]" />
                            {activeCompany.phone}
                          </span>
                        )}
                        {activeCompany.country && (
                          <span className="inline-flex items-center gap-1">
                            <Globe2 className="h-3.5 w-3.5 text-[#B88628]" />
                            {activeCompany.country}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#526174]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#083B43]">
                          <MapPin className="h-3.5 w-3.5 text-[#B88628]" />
                          Default Registry: {activeCompany.defaultPort}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAddVesselModal(activeCompany)}
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0D4D56] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-[#083B43]"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#F2C46D]" />
                      <span>Add Vessel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenIssueSingle({
                          certificateScope: "COMPANY",
                          ownerClient: activeCompany.name,
                          portOfRegistry:
                            activeCompany.defaultPort ||
                            PORT_OF_REGISTRY_PRESETS[0],
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#062B40] bg-white px-3 py-2 text-xs font-semibold text-[#062B40] hover:bg-[#F8FAFC]"
                    >
                      <FileBadge2 className="h-3.5 w-3.5 text-[#B88628]" />
                      <span>+ Company Cert (DOC)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditCompanyModal(activeCompany)}
                      aria-label={`Edit ${activeCompany.name}`}
                      className="rounded-[6px] border border-[#DFE4E8] bg-white p-2 text-[#526174] hover:border-[#B88628] hover:text-[#B88628]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCompany(activeCompany)}
                      aria-label={`Delete ${activeCompany.name}`}
                      className="rounded-[6px] border border-[#DFE4E8] bg-white p-2 text-[#526174] hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {activeCompany.address && (
                  <p className="mt-3 text-xs text-[#64748B]">
                    Office / Registered Address: {activeCompany.address}
                  </p>
                )}
              </div>

              {/* Vessels & Certificates under Selected Company */}
              {activeCompany.vessels.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
                  <Ship className="mx-auto h-8 w-8 text-[#0D4D56]" />
                  <h3 className="mt-3 text-sm font-bold text-[#062B40]">
                    No Vessels Added for {activeCompany.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#526174]">
                    Add a vessel once (Vessel Name, 7-digit IMO, Port, GT) to
                    issue single or batch certificates across all 22 formats.
                  </p>
                  <button
                    type="button"
                    onClick={() => openAddVesselModal(activeCompany)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] bg-[#0D4D56] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083B43]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#F2C46D]" />
                    <span>Add First Vessel</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeCompany.vessels.map((vessel) => {
                    const vesselCerts =
                      certsByImo.get(vessel.imoNumber.trim()) ?? [];
                    const issuedTypeSet = new Set(
                      vesselCerts.map((c) =>
                        c.certificateType.trim().toLowerCase()
                      )
                    );
                    const missingTemplates = CERTIFICATE_TEMPLATES.filter(
                      (tpl) => !issuedTypeSet.has(tpl.title.toLowerCase())
                    );
                    const pendingExpanded = Boolean(
                      expandedPendingVesselIds[vessel.id]
                    );

                    return (
                      <div
                        key={vessel.id}
                        className="overflow-hidden rounded-2xl border border-[#DFE4E8] bg-white shadow-sm"
                      >
                        {/* Vessel Header */}
                        <div className="flex flex-col justify-between gap-3 border-b border-[#DFE4E8] bg-[#F8FAFC] px-5 py-4 xl:flex-row xl:items-center">
                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <Ship className="h-4 w-4 text-[#B88628]" />
                              <h3 className="font-heading text-base font-extrabold text-[#062B40]">
                                {vessel.vesselName}
                              </h3>
                              <span className="rounded-[5px] border border-[#0D4D56]/25 bg-[#EFF7F8] px-2.5 py-0.5 font-mono text-xs font-bold text-[#083B43]">
                                IMO {vessel.imoNumber}
                              </span>
                              {vessel.grossTonnage && (
                                <span className="rounded border border-[#DFE4E8] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#526174]">
                                  GT {vessel.grossTonnage}
                                </span>
                              )}
                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                                {vesselCerts.length}/22 Issued
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#526174]">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-[#B88628]" />
                                {vessel.portOfRegistry}
                              </span>
                              {vessel.vesselType && (
                                <span>Type: {vessel.vesselType}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                issueNextForVessel(activeCompany, vessel)
                              }
                              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0D4D56] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#083B43]"
                            >
                              <Plus className="h-3.5 w-3.5 text-[#F2C46D]" />
                              <span>Issue Next Cert</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenBatchIssue({
                                  companyName: activeCompany.name,
                                  vesselName: vessel.vesselName,
                                  imoNumber: vessel.imoNumber,
                                  portOfRegistry:
                                    vessel.portOfRegistry ||
                                    activeCompany.defaultPort ||
                                    PORT_OF_REGISTRY_PRESETS[0],
                                  grossTonnage: vessel.grossTonnage,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#062B40] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D4D56]"
                            >
                              <Layers className="h-3.5 w-3.5 text-[#F2C46D]" />
                              <span>Batch Issue (22)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditVesselModal(vessel)}
                              aria-label={`Edit vessel ${vessel.vesselName}`}
                              className="rounded-[6px] border border-[#DFE4E8] bg-white p-1.5 text-[#526174] hover:border-[#B88628] hover:text-[#B88628]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteVessel(vessel)}
                              aria-label={`Remove vessel ${vessel.vesselName}`}
                              className="rounded-[6px] border border-[#DFE4E8] bg-white p-1.5 text-[#526174] hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Vessel's Issued Certificates Table */}
                        {vesselCerts.length === 0 ? (
                          <div className="px-5 py-6 text-center text-xs text-[#526174]">
                            No certificates issued yet for{" "}
                            <strong className="text-[#101D30]">
                              {vessel.vesselName}
                            </strong>
                            . Use{" "}
                            <span className="font-semibold text-[#0D4D56]">
                              Issue Next Cert
                            </span>{" "}
                            for sequential entry or{" "}
                            <span className="font-semibold text-[#062B40]">
                              Batch Issue (22)
                            </span>{" "}
                            to generate multiple certificates at once.
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                              <thead>
                                <tr className="border-b border-[#EEF2F5] bg-[#FAFCFD] font-mono text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                                  <th className="px-4 py-2.5">Cert No.</th>
                                  <th className="px-4 py-2.5">
                                    Certificate Format
                                  </th>
                                  <th className="px-4 py-2.5">Issued</th>
                                  <th className="px-4 py-2.5">Valid Until</th>
                                  <th className="px-4 py-2.5">Status</th>
                                  <th className="px-4 py-2.5 text-right">
                                    Actions
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EEF2F5]">
                                {vesselCerts.map((cert) => {
                                  const tpl = getTemplateByTitle(
                                    cert.certificateType
                                  );
                                  return (
                                    <tr
                                      key={cert.id}
                                      className="hover:bg-[#F8FAFC]"
                                    >
                                      <td className="whitespace-nowrap px-4 py-3">
                                        <span className="inline-flex rounded-[5px] bg-[#062B40] px-2.5 py-1 font-mono text-[11px] font-bold text-[#F2C46D]">
                                          {cert.certificateNumber}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 font-semibold text-[#0D4D56]">
                                        <div className="flex items-center gap-2">
                                          {tpl && (
                                            <span className="rounded bg-[#062B40]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#062B40]">
                                              {tpl.code}
                                            </span>
                                          )}
                                          <span>{cert.certificateType}</span>
                                        </div>
                                      </td>
                                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[#526174]">
                                        {cert.issueDate}
                                      </td>
                                      <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-[#101D30]">
                                        {cert.validUntil}
                                      </td>
                                      <td className="whitespace-nowrap px-4 py-3">
                                        <span
                                          className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                                            cert.effectiveStatus === "VALID"
                                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                              : cert.effectiveStatus ===
                                                  "EXPIRED"
                                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                                : "border-red-200 bg-red-50 text-red-800"
                                          }`}
                                        >
                                          {cert.effectiveStatus}
                                        </span>
                                      </td>
                                      <td className="whitespace-nowrap px-4 py-3 text-right">
                                        <div className="inline-flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => onOpenQr(cert)}
                                            className="inline-flex items-center gap-1 rounded-[5px] bg-[#0D4D56] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#083B43]"
                                          >
                                            <QrCode className="h-3 w-3 text-[#F2C46D]" />
                                            <span>QR</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => onOpenEditCert(cert)}
                                            aria-label={`Edit ${cert.certificateNumber}`}
                                            className="rounded-[5px] border border-[#DFE4E8] bg-white p-1.5 text-[#526174] hover:border-[#B88628] hover:text-[#B88628]"
                                          >
                                            <Pencil className="h-3 w-3" />
                                          </button>
                                          <a
                                            href={cert.qrTargetUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`Verify ${cert.certificateNumber}`}
                                            className="rounded-[5px] border border-[#DFE4E8] bg-white p-1.5 text-[#526174] hover:border-[#0D4D56] hover:text-[#0D4D56]"
                                          >
                                            <ExternalLink className="h-3 w-3" />
                                          </a>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onOpenDeleteCert(cert)
                                            }
                                            aria-label={`Delete ${cert.certificateNumber}`}
                                            className="rounded-[5px] border border-[#DFE4E8] bg-white p-1.5 text-[#526174] hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {/* Collapsible Quick Missing Formats Drawer */}
                        {missingTemplates.length > 0 && (
                          <div className="border-t border-[#EEF2F5] bg-[#FAFCFD] px-5 py-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPendingVesselIds((prev) => ({
                                  ...prev,
                                  [vessel.id]: !prev[vessel.id],
                                }))
                              }
                              className="flex w-full items-center justify-between text-xs font-semibold text-[#0D4D56] hover:text-[#062B40]"
                            >
                              <span>
                                Pending Official Formats (
                                {missingTemplates.length} remaining) — click any
                                to issue immediately
                              </span>
                              {pendingExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>

                            {pendingExpanded && (
                              <div className="mt-2.5 flex flex-wrap gap-1.5 pb-1">
                                {missingTemplates.map((tpl) => (
                                  <button
                                    key={tpl.code}
                                    type="button"
                                    onClick={() =>
                                      issueNextForVessel(
                                        activeCompany,
                                        vessel,
                                        tpl.title
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-[5px] border border-[#DFE4E8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#101D30] transition-colors hover:border-[#0D4D56] hover:bg-[#EFF7F8] hover:text-[#0D4D56]"
                                  >
                                    <Plus className="h-3 w-3 text-[#B88628]" />
                                    <span className="font-mono font-bold text-[#062B40]">
                                      {tpl.code}
                                    </span>
                                    <span>{tpl.title}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Company Modal */}
      {companyModalVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/65 p-4 backdrop-blur-xs print:hidden">
          <div
            data-lenis-prevent
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b-2 border-[#B88628] bg-[#062B40] px-6 py-4 text-white">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#F2C46D]">
                  CLIENT / OWNER ACCOUNT
                </div>
                <h2 className="text-lg font-bold">
                  {editingCompany
                    ? `Edit Company (${editingCompany.name})`
                    : "Register New Company / Client"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCompanyModal}
                aria-label="Close company modal"
                className="rounded-[6px] p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitCompany(e)}
              className="space-y-4 p-6"
            >
              {companyError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
                >
                  {companyError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#101D30]">
                  Company / Client Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={companyForm.name}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, name: e.target.value })
                  }
                  placeholder="e.g. Algiers Maritime Transport Ltd."
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D30]">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={companyForm.contactPerson ?? ""}
                    onChange={(e) =>
                      setCompanyForm({
                        ...companyForm,
                        contactPerson: e.target.value,
                      })
                    }
                    placeholder="Fleet Manager / DPA"
                    className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101D30]">
                    Country / Jurisdiction
                  </label>
                  <input
                    type="text"
                    value={companyForm.country ?? ""}
                    onChange={(e) =>
                      setCompanyForm({ ...companyForm, country: e.target.value })
                    }
                    placeholder="e.g. Algeria / United Kingdom"
                    className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D30]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={companyForm.email ?? ""}
                    onChange={(e) =>
                      setCompanyForm({ ...companyForm, email: e.target.value })
                    }
                    placeholder="fleet@company.com"
                    className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101D30]">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={companyForm.phone ?? ""}
                    onChange={(e) =>
                      setCompanyForm({ ...companyForm, phone: e.target.value })
                    }
                    placeholder="+44 / +213 ..."
                    className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101D30]">
                  Default Port of Registry
                </label>
                <select
                  value={companyForm.defaultPort ?? PORT_OF_REGISTRY_PRESETS[0]}
                  onChange={(e) =>
                    setCompanyForm({
                      ...companyForm,
                      defaultPort: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                >
                  {PORT_OF_REGISTRY_PRESETS.map((port) => (
                    <option key={port} value={port}>
                      {port}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101D30]">
                  Registered Address
                </label>
                <input
                  type="text"
                  value={companyForm.address ?? ""}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, address: e.target.value })
                  }
                  placeholder="Head office / ship management address"
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#F1F4F7] pt-4">
                <button
                  type="button"
                  onClick={closeCompanyModal}
                  className="rounded-[6px] border border-[#DFE4E8] px-4 py-2 text-sm font-semibold text-[#526174] hover:text-[#101D30]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCompany}
                  className="rounded-[6px] bg-[#0D4D56] px-5 py-2 text-sm font-semibold text-white hover:bg-[#083B43] disabled:opacity-60"
                >
                  {savingCompany
                    ? "Saving..."
                    : editingCompany
                      ? "Save Changes"
                      : "Save Company"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Vessel Modal */}
      {vesselModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/65 p-4 backdrop-blur-xs print:hidden">
          <div
            data-lenis-prevent
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b-2 border-[#B88628] bg-[#062B40] px-6 py-4 text-white">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#F2C46D]">
                  FLEET VESSEL REGISTRATION
                </div>
                <h2 className="text-lg font-bold">
                  {editingVessel
                    ? `Edit Vessel (${editingVessel.vesselName})`
                    : "Add Vessel to Company Fleet"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setVesselModalOpen(false)}
                aria-label="Close vessel modal"
                className="rounded-[6px] p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitVessel(e)}
              className="space-y-4 p-6"
            >
              {vesselError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
                >
                  {vesselError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#101D30]">
                  Owning Company / Client <span className="text-red-600">*</span>
                </label>
                <select
                  value={vesselForm.companyId}
                  onChange={(e) =>
                    setVesselForm({
                      ...vesselForm,
                      companyId: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm font-semibold focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D30]">
                    Vessel Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={vesselForm.vesselName}
                    onChange={(e) =>
                      setVesselForm({
                        ...vesselForm,
                        vesselName: e.target.value,
                      })
                    }
                    placeholder="e.g. MV FUJI CHEM"
                    className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101D30]">
                    IMO Number (7 digits) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={vesselForm.imoNumber}
                    onChange={(e) =>
                      setVesselForm({
                        ...vesselForm,
                        imoNumber: e.target.value,
                      })
                    }
                    placeholder="9876543"
                    className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 font-mono text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D30]">
                    Port of Registry
                  </label>
                  <select
                    value={
                      vesselForm.portOfRegistry || PORT_OF_REGISTRY_PRESETS[0]
                    }
                    onChange={(e) =>
                      setVesselForm({
                        ...vesselForm,
                        portOfRegistry: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  >
                    {PORT_OF_REGISTRY_PRESETS.map((port) => (
                      <option key={port} value={port}>
                        {port}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101D30]">
                    Gross Tonnage (GT)
                  </label>
                  <input
                    type="text"
                    value={vesselForm.grossTonnage ?? ""}
                    onChange={(e) =>
                      setVesselForm({
                        ...vesselForm,
                        grossTonnage: e.target.value,
                      })
                    }
                    placeholder="e.g. 9550"
                    className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101D30]">
                  Vessel Type / Ship Class
                </label>
                <input
                  type="text"
                  value={vesselForm.vesselType ?? ""}
                  onChange={(e) =>
                    setVesselForm({ ...vesselForm, vesselType: e.target.value })
                  }
                  placeholder="e.g. Bulk Carrier, Oil/Chemical Tanker, General Cargo"
                  className="mt-1 w-full rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#F1F4F7] pt-4">
                <button
                  type="button"
                  onClick={() => setVesselModalOpen(false)}
                  className="rounded-[6px] border border-[#DFE4E8] px-4 py-2 text-sm font-semibold text-[#526174] hover:text-[#101D30]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingVessel}
                  className="rounded-[6px] bg-[#0D4D56] px-5 py-2 text-sm font-semibold text-white hover:bg-[#083B43] disabled:opacity-60"
                >
                  {savingVessel
                    ? "Saving..."
                    : editingVessel
                      ? "Save Vessel"
                      : "Add Vessel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Company Confirmation */}
      <ConfirmModal
        open={confirmDeleteCompany !== null}
        title="Remove Company / Client"
        description={
          confirmDeleteCompany
            ? `Remove "${confirmDeleteCompany.name}" and its fleet vessel entries? Existing issued verification certificates will remain in the certificate log for audit integrity.`
            : ""
        }
        confirmLabel="Remove Company"
        loadingLabel="Removing..."
        loading={deletingCompany}
        tone="danger"
        onCancel={() => setConfirmDeleteCompany(null)}
        onConfirm={() => void handleConfirmDeleteCompany()}
      />

      {/* Delete Vessel Confirmation */}
      <ConfirmModal
        open={confirmDeleteVessel !== null}
        title="Remove Vessel from Fleet"
        description={
          confirmDeleteVessel
            ? `Remove vessel "${confirmDeleteVessel.vesselName}" (IMO ${confirmDeleteVessel.imoNumber}) from this company fleet list? Existing issued certificates will remain preserved.`
            : ""
        }
        confirmLabel="Remove Vessel"
        loadingLabel="Removing..."
        loading={deletingVessel}
        tone="danger"
        onCancel={() => setConfirmDeleteVessel(null)}
        onConfirm={() => void handleConfirmDeleteVessel()}
      />
    </div>
  );
}
