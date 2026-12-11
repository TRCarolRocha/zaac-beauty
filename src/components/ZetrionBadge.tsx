import React from "react";

interface ZetrionBadgeProps {
  /** Use "dark" em rodapés escuros (padrão) ou "light" em fundos claros */
  variant?: "dark" | "light";
}

export function ZetrionBadge({ variant = "dark" }: ZetrionBadgeProps) {
  const isDark = variant === "dark";

  return (
    <a
      href="https://zetrion.vercel.app"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Desenvolvido por Zetrion — Engenharia Web"
      className={`group inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border transition-all duration-300 ${
        isDark
          ? "bg-[#0A0A0A]/80 border-white/15 hover:border-[#2563EB]/70 hover:shadow-[0_0_16px_rgba(37,99,235,0.28)]"
          : "bg-[#0A0A0A] border-[#1f2937] hover:border-[#2563EB] hover:shadow-[0_4px_16px_rgba(37,99,235,0.25)]"
      }`}
    >
      <span className="text-[11px] font-medium text-[#9CA3AF] group-hover:text-[#E5E7EB] transition-colors">
        Desenvolvido por
      </span>

      <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />

      <span className="inline-flex items-center gap-1.5">
        {/* Ícone do Cursor Zetrion */}
        <svg
          viewBox="0 0 24 24"
          className="w-3.5 h-3.5 text-[#2563EB] -rotate-12 group-hover:scale-110 transition-transform duration-300 drop-shadow-[0_0_6px_rgba(37,99,235,0.7)]"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87a.5.5 0 0 0 .35-.85L6.35 2.85a.5.5 0 0 0-.85.35Z" />
        </svg>

        <span className="text-xs font-extrabold tracking-[0.14em] text-white">
          ZETRI
          <span className="bg-gradient-to-r from-blue-400 to-[#2563EB] bg-clip-text text-transparent">
            ON
          </span>
        </span>
      </span>
    </a>
  );
}