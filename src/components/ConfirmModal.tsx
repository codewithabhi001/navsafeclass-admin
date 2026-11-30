"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  loadingLabel: string;
  cancelLabel?: string;
  loading: boolean;
  tone?: "danger" | "warning";
  icon?: React.ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  loadingLabel,
  cancelLabel = "Cancel",
  loading,
  tone = "danger",
  icon,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  if (!open) return null;

  const isDanger = tone === "danger";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#032233]/65 p-4 backdrop-blur-xs print:hidden">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#DFE4E8] bg-white shadow-2xl"
      >
        <div className="h-1 w-full bg-[#B88628]" />
        <div className="p-6">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isDanger
                  ? "bg-red-50 text-red-600"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {icon ?? <AlertTriangle className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#101D30]">{title}</h3>
              <div className="mt-1.5 text-sm leading-relaxed text-[#526174]">
                {description}
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3 border-t border-[#F1F4F7] pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-[6px] border border-[#DFE4E8] bg-white px-4 py-2 text-sm font-semibold text-[#526174] transition-colors hover:border-[#101D30] hover:text-[#101D30]"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={onConfirm}
              className={`rounded-[6px] px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
                isDanger
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-[#062B40] hover:bg-red-600"
              }`}
            >
              {loading ? loadingLabel : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
