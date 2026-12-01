"use client";

import React, { useState } from "react";
import { Check, Copy, Download, ExternalLink, Printer, X } from "lucide-react";
import { NavSafeLogo } from "@/components/NavSafeLogo";
import type { CertificateRecord } from "@/lib/api";

interface QrStudioModalProps {
  record: CertificateRecord | null;
  onClose: () => void;
}

export function QrStudioModal({ record, onClose }: QrStudioModalProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!record) return null;

  const handleCopyUrl = (url: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const handleDownloadQrPng = () => {
    const link = document.createElement("a");
    link.href = record.qrPngDataUrl;
    link.download = `${record.certificateNumber}-QR.png`;
    link.click();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/65 p-4 backdrop-blur-xs print:hidden">
        <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b-2 border-[#B88628] bg-[#062B40] px-6 py-4 text-white">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[#F2C46D]">
                CERTIFICATE VERIFICATION QR
              </div>
              <h2 className="text-base font-bold">
                {record.certificateNumber} · {record.vesselName}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close QR studio"
              className="rounded-[6px] p-1 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6">
            <div className="flex flex-col items-center rounded-2xl border border-[#DFE4E8] bg-[#F8F9FA] p-6 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={record.qrPngDataUrl}
                alt={`QR code for ${record.certificateNumber}`}
                className="h-52 w-52 rounded-xl border border-[#DFE4E8] bg-white p-2 shadow-xs"
              />
              <div className="mt-4 space-y-1">
                <div className="text-sm font-bold text-[#101D30]">
                  {record.certificateScope === "COMPANY"
                    ? `${record.ownerClient || record.vesselName} (Company DOC)`
                    : `${record.vesselName} (IMO ${record.imoNumber})`}
                </div>
                <div className="font-mono text-xs text-[#526174]">
                  Certificate: {record.certificateNumber} · Valid Until{" "}
                  {record.validUntil}
                </div>
                <div className="pt-1">
                  <span
                    className={`inline-flex rounded-full px-3 py-0.5 font-mono text-[11px] font-semibold ${
                      record.effectiveStatus === "VALID"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {record.effectiveStatus}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-[6px] border border-[#DFE4E8] bg-[#F8F9FA] px-3 py-2">
              <span className="flex-1 truncate font-mono text-[11px] text-[#526174]">
                {record.qrTargetUrl}
              </span>
              <button
                type="button"
                onClick={() => handleCopyUrl(record.qrTargetUrl)}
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
                onClick={handleDownloadQrPng}
                className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#062B40] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0D4D56]"
              >
                <Download className="h-3.5 w-3.5 text-[#F2C46D]" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 rounded-[6px] border border-[#DFE4E8] bg-white px-3 py-2.5 text-xs font-semibold text-[#101D30] transition-colors hover:border-[#0D4D56]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Slip</span>
              </button>
              <a
                href={record.qrTargetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#0D4D56] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#083B43]"
              >
                <span>Verify Live</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#F2C46D]" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Single-Page A4 QR Verification Slip (Print Only) */}
      <div className="hidden bg-white text-[#101D30] print:block">
        <div className="border-2 border-[#062B40] p-6 print:break-inside-avoid">
          <div className="flex items-start justify-between border-b-2 border-[#B88628] pb-4">
            <div>
              <NavSafeLogo
                variant="dark"
                subtitle="Classification & Survey · UK HQ"
              />
              <p className="mt-1.5 text-xs text-[#526174]">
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
                  record.effectiveStatus === "VALID"
                    ? "bg-[#0D4D56] text-white"
                    : record.effectiveStatus === "SUSPENDED"
                      ? "bg-red-700 text-white"
                      : "bg-amber-600 text-white"
                }`}
              >
                STATUS: {record.effectiveStatus}
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-6">
            <div>
              <div className="font-mono text-xs text-[#526174]">
                CERTIFICATE NO. {record.certificateNumber}
              </div>
              <h1 className="mt-1 text-2xl font-bold text-[#101D30]">
                {record.vesselName}
              </h1>
              <p className="mt-1 text-sm font-semibold text-[#0D4D56]">
                {record.certificateType}
              </p>
            </div>

            <div className="shrink-0 rounded-xl border border-[#DFE4E8] p-2.5 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={record.qrPngDataUrl}
                alt={`QR code for ${record.certificateNumber}`}
                className="h-36 w-36"
              />
              <div className="mt-1 font-mono text-[10px] font-semibold text-[#101D30]">
                SCAN TO VERIFY
              </div>
            </div>
          </div>

          <table className="mt-5 w-full border-collapse text-sm">
            <tbody className="divide-y divide-[#DFE4E8] border border-[#DFE4E8]">
              <tr>
                <th className="w-1/3 bg-[#F8F9FA] px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Vessel Name
                </th>
                <td className="px-4 py-2 font-semibold text-[#101D30]">
                  {record.vesselName}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  IMO Number
                </th>
                <td className="px-4 py-2 font-mono font-semibold text-[#101D30]">
                  {record.imoNumber}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Certificate Number
                </th>
                <td className="px-4 py-2 font-mono font-semibold text-[#101D30]">
                  {record.certificateNumber}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Issue Date &amp; Valid Until
                </th>
                <td className="px-4 py-2 font-mono font-semibold text-[#101D30]">
                  {record.issueDate} &rarr; {record.validUntil}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Registered Owner / Client
                </th>
                <td className="px-4 py-2 text-[#101D30]">
                  {record.ownerClient || "—"}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Port of Registry
                </th>
                <td className="px-4 py-2 text-[#101D30]">
                  {record.portOfRegistry}
                </td>
              </tr>
              <tr>
                <th className="bg-[#F8F9FA] px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-[#526174]">
                  Verification Hash
                </th>
                <td className="px-4 py-2 font-mono text-xs text-[#101D30]">
                  {record.verificationHash}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mt-5 border-t border-[#DFE4E8] pt-3 text-[11px] text-[#526174]">
            Verification Link: {record.qrTargetUrl}
          </div>
        </div>
      </div>
    </>
  );
}
