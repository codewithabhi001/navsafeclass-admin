"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, LogOut, RefreshCw } from "lucide-react";
import {
  ApiError,
  createCertificate,
  deleteCertificate,
  deleteInquiry,
  getFleetOverview,
  listCertificates,
  listInquiries,
  logoutAdmin,
  updateAdminAccount,
  updateCertificate,
  updateInquiryStatus,
  type AdminUser,
  type CertificatePayload,
  type CertificateRecord,
  type CertificateStats,
  type CompanyRecord,
  type InquiryRecord,
  type InquiryStats,
  type InquiryStatus,
} from "@/lib/api";
import {
  CERT_NO_REGEX,
  IMO_REGEX,
  createEmptyCertificateForm,
  getNextCertificateNumber,
  getNextUnissuedCertificateType,
} from "@/lib/constants";
import { AccountTab } from "@/components/AccountTab";
import {
  AdminSidebar,
  AdminTopBar,
  type ActiveTab,
} from "@/components/AdminSidebar";
import {
  BatchIssueModal,
  type BatchTargetVessel,
} from "@/components/BatchIssueModal";
import {
  CertificateFormModal,
  type CertificateFieldErrors,
} from "@/components/CertificateFormModal";
import { CertificatesTab } from "@/components/CertificatesTab";
import { CompaniesTab } from "@/components/CompaniesTab";
import { ConfirmModal } from "@/components/ConfirmModal";
import { InquiriesTab } from "@/components/InquiriesTab";
import { QrStudioModal } from "@/components/QrStudioModal";

const EMPTY_CERT_STATS: CertificateStats = {
  total: 0,
  valid: 0,
  expiringSoon: 0,
  expired: 0,
  suspended: 0,
};

const EMPTY_INQUIRY_STATS: InquiryStats = {
  total: 0,
  newCount: 0,
  inReview: 0,
  resolved: 0,
};

interface AdminDashboardProps {
  initialAdmin: AdminUser;
}

function isUnauthorizedError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}

