export type CertificateStatus = "VALID" | "EXPIRED" | "SUSPENDED";
export type CertificateScope = "VESSEL" | "COMPANY";
export type InquiryStatus = "NEW" | "IN_REVIEW" | "RESOLVED";

export interface CertificateRecord {
  id: number;
  certificateNumber: string;
  certificateScope: CertificateScope;
  imoNumber: string;
  vesselName: string;
  certificateType: string;
  ownerClient: string;
  portOfRegistry: string;
  grossTonnage: string;
  issueDate: string;
  validUntil: string;
  status: CertificateStatus;
  effectiveStatus: CertificateStatus;
  daysRemaining: number;
  remarks: string;
  issuingOffice: string;
  verificationHash: string;
  qrTargetUrl: string;
  qrSvg: string;
  qrPngDataUrl: string;
  templateCode?: string | null;
  templateCategory?: string | null;
  isNew?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CertificateStats {
  total: number;
  valid: number;
  expired: number;
  suspended: number;
  expiringSoon: number;
}

export interface InquiryRecord {
  id: number;
  referenceCode: string;
  deskCity: string;
  name: string;
  email: string;
  companyOrImo: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface InquiryStats {
  total: number;
  newCount: number;
  inReview: number;
  resolved: number;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface CertificatePayload {
  certificateNumber: string;
  certificateScope?: CertificateScope;
  imoNumber: string;
  vesselName: string;
  certificateType: string;
  ownerClient: string;
  portOfRegistry: string;
  grossTonnage: string;
  issueDate: string;
  validUntil: string;
  status: CertificateStatus;
  remarks: string;
}

export interface VesselRecord {
  id: number;
  companyId: number;
  vesselName: string;
  imoNumber: string;
  portOfRegistry: string;
  grossTonnage: string;
  vesselType: string;
  certificateCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyRecord {
  id: number;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  defaultPort: string;
  address: string;
  notes: string;
  vesselCount: number;
  certificateCount: number;
  vessels: VesselRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface CompanyPayload {
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  country?: string;
  defaultPort?: string;
  address?: string;
  notes?: string;
}

export interface VesselPayload {
  companyId: number;
  vesselName: string;
  imoNumber: string;
  portOfRegistry?: string;
  grossTonnage?: string;
  vesselType?: string;
}

export interface BatchCertificateResult {
  created: CertificateRecord[];
  failed: {
    certificateNumber: string;
    certificateType: string;
    error: string;
  }[];
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const API_BASE_URL = "/api";

export const WEBSITE_URL = (
  process.env.NEXT_PUBLIC_WEBSITE_URL || "https://navsafeclass.com"
).replace(/\/+$/, "");

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Unable to reach the registry server. Check your connection and retry.",
      503
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (Array.isArray(data?.message) ? data.message[0] : data?.message) ||
      `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export function loginAdmin(email: string, password: string) {
  return apiFetch<{ admin: AdminUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function logoutAdmin() {
  return apiFetch<{ loggedOut: boolean }>("/auth/logout", {
    method: "POST",
  });
}

export function getCurrentAdmin() {
  return apiFetch<{ admin: AdminUser }>("/auth/me");
}

export function updateAdminAccount(payload: {
  email?: string;
  name?: string;
  currentPassword?: string;
  newPassword?: string;
}) {
  return apiFetch<{ admin: AdminUser }>("/auth/account", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function listCertificates(search?: string, status?: string) {
  const params = new URLSearchParams();
  if (search?.trim()) params.set("search", search.trim());
  if (status && status !== "ALL") params.set("status", status);
  const qs = params.toString() ? `?${params.toString()}` : "";
  return apiFetch<{ items: CertificateRecord[]; stats: CertificateStats }>(
    `/certificates${qs}`
  );
}

export function createCertificate(payload: CertificatePayload) {
  return apiFetch<CertificateRecord>("/certificates", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createCertificatesBatch(items: CertificatePayload[]) {
  return apiFetch<BatchCertificateResult>("/certificates/batch", {
    method: "POST",
    body: JSON.stringify({ items }),
  });
}

export function getFleetOverview() {
  return apiFetch<{
    companies: CompanyRecord[];
    stats: { totalCompanies: number; totalVessels: number };
  }>("/fleet");
}

export function createCompany(payload: CompanyPayload) {
  return apiFetch<CompanyRecord>("/fleet/companies", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCompany(id: number, payload: Partial<CompanyPayload>) {
  return apiFetch<CompanyRecord>(`/fleet/companies/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteCompany(id: number) {
  return apiFetch<{ deleted: true; id: number }>(`/fleet/companies/${id}`, {
    method: "DELETE",
  });
}

export function createVessel(payload: VesselPayload) {
  return apiFetch<VesselRecord>("/fleet/vessels", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateVessel(id: number, payload: Partial<VesselPayload>) {
  return apiFetch<VesselRecord>(`/fleet/vessels/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteVessel(id: number) {
  return apiFetch<{ deleted: true; id: number }>(`/fleet/vessels/${id}`, {
    method: "DELETE",
  });
}

export function updateCertificate(
  id: number,
  payload: Partial<CertificatePayload>
) {
  return apiFetch<CertificateRecord>(`/certificates/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteCertificate(id: number) {
  return apiFetch<{ deleted: true; id: number }>(`/certificates/${id}`, {
    method: "DELETE",
  });
}

export function listInquiries(status?: string) {
  const params = new URLSearchParams();
  if (status && status !== "ALL") params.set("status", status);
  const qs = params.toString() ? `?${params.toString()}` : "";
  return apiFetch<{ items: InquiryRecord[]; stats: InquiryStats }>(
    `/inquiries${qs}`
  );
}

export function updateInquiryStatus(id: number, status: InquiryStatus) {
  return apiFetch<InquiryRecord>(`/inquiries/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function deleteInquiry(id: number) {
  return apiFetch<{ deleted: true; id: number }>(`/inquiries/${id}`, {
    method: "DELETE",
  });
}
