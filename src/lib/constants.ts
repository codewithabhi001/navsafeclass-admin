import type { CertificatePayload } from "@/lib/api";

export interface CertificateTemplateOption {
  code: string;
  category:
    | "Classification & Status"
    | "SOLAS Safety & Equipment"
    | "Load Line & Tonnage"
    | "MARPOL, BWM & Energy"
    | "ISM, ISPS, MLC & IHM";
  title: string;
  prefix: string;
}

export const CERTIFICATE_TEMPLATES: CertificateTemplateOption[] = [
  {
    code: "01",
    category: "Classification & Status",
    title: "Certificate of Class",
    prefix: "NV-COC",
  },
  {
    code: "02",
    category: "Classification & Status",
    title: "Ship Survey & Statutory Audit Status Report",
    prefix: "NV-SSR",
  },
  {
    code: "03",
    category: "SOLAS Safety & Equipment",
    title: "Cargo Ship Safety Construction Certificate (SOLAS)",
    prefix: "NV-CSSC",
  },
  {
    code: "04",
    category: "SOLAS Safety & Equipment",
    title: "Cargo Ship Safety Equipment Certificate (SOLAS)",
    prefix: "NV-CSSE",
  },
  {
    code: "05",
    category: "SOLAS Safety & Equipment",
    title: "Record of Equipment for Cargo Ship Safety (Form E)",
    prefix: "NV-ECSSE",
  },
  {
    code: "06",
    category: "SOLAS Safety & Equipment",
    title: "Cargo Ship Safety Radio Certificate (SOLAS)",
    prefix: "NV-CSSR",
  },
  {
    code: "07",
    category: "SOLAS Safety & Equipment",
    title: "Record of Equipment for Cargo Ship Safety (Form R)",
    prefix: "NV-ECSSR",
  },
  {
    code: "08",
    category: "Load Line & Tonnage",
    title: "International Load Line Certificate (ILLC 66/88)",
    prefix: "NV-ILLC",
  },
  {
    code: "09",
    category: "Load Line & Tonnage",
    title: "International Tonnage Certificate (1969)",
    prefix: "NV-ITC",
  },
  {
    code: "10",
    category: "MARPOL, BWM & Energy",
    title: "International Oil Pollution Prevention Certificate (IOPP)",
    prefix: "NV-IOPP",
  },
  {
    code: "11",
    category: "MARPOL, BWM & Energy",
    title: "Supplement to IOPP Certificate (Form B)",
    prefix: "NV-SIOPP",
  },
  {
    code: "12",
    category: "MARPOL, BWM & Energy",
    title: "International Air Pollution Prevention Certificate (IAPP)",
    prefix: "NV-IAPP",
  },
  {
    code: "13",
    category: "MARPOL, BWM & Energy",
    title: "Supplement to IAPP Certificate (MARPOL Annex VI)",
    prefix: "NV-SIAPP",
  },
  {
    code: "14",
    category: "MARPOL, BWM & Energy",
    title: "International Sewage Pollution Prevention Certificate (ISPP)",
    prefix: "NV-ISPP",
  },
  {
    code: "15",
    category: "MARPOL, BWM & Energy",
    title: "International Ballast Water Management Certificate (BWMC)",
    prefix: "NV-BWMC",
  },
  {
    code: "16",
    category: "MARPOL, BWM & Energy",
    title: "International Anti-Fouling System Certificate (AFSC)",
    prefix: "NV-AFSC",
  },
  {
    code: "17",
    category: "MARPOL, BWM & Energy",
    title: "International Energy Efficiency Certificate (IEEC)",
    prefix: "NV-IEEC",
  },
  {
    code: "18",
    category: "ISM, ISPS, MLC & IHM",
    title: "Document of Compliance (DOC — ISM Code)",
    prefix: "NV-DOC",
  },
  {
    code: "19",
    category: "ISM, ISPS, MLC & IHM",
    title: "Safety Management Certificate (SMC — ISM Code)",
    prefix: "NV-SMC",
  },
  {
    code: "20",
    category: "ISM, ISPS, MLC & IHM",
    title: "International Ship Security Certificate (ISSC — ISPS Code)",
    prefix: "NV-ISSC",
  },
  {
    code: "21",
    category: "ISM, ISPS, MLC & IHM",
    title: "Maritime Labour Statement of Compliance (MLC 2006)",
    prefix: "NV-MLC",
  },
  {
    code: "22",
    category: "ISM, ISPS, MLC & IHM",
    title: "International Certificate on Inventory of Hazardous Materials (IHM)",
    prefix: "NV-IHM",
  },
];

export const CERTIFICATE_CATEGORIES = [
  "Classification & Status",
  "SOLAS Safety & Equipment",
  "Load Line & Tonnage",
  "MARPOL, BWM & Energy",
  "ISM, ISPS, MLC & IHM",
] as const;

export const CERTIFICATE_TYPE_PRESETS = CERTIFICATE_TEMPLATES.map(
  (item) => item.title
);

export const PORT_OF_REGISTRY_PRESETS = [
  "Algiers, Algeria (Algeria International Ship Registry)",
  "London, United Kingdom",
  "Singapore",
  "Panama",
  "Monrovia, Liberia",
  "Majuro, Marshall Islands",
  "Valletta, Malta",
  "Nassau, Bahamas",
  "Hong Kong",
];

export const CERT_NO_REGEX = /^[A-Z0-9\-\/]{4,40}$/;
export const IMO_REGEX = /^\d{7}$/;
export const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;

export function getSuggestedCertPrefix(certificateType: string): string {
  const year = new Date().getFullYear();
  const matched = CERTIFICATE_TEMPLATES.find(
    (t) => t.title.toLowerCase() === certificateType.trim().toLowerCase()
  );
  return `${matched?.prefix ?? "NV"}-${year}-`;
}

export function isAutoCertPrefix(certNo: string): boolean {
  const trimmed = certNo.trim().toUpperCase();
  if (!trimmed) return true;
  return /^(NV-[A-Z0-9()-]+-\d{4}-)$/.test(trimmed);
}

export function createEmptyCertificateForm(
  withTodayDates = false,
  overrides?: Partial<CertificatePayload>
): CertificatePayload {
  let issueDate = "";
  let validUntil = "";
  if (withTodayDates) {
    const now = new Date();
    issueDate = now.toISOString().slice(0, 10);
    const fiveYears = new Date(now);
    fiveYears.setFullYear(fiveYears.getFullYear() + 5);
    validUntil = fiveYears.toISOString().slice(0, 10);
  }

  const defaultType = overrides?.certificateType || CERTIFICATE_TYPE_PRESETS[0];

  return {
    certificateNumber: overrides?.certificateNumber ?? getSuggestedCertPrefix(defaultType),
    imoNumber: overrides?.imoNumber ?? "",
    vesselName: overrides?.vesselName ?? "",
    certificateType: defaultType,
    ownerClient: overrides?.ownerClient ?? "",
    portOfRegistry: overrides?.portOfRegistry ?? PORT_OF_REGISTRY_PRESETS[0],
    grossTonnage: overrides?.grossTonnage ?? "",
    issueDate: overrides?.issueDate ?? issueDate,
    validUntil: overrides?.validUntil ?? validUntil,
    status: overrides?.status ?? "VALID",
    remarks: overrides?.remarks ?? "",
  };
}