export function AdminDashboard({ initialAdmin }: AdminDashboardProps) {
  const [admin, setAdmin] = useState<AdminUser>(initialAdmin);
  const [activeTab, setActiveTab] = useState<ActiveTab>("certificates");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [items, setItems] = useState<CertificateRecord[]>([]);
  const [stats, setStats] = useState<CertificateStats>(EMPTY_CERT_STATS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loadingCerts, setLoadingCerts] = useState(true);

  const [companies, setCompanies] = useState<CompanyRecord[]>([]);
  const [loadingFleet, setLoadingFleet] = useState(true);
  const [createCompanyOpen, setCreateCompanyOpen] = useState(false);
  const [batchTarget, setBatchTarget] = useState<BatchTargetVessel | null>(null);

  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [inquiryStats, setInquiryStats] =
    useState<InquiryStats>(EMPTY_INQUIRY_STATS);
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState("ALL");
  const [loadingInquiries, setLoadingInquiries] = useState(true);

  const [error, setError] = useState<string | null>(null);

  // Create / Edit Certificate Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingCertNumber, setEditingCertNumber] = useState<
    string | undefined
  >(undefined);
  const [form, setForm] = useState<CertificatePayload>(() =>
    createEmptyCertificateForm(true)
  );
  const [fieldErrors, setFieldErrors] = useState<CertificateFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSavedRecord, setLastSavedRecord] =
    useState<CertificateRecord | null>(null);

  // QR Studio Modal State
  const [qrRecord, setQrRecord] = useState<CertificateRecord | null>(null);

  // Confirmation Modals
  const [confirmDeleteCert, setConfirmDeleteCert] =
    useState<CertificateRecord | null>(null);
  const [deletingCert, setDeletingCert] = useState(false);

  const [confirmDeleteInquiry, setConfirmDeleteInquiry] =
    useState<InquiryRecord | null>(null);
  const [deletingInquiry, setDeletingInquiry] = useState(false);

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const redirectSessionExpired = useCallback(() => {
    window.location.replace("/login?reason=session_expired");
  }, []);

  const loadCertificates = useCallback(
    async (nextSearch: string, nextStatus: string) => {
      setLoadingCerts(true);
      try {
        const res = await listCertificates(
          nextSearch.trim(),
          nextStatus === "ALL" ? "" : nextStatus
        );
        setItems(res.items);
        setStats(res.stats);
      } catch (err) {
        if (isUnauthorizedError(err)) {
          redirectSessionExpired();
          return;
        }
        setError(getErrorMessage(err, "Failed to load vessel certificates."));
      } finally {
        setLoadingCerts(false);
      }
    },
    [redirectSessionExpired]
  );

  const loadFleet = useCallback(async () => {
    setLoadingFleet(true);
    try {
      const res = await getFleetOverview();
      setCompanies(res.companies);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        redirectSessionExpired();
        return;
      }
      setError(
        getErrorMessage(err, "Failed to load companies and fleet vessels.")
      );
    } finally {
      setLoadingFleet(false);
    }
  }, [redirectSessionExpired]);

  const loadInquiries = useCallback(
    async (nextStatus: string) => {
      setLoadingInquiries(true);
      try {
        const res = await listInquiries(nextStatus === "ALL" ? "" : nextStatus);
        setInquiries(res.items);
        setInquiryStats(res.stats);
      } catch (err) {
        if (isUnauthorizedError(err)) {
          redirectSessionExpired();
          return;
        }
        setError(getErrorMessage(err, "Failed to load survey inquiries."));
      } finally {
        setLoadingInquiries(false);
      }
    },
    [redirectSessionExpired]
  );

  useEffect(() => {
    let active = true;

    async function hydrateDashboard() {
      const [certRes, fleetRes, inqRes] = await Promise.allSettled([
        listCertificates("", ""),
        getFleetOverview(),
        listInquiries(""),
      ]);
      if (!active) return;

      if (certRes.status === "fulfilled") {
        setItems(certRes.value.items);
        setStats(certRes.value.stats);
      } else if (isUnauthorizedError(certRes.reason)) {
        redirectSessionExpired();
        return;
      } else {
        setError(
          getErrorMessage(
            certRes.reason,
            "Failed to load vessel certificates."
          )
        );
      }
      setLoadingCerts(false);

      if (fleetRes.status === "fulfilled") {
        setCompanies(fleetRes.value.companies);
      } else if (isUnauthorizedError(fleetRes.reason)) {
        redirectSessionExpired();
        return;
      } else {
        setError(
          getErrorMessage(
            fleetRes.reason,
            "Failed to load companies and fleet vessels."
          )
        );
      }
      setLoadingFleet(false);

      if (inqRes.status === "fulfilled") {
        setInquiries(inqRes.value.items);
        setInquiryStats(inqRes.value.stats);
      } else if (isUnauthorizedError(inqRes.reason)) {
        redirectSessionExpired();
        return;
      } else {
        setError(
          getErrorMessage(inqRes.reason, "Failed to load survey inquiries.")
        );
      }
      setLoadingInquiries(false);
    }

    void hydrateDashboard();
    return () => {
      active = false;
    };
  }, [redirectSessionExpired]);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
    setError(null);
  };

  const openCreateModal = (overrides?: Partial<CertificatePayload>) => {
    const resolvedOverrides: Partial<CertificatePayload> = { ...overrides };
    if (!resolvedOverrides.ownerClient && companies.length === 1) {
      const onlyCompany = companies[0];
      resolvedOverrides.ownerClient = onlyCompany.name;
      if (
        resolvedOverrides.certificateScope !== "COMPANY" &&
        onlyCompany.vessels.length === 1
      ) {
        const onlyVessel = onlyCompany.vessels[0];
        resolvedOverrides.vesselName = onlyVessel.vesselName;
        resolvedOverrides.imoNumber = onlyVessel.imoNumber;
        resolvedOverrides.grossTonnage = onlyVessel.grossTonnage;
        resolvedOverrides.portOfRegistry =
          onlyVessel.portOfRegistry || onlyCompany.defaultPort;
      } else {
        resolvedOverrides.portOfRegistry =
          resolvedOverrides.portOfRegistry || onlyCompany.defaultPort;
      }
    }

    setEditingId(null);
    setEditingCertNumber(undefined);
    setForm(createEmptyCertificateForm(true, resolvedOverrides, items));
    setFieldErrors({});
    setFormError(null);
    setLastSavedRecord(null);
    setModalOpen(true);
    setMobileNavOpen(false);
  };

  const handleOpenCreate = () => openCreateModal();

  const handleOpenEdit = (item: CertificateRecord) => {
    setEditingId(item.id);
    setEditingCertNumber(item.certificateNumber);
    setForm({
      certificateNumber: item.certificateNumber,
      certificateScope: item.certificateScope ?? "VESSEL",
      imoNumber: item.imoNumber,
      vesselName: item.vesselName,
      certificateType: item.certificateType,
      ownerClient: item.ownerClient,
      portOfRegistry: item.portOfRegistry,
      grossTonnage: item.grossTonnage ?? "",
      issueDate: item.issueDate.slice(0, 10),
      validUntil: item.validUntil.slice(0, 10),
      status: item.status,
      remarks: item.remarks ?? "",
    });
    setFieldErrors({});
    setFormError(null);
    setLastSavedRecord(null);
    setModalOpen(true);
  };

  const handleClearFieldError = (field: keyof CertificatePayload) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmitCertificate = async (issueNext = false) => {
    setFormError(null);

    const scope = form.certificateScope === "COMPANY" ? "COMPANY" : "VESSEL";
    const normalizedCertNo = form.certificateNumber.trim().toUpperCase();
    const normalizedImo =
      scope === "COMPANY"
        ? form.imoNumber.trim() || "COMPANY"
        : form.imoNumber.trim();
    const vesselName =
      scope === "COMPANY"
        ? form.vesselName.trim() || "COMPANY MANAGEMENT OFFICE"
        : form.vesselName.trim();
    const certificateType = form.certificateType.trim();
    const ownerClient = form.ownerClient.trim();
    const portOfRegistry = form.portOfRegistry.trim();

    const nextErrors: CertificateFieldErrors = {};
    if (!editingId && !CERT_NO_REGEX.test(normalizedCertNo)) {
      nextErrors.certificateNumber =
        "Use 4-40 uppercase letters, digits, hyphens, or slashes (e.g. NV-COC-2026-001).";
    }
    if (scope === "VESSEL") {
      if (!IMO_REGEX.test(normalizedImo)) {
        nextErrors.imoNumber = "IMO number must be exactly 7 numeric digits.";
      }
      if (vesselName.length < 2) {
        nextErrors.vesselName = "Enter the registered vessel name.";
      }
    }
    if (certificateType.length < 3) {
      nextErrors.certificateType = "Enter a valid certificate classification.";
    }
    if (ownerClient.length < 2) {
      nextErrors.ownerClient = "Enter the registered company or client owner.";
    }
    if (portOfRegistry.length < 2) {
      nextErrors.portOfRegistry = "Enter the port or registry administration.";
    }
    if (!form.issueDate) {
      nextErrors.issueDate = "Issue date is required.";
    }
    if (!form.validUntil) {
      nextErrors.validUntil = "Validity date is required.";
    } else if (
      form.issueDate &&
      new Date(form.validUntil).getTime() < new Date(form.issueDate).getTime()
    ) {
      nextErrors.validUntil = "Valid Until date cannot precede Issue Date.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setFormError("Please fix the highlighted fields before saving.");
      return;
    }

    const payload: CertificatePayload = {
      certificateNumber: normalizedCertNo,
      certificateScope: scope,
      imoNumber: normalizedImo,
      vesselName,
      certificateType,
      ownerClient,
      portOfRegistry,
      grossTonnage: scope === "COMPANY" ? "" : form.grossTonnage?.trim() || "",
      issueDate: form.issueDate,
      validUntil: form.validUntil,
      status: form.status,
      remarks: form.remarks?.trim() || "",
    };

    setSaving(true);
    try {
      const saved =
        editingId !== null
          ? await updateCertificate(editingId, payload)
          : await createCertificate(payload);
      await Promise.all([
        loadCertificates(search, statusFilter),
        loadFleet(),
      ]);

      if (editingId === null && issueNext) {
        const updatedKnown = [saved, ...items];
        const nextType = getNextUnissuedCertificateType(
          saved.imoNumber,
          updatedKnown,
          saved.certificateType
        );
        const nextCertNo = getNextCertificateNumber(nextType, updatedKnown);
        setLastSavedRecord(saved);
        setFieldErrors({});
        setForm({
          certificateNumber: nextCertNo,
          certificateScope: saved.certificateScope ?? scope,
          imoNumber: saved.imoNumber,
          vesselName: saved.vesselName,
          certificateType: nextType,
          ownerClient: saved.ownerClient,
          portOfRegistry: saved.portOfRegistry,
          grossTonnage: saved.grossTonnage,
          issueDate: saved.issueDate,
          validUntil: saved.validUntil,
          status: "VALID",
          remarks: "",
        });
      } else {
        setModalOpen(false);
        setLastSavedRecord(null);
        if (editingId === null) {
          setQrRecord(saved);
        }
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        redirectSessionExpired();
        return;
      }
      setFormError(
        getErrorMessage(err, "Unable to save certificate record.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteCertificate = async () => {
    if (!confirmDeleteCert) return;
    setDeletingCert(true);
    setError(null);
    try {
      await deleteCertificate(confirmDeleteCert.id);
      setConfirmDeleteCert(null);
      await Promise.all([
        loadCertificates(search, statusFilter),
        loadFleet(),
      ]);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        redirectSessionExpired();
        return;
      }
      setError(getErrorMessage(err, "Failed to delete certificate."));
    } finally {
      setDeletingCert(false);
    }
  };

  const handleInquiryStatusChange = async (
    id: number,
    nextStatus: InquiryStatus
  ) => {
    setError(null);
    try {
      await updateInquiryStatus(id, nextStatus);
      await loadInquiries(inquiryStatusFilter);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        redirectSessionExpired();
        return;
      }
      setError(getErrorMessage(err, "Failed to update inquiry status."));
    }
  };

  const handleConfirmDeleteInquiry = async () => {
    if (!confirmDeleteInquiry) return;
    setDeletingInquiry(true);
    setError(null);
    try {
      await deleteInquiry(confirmDeleteInquiry.id);
      setConfirmDeleteInquiry(null);
      await loadInquiries(inquiryStatusFilter);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        redirectSessionExpired();
        return;
      }
      setError(getErrorMessage(err, "Failed to delete inquiry."));
    } finally {
      setDeletingInquiry(false);
    }
  };

  const handleSaveAccount = async (payload: {
    email?: string;
    name: string;
    currentPassword?: string;
    newPassword?: string;
  }) => {
    try {
      const updated = await updateAdminAccount(payload);
      setAdmin(updated.admin);
    } catch (err) {
      if (!payload.currentPassword && isUnauthorizedError(err)) {
        redirectSessionExpired();
        return;
      }
      throw err;
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logoutAdmin();
    } finally {
      window.location.replace("/login");
    }
  };

  const handleCertificateStatusFilterChange = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    void loadCertificates(search, nextStatus);
  };

  const handleInquiryStatusFilterChange = (nextStatus: string) => {
    setInquiryStatusFilter(nextStatus);
    void loadInquiries(nextStatus);
  };

  const isSyncing =
    (activeTab === "companies" && loadingFleet && loadingCerts) ||
    (activeTab === "certificates" && loadingCerts) ||
    (activeTab === "inquiries" && loadingInquiries);

  return (
    <div className="flex min-h-screen bg-[#F8F9FA] text-[#101D30] print:block print:min-h-0 print:bg-white">
      <AdminSidebar
        admin={admin}
        activeTab={activeTab}
        companyCount={companies.length}
        certStats={stats}
        inquiryStats={inquiryStats}
        onSelectTab={handleSelectTab}
        onRequestLogout={() => {
          setMobileNavOpen(false);
          setLogoutConfirmOpen(true);
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col print:hidden">
        <div>
          <AdminTopBar
            activeTab={activeTab}
            mobileNavOpen={mobileNavOpen}
            companyCount={companies.length}
            certTotal={stats.total}
            inquiryTotal={inquiryStats.total}
            onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
            onSelectTab={handleSelectTab}
            onOpenAddCompany={() => {
              handleSelectTab("companies");
              setCreateCompanyOpen(true);
            }}
            onOpenCreate={handleOpenCreate}
            onRequestLogout={() => {
              setMobileNavOpen(false);
              setLogoutConfirmOpen(true);
            }}
          />
        </div>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-7 sm:px-6 lg:px-8">
          {error && (
            <div
              role="alert"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    void loadCertificates(search, statusFilter);
                    void loadFleet();
                    void loadInquiries(inquiryStatusFilter);
                  }}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-700 hover:bg-red-100"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="font-semibold text-red-700 underline-offset-2 hover:underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {isSyncing &&
          items.length === 0 &&
          companies.length === 0 &&
          inquiries.length === 0 ? (
            <div className="rounded-2xl border border-[#DFE4E8] bg-white p-8 shadow-2xs">
              <div className="flex items-center gap-3 text-sm font-medium text-[#526174]">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0D4D56] border-t-transparent" />
                <span>Synchronizing registry records...</span>
              </div>
            </div>
          ) : (
            <>
              {activeTab === "companies" && (
                <CompaniesTab
                  companies={companies}
                  certificates={items}
                  loading={loadingFleet}
                  createCompanyOpen={createCompanyOpen}
                  onOpenCreateCompany={() => setCreateCompanyOpen(true)}
                  onCloseCreateCompany={() => setCreateCompanyOpen(false)}
                  onRefresh={async () => {
                    await Promise.all([
                      loadFleet(),
                      loadCertificates(search, statusFilter),
                    ]);
                  }}
                  onOpenIssueSingle={openCreateModal}
                  onOpenBatchIssue={(target) => setBatchTarget(target)}
                  onOpenQr={(item) => setQrRecord(item)}
                  onOpenEditCert={handleOpenEdit}
                  onOpenDeleteCert={(item) => setConfirmDeleteCert(item)}
                  onUnauthorized={redirectSessionExpired}
                />
              )}

              {activeTab === "certificates" && (
                <CertificatesTab
                  items={items}
                  stats={stats}
                  search={search}
                  statusFilter={statusFilter}
                  onSearchChange={setSearch}
                  onSubmitSearch={() =>
                    void loadCertificates(search, statusFilter)
                  }
                  onStatusFilterChange={handleCertificateStatusFilterChange}
                  onRefresh={() => void loadCertificates(search, statusFilter)}
                  onOpenQr={(item) => setQrRecord(item)}
                  onOpenEdit={handleOpenEdit}
                  onOpenDelete={(item) => setConfirmDeleteCert(item)}
                  onOpenCreatePreset={openCreateModal}
                  onOpenCompaniesTab={() => handleSelectTab("companies")}
                />
              )}

              {activeTab === "inquiries" && (
                <InquiriesTab
                  inquiries={inquiries}
                  inquiryStats={inquiryStats}
                  statusFilter={inquiryStatusFilter}
                  onStatusFilterChange={handleInquiryStatusFilterChange}
                  onRefresh={() => void loadInquiries(inquiryStatusFilter)}
                  onInquiryStatusChange={(id, nextStatus) =>
                    void handleInquiryStatusChange(id, nextStatus)
                  }
                  onRequestDelete={(inq) => setConfirmDeleteInquiry(inq)}
                />
              )}

              {activeTab === "account" && (
                <AccountTab admin={admin} onSaveAccount={handleSaveAccount} />
              )}
            </>
          )}
        </main>
      </div>

      <CertificateFormModal
        open={modalOpen}
        isEditing={editingId !== null}
        editingCertNumber={editingCertNumber}
        form={form}
        companies={companies}
        existingRecords={items}
        lastSavedRecord={lastSavedRecord}
        fieldErrors={fieldErrors}
        formError={formError}
        saving={saving}
        onChange={setForm}
        onClearFieldError={handleClearFieldError}
        onCompanyCreated={loadFleet}
        onOpenQr={(rec) => setQrRecord(rec)}
        onUnauthorized={redirectSessionExpired}
        onClose={() => {
          setModalOpen(false);
          setLastSavedRecord(null);
        }}
        onSubmit={(issueNext) => void handleSubmitCertificate(issueNext)}
      />

      {batchTarget && (
        <BatchIssueModal
          key={`${batchTarget.companyName}-${batchTarget.imoNumber}`}
          target={batchTarget}
          existingRecords={items}
          onClose={() => setBatchTarget(null)}
          onCompleted={async () => {
            await Promise.all([
              loadCertificates(search, statusFilter),
              loadFleet(),
            ]);
          }}
          onUnauthorized={redirectSessionExpired}
        />
      )}

      <QrStudioModal record={qrRecord} onClose={() => setQrRecord(null)} />

      <ConfirmModal
        open={confirmDeleteCert !== null}
        title="Delete Vessel Certificate"
        description={
          <>
            Permanently remove certificate{" "}
            <strong className="font-mono text-[#101D30]">
              {confirmDeleteCert?.certificateNumber}
            </strong>{" "}
            ({confirmDeleteCert?.vesselName}) from the public verification
            registry?
          </>
        }
        confirmLabel="Delete Certificate"
        loadingLabel="Deleting..."
        loading={deletingCert}
        tone="danger"
        icon={<AlertTriangle className="h-5 w-5" />}
        onCancel={() => !deletingCert && setConfirmDeleteCert(null)}
        onConfirm={() => void handleConfirmDeleteCertificate()}
      />

      <ConfirmModal
        open={confirmDeleteInquiry !== null}
        title="Delete Survey Inquiry"
        description={
          <>
            Remove inquiry{" "}
            <strong className="font-mono text-[#101D30]">
              {confirmDeleteInquiry?.referenceCode}
            </strong>{" "}
            submitted by {confirmDeleteInquiry?.name}? This action cannot be
            undone.
          </>
        }
        confirmLabel="Delete Inquiry"
        loadingLabel="Deleting..."
        loading={deletingInquiry}
        tone="danger"
        icon={<AlertTriangle className="h-5 w-5" />}
        onCancel={() => !deletingInquiry && setConfirmDeleteInquiry(null)}
        onConfirm={() => void handleConfirmDeleteInquiry()}
      />

      <ConfirmModal
        open={logoutConfirmOpen}
        title="Sign Out of Admin Console"
        description="You will be signed out of the NavSafe Registry session on this browser and returned to the sign-in portal."
        confirmLabel="Sign Out"
        loadingLabel="Signing out..."
        loading={loggingOut}
        tone="warning"
        icon={<LogOut className="h-5 w-5" />}
        onCancel={() => !loggingOut && setLogoutConfirmOpen(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </div>
  );
}
