"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  QrCode,
  Pencil,
  Trash2,
  LogOut,
  ExternalLink,
  Download,
  Copy,
  Check,
  Printer,
  X,
  RefreshCw,
  FileBadge2,
  Inbox,
  Shield,
  Menu,
  Eye,
  EyeOff,
  MapPin,
  AlertTriangle,
} from "lucide-react";
import { NavSafeLogo } from "@/components/NavSafeLogo";
import {
  AdminUser,
  ApiError,
  CertificatePayload,
  CertificateRecord,
  CertificateStats,
  CertificateStatus,
  InquiryRecord,
  InquiryStats,
  InquiryStatus,
  WEBSITE_URL,
  createCertificate,
  deleteCertificate,
  deleteInquiry,
  getCurrentAdmin,
  listCertificates,
  listInquiries,
  logoutAdmin,
  updateAdminAccount,
  updateCertificate,
  updateInquiryStatus,
} from "@/lib/api";

const CERTIFICATE_TYPE_PRESETS = [
  "Certificate of Classification (Hull & Machinery)",
  "Cargo Ship Safety Construction Certificate (SOLAS)",
  "Cargo Ship Safety Equipment Certificate (SOLAS)",
  "International Load Line Certificate (ILLC 66/88)",
  "International Oil Pollution Prevention (MARPOL)",
  "Safety Management Certificate (ISM Code)",
  "International Ship Security Certificate (ISPS)",
  "Maritime Labour Certificate (MLC 2006)",
];

const INDIAN_PORTS = [
  "Mumbai, Maharashtra, India",
  "Kandla, Gujarat, India",
  "Mundra, Gujarat, India",
  "Chennai, Tamil Nadu, India",
  "Kochi, Kerala, India",
  "Visakhapatnam, Andhra Pradesh, India",
  "Kolkata, West Bengal, India",
  "Mormugao, Goa, India",
];

type ActiveTab = "certificates" | "inquiries" | "account";
type CertificateFieldErrors = Partial<Record<keyof CertificatePayload, string>>;

const CERT_NO_REGEX = /^[A-Z0-9\-\/]{4,40}$/;
const IMO_REGEX = /^\d{7}$/;
const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;

function createEmptyForm(withTodayDates = false): CertificatePayload {
  let issueDate = "";
  let validUntil = "";
  if (withTodayDates) {
    const now = new Date();
    issueDate = now.toISOString().slice(0, 10);
    const fiveYears = new Date(now);
    fiveYears.setFullYear(fiveYears.getFullYear() + 5);
    validUntil = fiveYears.toISOString().slice(0, 10);
  }

  return {
    certificateNumber: "",
    imoNumber: "",
    vesselName: "",
    certificateType: CERTIFICATE_TYPE_PRESETS[0],
    ownerClient: "",
    portOfRegistry: INDIAN_PORTS[0],
    grossTonnage: "",
    issueDate,
    validUntil,
    status: "VALID",
    remarks: "",
  };
}

