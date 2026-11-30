import React from "react";

export function NavSafeLogo({
  variant = "dark",
  subtitle = "Registry Admin · London HQ",
}: {
  variant?: "dark" | "light";
  subtitle?: string;
}) {
  const isLight = variant === "light";
  const primary = isLight ? "#FFFFFF" : "#101D30";
  const accent = isLight ? "#F2C46D" : "#B88628";

  return (
    <span className="inline-flex items-center gap-3 select-none">
      <svg
        width="36"
        height="36"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <polygon
          points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
          stroke={primary}
          strokeWidth="2.2"
          fill={isLight ? "rgba(255,255,255,0.06)" : "rgba(9,21,38,0.04)"}
        />
        <path
          d="M24 12V34M16 20H32M15.5 29C17.2 33 20.4 35 24 35C27.6 35 30.8 33 32.5 29"
          stroke={primary}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="12" r="2.3" fill={accent} />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`text-sm font-bold tracking-[0.14em] uppercase ${
            isLight ? "text-white" : "text-[#101D30]"
          }`}
        >
          NAVSAFE
        </span>
        <span
          className={`mt-1 text-[10px] font-medium tracking-[0.14em] uppercase ${
            isLight ? "text-slate-300" : "text-[#526174]"
          }`}
        >
          {subtitle}
        </span>
      </span>
    </span>
  );
}
