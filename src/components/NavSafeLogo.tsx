/* eslint-disable @next/next/no-img-element */
import React from "react";

export function NavSafeLogo({
  variant = "dark",
  subtitle,
  compact = false,
}: {
  variant?: "dark" | "light";
  subtitle?: string;
  compact?: boolean;
}) {
  const isLight = variant === "light";
  const src = isLight
    ? "/images/navsafe-logo-light.png"
    : "/images/navsafe-logo.png";

  const showMetaTag =
    Boolean(subtitle) &&
    !subtitle?.toLowerCase().includes("classification & survey");

  return (
    <span className="inline-flex flex-col items-start select-none">
      <img
        src={src}
        alt="NavSafe Classification & Survey"
        width={829}
        height={251}
        decoding="async"
        className={`w-auto object-contain ${
          compact ? "h-9" : "h-11 sm:h-12"
        }`}
      />
      {showMetaTag && (
        <span
          className={`mt-1.5 font-mono text-[9.5px] font-semibold tracking-[0.14em] uppercase ${
            isLight ? "text-[#F2C46D]" : "text-[#0D4D56]"
          }`}
        >
          {subtitle}
        </span>
      )}
    </span>
  );
}
