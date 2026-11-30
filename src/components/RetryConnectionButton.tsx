"use client";

import React from "react";
import { RefreshCw } from "lucide-react";

export function RetryConnectionButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#0D4D56] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#083B43]"
    >
      <RefreshCw className="h-3.5 w-3.5 text-[#F2C46D]" />
      <span>Retry Connection</span>
    </button>
  );
}
