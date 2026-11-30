import type { CertificatePayload } from "@/lib/api";

export const CERTIFICATE_TYPE_PRESETS = [
  "Certificate of Classification (Hull & Machinery)",
  "Cargo Ship Safety Construction Certificate (SOLAS)",
  "Cargo Ship Safety Equipment Certificate (SOLAS)",
  "International Load Line Certificate (ILLC 66/88)",
  "International Oil Pollution Prevention (MARPOL)",
  "Safety Management Certificate (ISM Code)",
  "International Ship Security Certificate (ISPS)",
  "Maritime Labour Certificate (MLC 2006)",
];

export const PORT_OF_REGISTRY_PRESETS = [
  "London, United Kingdom",
  "Mumbai, Maharashtra, India",
  "Kandla, Gujarat, India",
  "Mundra, Gujarat, India",
  "Chennai, Tamil Nadu, India",
  "Kochi, Kerala, India",
  "Visakhapatnam, Andhra Pradesh, India",
  "Kolkata, West Bengal, India",
  "Singapore",
];

export const CERT_NO_REGEX = /^[A-Z0-9\-\/]{4,40}$/;
export const IMO_REGEX = /^\d{7}$/;
export const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;

export function createEmptyCertificateForm(
  withTodayDates = false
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

  return {
    certificateNumber: "",
    imoNumber: "",
    vesselName: "",
    certificateType: CERTIFICATE_TYPE_PRESETS[0],
    ownerClient: "",
    portOfRegistry: PORT_OF_REGISTRY_PRESETS[0],
    grossTonnage: "",
    issueDate,
    validUntil,
    status: "VALID",
    remarks: "",
  };
}