export function AdminDashboard() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [retryNonce, setRetryNonce] = useState(0);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("certificates");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Certificates state
  const [items, setItems] = useState<CertificateRecord[]>([]);
  const [stats, setStats] = useState<CertificateStats>({
    total: 0,
    valid: 0,
    expired: 0,
    suspended: 0,
    expiringSoon: 0,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Inquiries state
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [inquiryStats, setInquiryStats] = useState<InquiryStats>({
    total: 0,
    newCount: 0,
    inReview: 0,
    resolved: 0,
  });
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState("ALL");

  // Account state
  const [accountName, setAccountName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountMessage, setAccountMessage] = useState<string | null>(null);
  const [accountError, setAccountError] = useState<string | null>(null);

  // Modals state
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CertificateRecord | null>(null);
  const [form, setForm] = useState<CertificatePayload>(() => createEmptyForm(false));
  const [fieldErrors, setFieldErrors] = useState<CertificateFieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [qrModalItem, setQrModalItem] = useState<CertificateRecord | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CertificateRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [deleteInquiryTarget, setDeleteInquiryTarget] =
    useState<InquiryRecord | null>(null);
  const [deletingInquiry, setDeletingInquiry] = useState(false);

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleApiFailure = useCallback(
    (err: unknown, fallbackMessage: string) => {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login?reason=session_expired");
        return;
      }
      setError(err instanceof Error ? err.message : fallbackMessage);
    },
    [router]
  );

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [{ admin: currentAdmin }, certList, inqList] = await Promise.all([
          getCurrentAdmin(),
          listCertificates("", "ALL"),
          listInquiries("ALL"),
        ]);
        if (!active) return;
        setAdmin(currentAdmin);
        setAccountName(currentAdmin.name);
        setItems(certList.items);
        setStats(certList.stats);
        setInquiries(inqList.items);
        setInquiryStats(inqList.stats);
        setError(null);
        setConnectionError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }
        setConnectionError(
          err instanceof Error
            ? err.message
            : "Unable to connect to the registry backend."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, [router, retryNonce]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setFormOpen(false);
        setQrModalItem(null);
        setDeleteTarget(null);
        setDeleteInquiryTarget(null);
        setLogoutConfirmOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const fetchRegistry = useCallback(async (query: string, status: string) => {
    const data = await listCertificates(query, status);
    setItems(data.items);
    setStats(data.stats);
  }, []);

  const fetchInquiries = useCallback(async (status: string) => {
    const data = await listInquiries(status);
    setInquiries(data.items);
    setInquiryStats(data.stats);
  }, []);

  const handleRefresh = async (nextSearch = search, nextStatus = statusFilter) => {
    setError(null);
    try {
      await fetchRegistry(nextSearch, nextStatus);
    } catch (err) {
      handleApiFailure(err, "Failed to load records.");
    }
  };

  const handleRefreshInquiries = async (nextStatus = inquiryStatusFilter) => {
    setError(null);
    try {
      await fetchInquiries(nextStatus);
    } catch (err) {
      handleApiFailure(err, "Failed to load inquiries.");
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(createEmptyForm(true));
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (record: CertificateRecord) => {
    setEditingItem(record);
    setForm({
      certificateNumber: record.certificateNumber,
      imoNumber: record.imoNumber,
      vesselName: record.vesselName,
      certificateType: record.certificateType,
      ownerClient: record.ownerClient,
      portOfRegistry: record.portOfRegistry,
      grossTonnage: record.grossTonnage,
      issueDate: record.issueDate,
      validUntil: record.validUntil,
      status: record.status,
      remarks: record.remarks,
    });
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  };

  const validateCertificateForm = (): boolean => {
    const errors: CertificateFieldErrors = {};

    if (form.vesselName.trim().length < 2) {
      errors.vesselName = "Vessel Name must be at least 2 characters.";
    }

    const imoClean = form.imoNumber.replace(/^IMO\s*/i, "").trim();
    if (!IMO_REGEX.test(imoClean)) {
      errors.imoNumber = "IMO Number must be exactly 7 digits (e.g. 9841203).";
    }

    const certClean = form.certificateNumber.trim().toUpperCase();
    if (!CERT_NO_REGEX.test(certClean)) {
      errors.certificateNumber =
        "Use 4-40 alphanumeric characters, hyphens, or slashes.";
    }

    if (form.certificateType.trim().length < 3) {
      errors.certificateType = "Certificate Type is required.";
    }

    if (!form.issueDate) {
      errors.issueDate = "Issue Date is required.";
    }
    if (!form.validUntil) {
      errors.validUntil = "Valid Until date is required.";
    }
    if (form.issueDate && form.validUntil && form.validUntil <= form.issueDate) {
      errors.validUntil = "Valid Until date must be later than Issue Date.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validateCertificateForm()) return;

    setSaving(true);
    try {
      const saved = editingItem
        ? await updateCertificate(editingItem.id, form)
        : await createCertificate(form);
      setFormOpen(false);
      await fetchRegistry(search, statusFilter);
      setQrModalItem(saved);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login?reason=session_expired");
        return;
      }
      setFormError(
        err instanceof Error ? err.message : "Failed to save certificate."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCertificate(deleteTarget.id);
      setDeleteTarget(null);
      await fetchRegistry(search, statusFilter);
    } catch (err) {
      handleApiFailure(err, "Failed to delete record.");
    } finally {
      setDeleting(false);
    }
  };

  const handleInquiryStatusChange = async (id: number, nextStatus: InquiryStatus) => {
    try {
      await updateInquiryStatus(id, nextStatus);
      await fetchInquiries(inquiryStatusFilter);
    } catch (err) {
      handleApiFailure(err, "Failed to update inquiry.");
    }
  };

  const handleConfirmDeleteInquiry = async () => {
    if (!deleteInquiryTarget) return;
    setDeletingInquiry(true);
    try {
      await deleteInquiry(deleteInquiryTarget.id);
      setDeleteInquiryTarget(null);
      await fetchInquiries(inquiryStatusFilter);
    } catch (err) {
      handleApiFailure(err, "Failed to delete inquiry.");
    } finally {
      setDeletingInquiry(false);
    }
  };

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountMessage(null);
    setAccountError(null);

    if (accountName.trim().length < 2) {
      setAccountError("Display name must be at least 2 characters.");
      return;
    }

    if (newPassword.trim()) {
      if (!currentPassword) {
        setAccountError("Enter your current password to set a new password.");
        return;
      }
      if (!STRONG_PASSWORD_REGEX.test(newPassword.trim())) {
        setAccountError(
          "New password must be 8+ characters with uppercase, lowercase, number, and special character."
        );
        return;
      }
      if (newPassword !== confirmPassword) {
        setAccountError("New password and confirmation do not match.");
        return;
      }
    }

    setAccountSaving(true);
    try {
      const updated = await updateAdminAccount({
        name: accountName.trim(),
        currentPassword: currentPassword || undefined,
        newPassword: newPassword.trim() || undefined,
      });
      setAdmin(updated.admin);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setAccountMessage("Administrator account updated in database.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && !newPassword.trim()) {
        router.replace("/login?reason=session_expired");
        return;
      }
      setAccountError(
        err instanceof Error ? err.message : "Failed to update account."
      );
    } finally {
      setAccountSaving(false);
    }
  };

  const handleConfirmedLogout = async () => {
    setLoggingOut(true);
    try {
      await logoutAdmin();
    } catch {
      /* Proceed to login even if backend session already expired */
    } finally {
      setLoggingOut(false);
      setLogoutConfirmOpen(false);
      router.replace("/login");
    }
  };

  const handleCopyUrl = (url: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const handleDownloadQrPng = (record: CertificateRecord) => {
    const link = document.createElement("a");
    link.href = record.qrPngDataUrl;
    link.download = `${record.certificateNumber}-QR.png`;
    link.click();
  };

  const switchTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA]">
        <div className="rounded-xl border border-[#DFE4E8] bg-white px-6 py-4 font-mono text-xs text-[#526174]">
          Verifying administrator session...
        </div>
      </div>
    );
  }

  if (connectionError && !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4">
        <div className="max-w-md rounded-2xl border border-[#DFE4E8] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-[#101D30]">
            Registry Connection Interrupted
          </h1>
          <p className="mt-2 text-sm text-[#526174]">{connectionError}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setConnectionError(null);
                setRetryNonce((n) => n + 1);
              }}
              className="rounded-lg bg-[#0D4D56] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#083B43]"
            >
              Retry Connection
            </button>
            <button
              type="button"
              onClick={() => router.replace("/login")}
              className="rounded-lg border border-[#DFE4E8] px-4 py-2.5 text-sm font-semibold text-[#526174]"
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex min-h-screen bg-[#F8F9FA] text-[#101D30] print:hidden">
      {/* Desktop Maritime Navy Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#0D4D56] bg-[#032233] text-white lg:flex">
        <div>
          <div className="border-b border-white/10 px-5 py-5">
            <NavSafeLogo variant="light" subtitle="Mumbai Registry HQ" />
          </div>

          <nav aria-label="Admin sections" className="space-y-1 p-3">
            <button
              type="button"
              onClick={() => switchTab("certificates")}
              className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                activeTab === "certificates"
                  ? "bg-[#0D4D56] text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <FileBadge2 className="h-4 w-4" />
                <span>Vessel Certificates</span>
              </span>
              <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
                {stats.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchTab("inquiries")}
              className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                activeTab === "inquiries"
                  ? "bg-[#0D4D56] text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Inbox className="h-4 w-4" />
                <span>Survey Inquiries</span>
              </span>
              <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
                {inquiryStats.newCount > 0
                  ? `${inquiryStats.newCount} new`
                  : inquiryStats.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchTab("account")}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                activeTab === "account"
                  ? "bg-[#0D4D56] text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Shield className="h-4 w-4" />
              <span>Account &amp; Security</span>
            </button>
          </nav>

          <div className="mx-3 mt-4 border-t border-white/10 pt-4">
            <a
              href={`${WEBSITE_URL}/verification`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-[#F2C46D] hover:text-white"
            >
              <span>Public Verification</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#F2C46D]" />
            </a>
          </div>
        </div>

        {/* Officer Footer Card */}
        <div className="border-t border-white/10 p-4">
          <div className="mb-3">
            <div className="text-xs font-semibold text-white">
              {admin?.name}
            </div>
            <div className="truncate font-mono text-[11px] text-slate-400">
              {admin?.email}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-red-400/50 hover:bg-red-500/15 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-20 border-b border-[#DFE4E8] bg-white">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen((prev) => !prev)}
                aria-label="Toggle admin menu"
                className="rounded-md border border-[#DFE4E8] p-2 text-[#101D30] lg:hidden"
              >
                {mobileNavOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>
              <div className="lg:hidden">
                <NavSafeLogo variant="dark" subtitle="Mumbai Registry" />
              </div>
              <div className="hidden items-center gap-2 text-xs text-[#526174] lg:flex">
                <MapPin className="h-3.5 w-3.5 text-[#B88628]" />
                <span>13 London Wall, London 5PD, UK</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <a
                href={`${WEBSITE_URL}/verification`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 rounded-md border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-xs font-semibold text-[#101D30] hover:border-[#0D4D56] sm:inline-flex lg:hidden"
              >
                <span>Public Verify</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#0D4D56]" />
              </a>

              {activeTab === "certificates" && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D4D56] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#083B43] sm:text-sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Certificate &amp; QR</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile Menu Drawer */}
          {mobileNavOpen && (
            <div className="space-y-1 border-t border-[#DFE4E8] bg-white p-3 lg:hidden">
              <button
                type="button"
                onClick={() => switchTab("certificates")}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold ${
                  activeTab === "certificates"
                    ? "bg-[#101D30] text-white"
                    : "text-[#101D30]"
                }`}
              >
                <span>Vessel Certificates</span>
                <span>{stats.total}</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab("inquiries")}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold ${
                  activeTab === "inquiries"
                    ? "bg-[#101D30] text-white"
                    : "text-[#101D30]"
                }`}
              >
                <span>Survey Inquiries</span>
                <span>{inquiryStats.total}</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab("account")}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold ${
                  activeTab === "account"
                    ? "bg-[#101D30] text-white"
                    : "text-[#101D30]"
                }`}
              >
                <span>Account &amp; Security</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setLogoutConfirmOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* TAB 1: CERTIFICATES & QR */}
          {activeTab === "certificates" && (
            <div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#101D30]">
                  Vessel Certificates &amp; QR Registry
                </h1>
                <p className="mt-1 text-sm text-[#526174]">
                  Issue and manage vessel classification certificates, IMO
                  numbers, and scannable verification QR codes.
                </p>
              </div>

              {/* Clean Metric Strip */}
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-[#DFE4E8] bg-white p-4">
                  <div className="text-xs font-medium text-[#526174]">
                    Total Certificates
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[#101D30]">
                    {stats.total}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DFE4E8] bg-white p-4">
                  <div className="text-xs font-medium text-[#526174]">
                    Active Valid
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[#0D4D56]">
                    {stats.valid}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DFE4E8] bg-white p-4">
                  <div className="text-xs font-medium text-[#526174]">
                    Expiring (&le; 60d)
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold text-amber-600">
                    {stats.expiringSoon}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DFE4E8] bg-white p-4">
                  <div className="text-xs font-medium text-[#526174]">
                    Expired / Suspended
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold text-red-600">
                    {stats.expired + stats.suspended}
                  </div>
                </div>
              </div>

              {/* Search & Filter */}
              <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#DFE4E8] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRefresh(search, statusFilter);
                  }}
                  className="flex flex-1 gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526174]" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search by Vessel Name, IMO No., Certificate No., or Client..."
                      className="w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] py-2 pl-9 pr-3 text-sm text-[#101D30] focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#101D30] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D4D56]"
                  >
                    Search
                  </button>
                </form>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => {
                      const next = e.target.value;
                      setStatusFilter(next);
                      handleRefresh(search, next);
                    }}
                    className="rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="VALID">Valid Only</option>
                    <option value="EXPIRED">Expired</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleRefresh()}
                    aria-label="Refresh records"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFE4E8] bg-white text-[#526174] hover:border-[#101D30]"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Certificates Table */}
              <div className="mt-4 overflow-hidden rounded-xl border border-[#DFE4E8] bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#DFE4E8] bg-[#F8F9FA] font-mono text-[11px] uppercase tracking-wider text-[#526174]">
                        <th className="px-4 py-3">Certificate</th>
                        <th className="px-4 py-3">Vessel &amp; Client</th>
                        <th className="px-4 py-3">IMO</th>
                        <th className="px-4 py-3">Validity</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions &amp; QR</th>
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
                          <tr key={item.id} className="hover:bg-[#F8F9FA]/70">
                            <td className="px-4 py-3.5 align-top">
                              <div className="font-mono text-xs font-bold text-[#101D30]">
                                {item.certificateNumber}
                              </div>
                              <div className="mt-0.5 max-w-[210px] text-xs text-[#526174]">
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
                                  onClick={() => setQrModalItem(item)}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#0D4D56]/40 bg-[#0D4D56]/10 px-2.5 py-1.5 text-xs font-semibold text-[#0D4D56] hover:bg-[#0D4D56] hover:text-white"
                                >
                                  <QrCode className="h-3.5 w-3.5" />
                                  <span>QR</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  aria-label={`Edit ${item.certificateNumber}`}
                                  className="rounded-md border border-[#DFE4E8] p-1.5 text-[#526174] hover:border-[#101D30] hover:text-[#101D30]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <a
                                  href={item.qrTargetUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Verify ${item.certificateNumber} on Website`}
                                  className="rounded-md border border-[#DFE4E8] p-1.5 text-[#526174] hover:border-[#0D4D56] hover:text-[#0D4D56]"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  aria-label={`Delete ${item.certificateNumber}`}
                                  className="rounded-md border border-[#DFE4E8] p-1.5 text-[#526174] hover:border-red-300 hover:bg-red-50 hover:text-red-700"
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
          )}

          {/* TAB 2: REAL SURVEY INQUIRIES */}
          {activeTab === "inquiries" && (
            <div>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#101D30]">
                    Survey &amp; Contact Inquiries
                  </h1>
                  <p className="mt-1 text-sm text-[#526174]">
                    Live inquiries submitted from the public website Contact
                    Desk.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Filter inquiries by status"
                    value={inquiryStatusFilter}
                    onChange={(e) => {
                      const next = e.target.value;
                      setInquiryStatusFilter(next);
                      handleRefreshInquiries(next);
                    }}
                    className="rounded-lg border border-[#DFE4E8] bg-white px-3 py-2 text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
                  >
                    <option value="ALL">
                      All Inquiries ({inquiryStats.total})
                    </option>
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
                    onClick={() => handleRefreshInquiries()}
                    aria-label="Refresh inquiries"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFE4E8] bg-white text-[#526174] hover:border-[#101D30]"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {inquiries.length === 0 ? (
                  <div className="rounded-xl border border-[#DFE4E8] bg-white p-10 text-center text-sm text-[#526174]">
                    No inquiries received yet. Submissions from the website
                    Contact form appear here automatically.
                  </div>
                ) : (
                  inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="rounded-xl border border-[#DFE4E8] bg-white p-6 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[#101D30] px-2 py-0.5 font-mono text-xs font-semibold text-[#F2C46D]">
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
                            From <span className="font-semibold">{inq.name}</span>{" "}
                            ({inq.email})
                            {inq.companyOrImo ? ` · ${inq.companyOrImo}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Status for ${inq.referenceCode}`}
                            value={inq.status}
                            onChange={(e) =>
                              handleInquiryStatusChange(
                                inq.id,
                                e.target.value as InquiryStatus
                              )
                            }
                            className="rounded-md border border-[#DFE4E8] bg-[#F8F9FA] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#101D30] focus:border-[#0D4D56] focus:outline-none"
                          >
                            <option value="NEW">NEW</option>
                            <option value="IN_REVIEW">IN_REVIEW</option>
                            <option value="RESOLVED">RESOLVED</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => setDeleteInquiryTarget(inq)}
                            aria-label={`Delete ${inq.referenceCode}`}
                            className="rounded-md border border-[#DFE4E8] p-1.5 text-[#526174] hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-4 rounded-lg border border-[#F1F4F7] bg-[#F8F9FA] p-4 text-sm leading-relaxed text-[#526174]">
                        {inq.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ACCOUNT & SECURITY */}
          {activeTab === "account" && (
            <div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#101D30]">
                  Administrator Account &amp; Security
                </h1>
                <p className="mt-1 text-sm text-[#526174]">
                  Manage your London HQ registry profile and rotate access
                  credentials. Changing your password revokes all prior sessions.
                </p>
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-[#DFE4E8] bg-white p-6 lg:col-span-5">
                  <div className="flex items-center gap-3 border-b border-[#F1F4F7] pb-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#032233] text-[#F2C46D]">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#101D30]">
                        {admin?.name}
                      </div>
                      <div className="font-mono text-xs text-[#526174]">
                        {admin?.email}
                      </div>
                    </div>
                  </div>

                  <dl className="mt-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <dt className="text-[#526174]">Authority Role</dt>
                      <dd className="rounded bg-[#F1F4F7] px-2 py-0.5 font-mono font-semibold text-[#101D30]">
                        {admin?.role}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#526174]">Registered Office</dt>
                      <dd className="font-medium text-[#101D30]">
                        13 London Wall, London 5PD, UK
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#526174]">Session Storage</dt>
                      <dd className="font-mono font-semibold text-[#0D4D56]">
                        HttpOnly Cookie + Token Check
                      </dd>
                    </div>
                  </dl>
                </div>

                <form
                  onSubmit={handleAccountSubmit}
                  noValidate
                  className="space-y-4 rounded-2xl border border-[#DFE4E8] bg-white p-6 lg:col-span-7"
                >
                  {accountMessage && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
                      {accountMessage}
                    </div>
                  )}
                  {accountError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                      {accountError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#101D30]">
                      Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3.5 py-2.5 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="border-t border-[#F1F4F7] pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-[#101D30]">
                          Change Password (optional)
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#526174]">
                          8+ chars including uppercase, lowercase, digit, and
                          symbol.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPasswords((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0D4D56]"
                      >
                        {showPasswords ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        <span>{showPasswords ? "Hide" : "Show"}</span>
                      </button>
                    </div>

                    <div className="mt-3 space-y-3">
                      <input
                        type={showPasswords ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Current password"
                        className="w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3.5 py-2.5 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type={showPasswords ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="New password"
                          className="w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3.5 py-2.5 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                        />
                        <input
                          type={showPasswords ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm new password"
                          className="w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3.5 py-2.5 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={accountSaving}
                      className="rounded-lg bg-[#0D4D56] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#083B43] disabled:opacity-60"
                    >
                      {accountSaving ? "Updating..." : "Save Account Changes"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Create / Edit Certificate Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/60 p-4 backdrop-blur-xs">
          <div
            data-lenis-prevent
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#F1F4F7] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#101D30]">
                  {editingItem
                    ? `Edit Certificate (${editingItem.certificateNumber})`
                    : "Issue New Vessel Certificate"}
                </h2>
                <p className="text-xs text-[#526174]">
                  Saved directly to the registry database with an instant
                  verifiable QR code.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-md p-1.5 text-[#526174] hover:bg-[#F8F9FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} noValidate className="space-y-4 p-6">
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
                      setForm({ ...form, vesselName: e.target.value });
                      if (fieldErrors.vesselName) {
                        setFieldErrors((p) => ({ ...p, vesselName: undefined }));
                      }
                    }}
                    placeholder="Vessel Name"
                    className={`mt-1 w-full rounded-lg border bg-[#F8F9FA] px-3 py-2 text-sm focus:bg-white focus:outline-none ${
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
                      setForm({ ...form, imoNumber: e.target.value });
                      if (fieldErrors.imoNumber) {
                        setFieldErrors((p) => ({ ...p, imoNumber: undefined }));
                      }
                    }}
                    placeholder="7-digit IMO Number"
                    className={`mt-1 w-full rounded-lg border bg-[#F8F9FA] px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none ${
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
                      setForm({ ...form, certificateNumber: e.target.value });
                      if (fieldErrors.certificateNumber) {
                        setFieldErrors((p) => ({
                          ...p,
                          certificateNumber: undefined,
                        }));
                      }
                    }}
                    placeholder="Certificate Number"
                    className={`mt-1 w-full rounded-lg border bg-[#F8F9FA] px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none ${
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
                      setForm({ ...form, certificateType: e.target.value });
                      if (fieldErrors.certificateType) {
                        setFieldErrors((p) => ({
                          ...p,
                          certificateType: undefined,
                        }));
                      }
                    }}
                    className={`mt-1 w-full rounded-lg border bg-[#F8F9FA] px-3 py-2 text-sm focus:bg-white focus:outline-none ${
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
                      setForm({ ...form, issueDate: e.target.value });
                      if (fieldErrors.issueDate) {
                        setFieldErrors((p) => ({ ...p, issueDate: undefined }));
                      }
                    }}
                    className={`mt-1 w-full rounded-lg border bg-[#F8F9FA] px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none ${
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
                      setForm({ ...form, validUntil: e.target.value });
                      if (fieldErrors.validUntil) {
                        setFieldErrors((p) => ({ ...p, validUntil: undefined }));
                      }
                    }}
                    className={`mt-1 w-full rounded-lg border bg-[#F8F9FA] px-3 py-2 font-mono text-sm focus:bg-white focus:outline-none ${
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
                      setForm({
                        ...form,
                        status: e.target.value as CertificateStatus,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm font-semibold focus:border-[#0D4D56] focus:bg-white focus:outline-none"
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
                    list="indian-ports"
                    value={form.portOfRegistry}
                    onChange={(e) =>
                      setForm({ ...form, portOfRegistry: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                  />
                  <datalist id="indian-ports">
                    {INDIAN_PORTS.map((port) => (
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
                      setForm({ ...form, ownerClient: e.target.value })
                    }
                    placeholder="Shipping Company"
                    className="mt-1 w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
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
                      setForm({ ...form, grossTonnage: e.target.value })
                    }
                    placeholder="Gross Tonnage"
                    className="mt-1 w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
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
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  placeholder="Optional class notation or endorsement notes"
                  className="mt-1 w-full rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2 text-sm focus:border-[#0D4D56] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#F1F4F7] pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-[#DFE4E8] px-4 py-2 text-sm font-semibold text-[#526174] hover:bg-[#F8F9FA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#0D4D56] px-5 py-2 text-sm font-semibold text-white hover:bg-[#083B43] disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingItem
                      ? "Update & Refresh QR"
                      : "Save & Generate QR"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Code Studio Modal */}
      {qrModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F1F4F7] bg-[#032233] px-6 py-4 text-white">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#F2C46D]">
                  CERTIFICATE VERIFICATION QR
                </div>
                <h2 className="text-base font-bold">
                  {qrModalItem.certificateNumber} · {qrModalItem.vesselName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setQrModalItem(null)}
                className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="flex flex-col items-center rounded-xl border border-[#DFE4E8] bg-[#F8F9FA] p-6 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrModalItem.qrPngDataUrl}
                  alt={`QR code for ${qrModalItem.certificateNumber}`}
                  className="h-52 w-52 rounded-lg border border-[#DFE4E8] bg-white p-2 shadow-xs"
                />
                <div className="mt-4 space-y-1">
                  <div className="text-sm font-bold text-[#101D30]">
                    {qrModalItem.vesselName} (IMO {qrModalItem.imoNumber})
                  </div>
                  <div className="font-mono text-xs text-[#526174]">
                    Certificate: {qrModalItem.certificateNumber} · Valid Until{" "}
                    {qrModalItem.validUntil}
                  </div>
                  <div className="pt-1">
                    <span
                      className={`inline-flex rounded-full px-3 py-0.5 font-mono text-[11px] font-semibold ${
                        qrModalItem.effectiveStatus === "VALID"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {qrModalItem.effectiveStatus}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2">
                <span className="flex-1 truncate font-mono text-[11px] text-[#526174]">
                  {qrModalItem.qrTargetUrl}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(qrModalItem.qrTargetUrl)}
                  className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[11px] font-semibold text-[#101D30] shadow-2xs hover:text-[#0D4D56]"
                >
                  {copiedUrl ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedUrl ? "Copied" : "Copy"}</span>
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleDownloadQrPng(qrModalItem)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#101D30] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#0D4D56]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DFE4E8] bg-white px-3 py-2.5 text-xs font-semibold text-[#101D30] hover:border-[#101D30]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print Slip</span>
                </button>
                <a
                  href={qrModalItem.qrTargetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0D4D56] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#083B43]"
                >
                  <span>Verify Live</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Certificate Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#DFE4E8] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#101D30]">
              Delete Certificate Record?
            </h3>
            <p className="mt-2 text-sm text-[#526174]">
              Remove{" "}
              <span className="font-mono font-semibold text-[#101D30]">
                {deleteTarget.certificateNumber}
              </span>{" "}
              ({deleteTarget.vesselName}, IMO {deleteTarget.imoNumber}) from the
              database?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-[#DFE4E8] px-4 py-2 text-sm font-semibold text-[#526174]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Inquiry Confirmation Modal */}
      {deleteInquiryTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#DFE4E8] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#101D30]">
              Delete Survey Inquiry?
            </h3>
            <p className="mt-2 text-sm text-[#526174]">
              Permanently delete inquiry{" "}
              <span className="font-mono font-semibold text-[#101D30]">
                {deleteInquiryTarget.referenceCode}
              </span>{" "}
              from {deleteInquiryTarget.name}?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteInquiryTarget(null)}
                className="rounded-lg border border-[#DFE4E8] px-4 py-2 text-sm font-semibold text-[#526174]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingInquiry}
                onClick={handleConfirmDeleteInquiry}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deletingInquiry ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Modal */}
      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/60 p-4 backdrop-blur-xs print:hidden">
          <div className="w-full max-w-md rounded-2xl border border-[#DFE4E8] bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <LogOut className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#101D30]">
                  Confirm Sign Out
                </h3>
                <p className="mt-1 text-sm text-[#526174]">
                  Are you sure you want to end your current Mumbai Registry
                  administrator session? Any unsaved modal changes will be lost.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="rounded-lg border border-[#DFE4E8] px-4 py-2 text-sm font-semibold text-[#526174] hover:bg-[#F8F9FA]"
              >
                Stay Signed In
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleConfirmedLogout}
                className="rounded-lg bg-[#101D30] px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60"
              >
                {loggingOut ? "Signing Out..." : "Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* Dedicated Single-Page A4 QR Verification Slip (Print Only) */}
    {qrModalItem && (
      <div className="hidden bg-white text-[#101D30] print:block">
        <div className="border-2 border-[#101D30] p-8">
          <div className="flex items-start justify-between border-b-2 border-[#0D4D56] pb-5">
            <div>
              <NavSafeLogo
                variant="dark"
                subtitle="Classification & Survey · UK HQ"
              />
              <p className="mt-2 text-xs text-[#526174]">
                13 London Wall, London 5PD, UK
              </p>
              <p className="font-mono text-[11px] text-[#526174]">
                Email: info@navsafeclass.com
              </p>
            </div>
            <div className="text-right">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D4D56]">
                OFFICIAL QR VERIFICATION SLIP
              </div>
              <div
                className={`mt-2 inline-block rounded px-3 py-1 font-mono text-xs font-bold ${
                  qrModalItem.effectiveStatus === "VALID"
                    ? "bg-[#0D4D56] text-white"
                    : qrModalItem.effectiveStatus === "SUSPENDED"
                      ? "bg-red-700 text-white"
                      : "bg-amber-600 text-white"
                }`}
              >
                STATUS: {qrModalItem.effectiveStatus}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-6">
            <div>
              <div className="font-mono text-xs text-[#526174]">
                CERTIFICATE NO. {qrModalItem.certificateNumber}
              </div>
              <h1 className="mt-1 text-2xl font-bold text-[#101D30]">
                {qrModalItem.vesselName}
              </h1>
              <p className="mt-1 text-sm font-semibold text-[#0D4D56]">
                {qrModalItem.certificateType}
              </p>
            </div>

            <div className="shrink-0 rounded-xl border border-[#DFE4E8] p-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrModalItem.qrPngDataUrl}
                alt={`QR code for ${qrModalItem.certificateNumber}`}
                className="h-44 w-44"
              />
              <div className="mt-1 font-mono text-[10px] font-semibold text-[#101D30]">
                SCAN TO VERIFY
              </div>
            </div>
          </div>

          <table className="mt-6 w-full border-collapse text-sm">
            <tbody className="divide-y divide-[#DFE4E8] border border-[#DFE4E8]">
              <tr>
                <th className="w-1/3 bg-[#F8F9FA] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Vessel Name
                </th>
                <td className="px-4 py-2.5 font-semibold text-[#101D30]">
                  {qrModalItem.vesselName}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  IMO Number
                </th>
                <td className="px-4 py-2.5 font-mono font-semibold text-[#101D30]">
                  {qrModalItem.imoNumber}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Certificate Number
                </th>
                <td className="px-4 py-2.5 font-mono font-semibold text-[#101D30]">
                  {qrModalItem.certificateNumber}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Issue Date &amp; Valid Until
                </th>
                <td className="px-4 py-2.5 font-mono font-semibold text-[#101D30]">
                  {qrModalItem.issueDate} &rarr; {qrModalItem.validUntil}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Registered Owner / Client
                </th>
                <td className="px-4 py-2.5 text-[#101D30]">
                  {qrModalItem.ownerClient || "—"}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Port of Registry
                </th>
                <td className="px-4 py-2.5 text-[#101D30]">
                  {qrModalItem.portOfRegistry}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Verification Hash
                </th>
                <td className="px-4 py-2.5 font-mono text-xs text-[#101D30]">
                  {qrModalItem.verificationHash}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mt-6 border-t border-[#DFE4E8] pt-4 text-[11px] text-[#526174]">
            Verification Link: {qrModalItem.qrTargetUrl}
          </div>
        </div>
      </div>
    )}
    </>
  );
}
