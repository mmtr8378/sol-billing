"use client";

import React from "react";

interface SolLogoProps {
  compact?: boolean;
  variant?: "app" | "mobile" | "document";
}

const LOGO_SRC = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/solhome_logo.png`;

/**
 * 合同会社Sol Home 公式ロゴ表示コンポーネント
 */
export function SolLogo({ compact = false, variant = "app" }: SolLogoProps) {
  if (variant === "mobile" || compact) {
    return (
      <div className="flex items-center select-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LOGO_SRC}
          alt="合同会社Sol Home"
          className="h-9 w-auto object-contain"
        />
      </div>
    );
  }

  if (variant === "document") {
    return (
      <div className="flex flex-col items-end select-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LOGO_SRC}
          alt="合同会社Sol Home"
          className="h-11 w-auto object-contain"
        />
        <p className="mt-1 text-xs font-extrabold text-[#2D221C]">
          合同会社Sol Home
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1.5 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={LOGO_SRC}
        alt="合同会社Sol Home"
        className="h-12 w-auto max-w-full object-contain"
      />
      <span className="inline-flex items-center rounded-full bg-[#FFF4E8] px-2.5 py-0.5 text-[11px] font-bold text-[#B85418]">
        見積・請求・入金管理
      </span>
    </div>
  );
}

/**
 * 書類プレビュー・PDF用の電子角印（サンプル）
 */
export function SolDigitalSeal() {
  return (
    <div
      className="inline-flex h-16 w-16 flex-col items-center justify-center rounded-lg border-2 border-[#E04F3E]/85 bg-[#E04F3E]/[0.04] p-1 text-center font-bold leading-[1.15] text-[#E04F3E]/90 select-none"
      title="電子印影（合同会社Sol Home）"
    >
      <span className="text-[9px] tracking-widest">合同会社</span>
      <span className="text-[11px] tracking-tight">SolHome</span>
      <span className="text-[9px] tracking-widest">之印</span>
    </div>
  );
}
