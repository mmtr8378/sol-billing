"use client";

import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, ZoomIn } from "lucide-react";
import {
  formatDateJp,
  formatYen,
  MOCK_COMPANY,
  type BillingDocument,
} from "@/lib/mock-data";
import type { MonthlyInvoiceSummary } from "@/lib/export-utils";
import { SolDigitalSeal, SolLogo } from "./SolLogo";

/** A4縦（96dpi実寸） */
export const A4_WIDTH_PX = 794;
export const A4_HEIGHT_PX = 1123;

type ZoomMode = "fit-width" | "fit-page" | "actual";

/**
 * 画面表示用 A4用紙スケーリングコンテナ
 * どの画面幅（スマホ・タブレット・PC）でも A4縦（210mm × 297mm）の比率を崩さず綺麗に表示する
 */
export function A4PaperViewport({
  children,
  pageCount = 1,
}: {
  children: React.ReactNode;
  pageCount?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [zoomMode, setZoomMode] = useState<ZoomMode>(
    pageCount === 1 ? "fit-page" : "fit-width"
  );
  const [containerSize, setContainerSize] = useState({ width: 820, height: 680 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      setContainerSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const availW = Math.max(280, containerSize.width - 36);
  const availH = Math.max(360, containerSize.height - 64);

  const scale = (() => {
    if (zoomMode === "actual") return 1;
    if (zoomMode === "fit-page") {
      return Math.min(1, availW / A4_WIDTH_PX, availH / A4_HEIGHT_PX);
    }
    return Math.min(1, availW / A4_WIDTH_PX);
  })();

  const pages = React.Children.toArray(children);
  const scaledW = Math.round(A4_WIDTH_PX * scale);
  const scaledH = Math.round(A4_HEIGHT_PX * scale);

  return (
    <div
      ref={containerRef}
      className="flex flex-1 flex-col overflow-hidden bg-[#ECE5DD]"
    >
      {/* 表示倍率ツールバー */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFD5CA] bg-[#F6F1EB] px-4 py-2 text-[11px] font-bold text-[#6D5B50]">
        <span className="inline-flex items-center gap-2">
          <span className="rounded-full bg-white px-2.5 py-0.5 font-extrabold text-[#2D221C] shadow-2xs">
            A4縦（210 × 297 mm）
          </span>
          <span>
            全 {pages.length} ページ ／ 表示倍率 {Math.round(scale * 100)}%
          </span>
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomMode("fit-page")}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 transition ${
              zoomMode === "fit-page"
                ? "bg-[#2D221C] text-white"
                : "bg-white text-[#6D5B50] hover:bg-orange-50"
            }`}
          >
            <Minimize2 className="h-3 w-3" />
            1ページ全体表示
          </button>
          <button
            type="button"
            onClick={() => setZoomMode("fit-width")}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 transition ${
              zoomMode === "fit-width"
                ? "bg-[#2D221C] text-white"
                : "bg-white text-[#6D5B50] hover:bg-orange-50"
            }`}
          >
            <Maximize2 className="h-3 w-3" />
            横幅に合わせる
          </button>
          <button
            type="button"
            onClick={() => setZoomMode("actual")}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 transition ${
              zoomMode === "actual"
                ? "bg-[#2D221C] text-white"
                : "bg-white text-[#6D5B50] hover:bg-orange-50"
            }`}
          >
            <ZoomIn className="h-3 w-3" />
            A4実寸 (100%)
          </button>
        </div>
      </div>

      {/* A4用紙プレビュー領域 */}
      <div className="flex-1 overflow-auto p-4 sm:p-5">
        <div className="flex flex-col items-center gap-6">
          {pages.map((page, idx) => (
            <div
              key={idx}
              style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
              className="relative shrink-0"
            >
              <div
                style={{
                  width: `${A4_WIDTH_PX}px`,
                  height: `${A4_HEIGHT_PX}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }}
              >
                {page}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * 見積書・請求書・領収書 共通 A4帳票コンポーネント（210mm × 297mm 厳密準拠）
 * - お客様・税理士提出用（仕入原価・粗利などの社内数値は一切印字しない）
 */
export function A4DocumentSheet({
  document: doc,
  pageNumber,
  totalPages,
}: {
  document: BillingDocument;
  pageNumber?: number;
  totalPages?: number;
}) {
  const titleJp =
    doc.docType === "ESTIMATE"
      ? "御 見 積 書"
      : doc.docType === "INVOICE"
        ? "御 請 求 書"
        : "領 収 書";

  const amountCaption =
    doc.docType === "RECEIPT"
      ? "領収金額（税込）"
      : doc.docType === "ESTIMATE"
        ? "御見積金額（税込）"
        : "御請求金額（税込）";

  const dateSecondLabel =
    doc.docType === "ESTIMATE" ? "有効期限" : "お支払期限";

  const showStampBox =
    doc.docType === "RECEIPT" && doc.totals.totalSubtotal >= 50000;

  // A4用紙としてバランスよく見えるよう、明細が少ない場合は空の罫線行で補完（最低8行）
  const minRows = doc.items.length > 10 ? doc.items.length : 8;
  const emptyRowCount = Math.max(0, minRows - doc.items.length);
  const compactRows = doc.items.length > 10;

  return (
    <article className="a4-page">
      {/* 上部〜中央メイン領域 */}
      <div>
        {/* タイトル＆日付ヘッダー */}
        <div className="flex items-end justify-between border-b-[3px] border-[#FF7A2F] pb-3.5">
          <div>
            <h2 className="text-[26px] font-extrabold tracking-[0.26em] text-[#2D221C]">
              {titleJp}
            </h2>
            <p className="mt-1 text-xs font-bold text-[#7C6A5E] tabular-nums">
              書類番号：{doc.docNumber}
              {doc.sourceDocNumber ? ` ／ 参照番号：${doc.sourceDocNumber}` : ""}
            </p>
          </div>

          <div className="text-right text-xs font-semibold text-[#5E4E44] tabular-nums">
            <p>
              {doc.docType === "RECEIPT" ? "領収日" : "発行日"}：
              {formatDateJp(doc.issueDate)}
            </p>
            {doc.docType !== "RECEIPT" && (
              <p className="mt-1">
                {dateSecondLabel}：{formatDateJp(doc.dueDate)}
              </p>
            )}
          </div>
        </div>

        {/* 宛先（左）＆ 発行元＋ロゴ＋角印（右） */}
        <div className="mt-6 grid grid-cols-12 gap-6">
          <div className="col-span-7 space-y-3">
            <div className="border-b-2 border-[#2D221C] pb-1.5">
              <span className="text-xl font-extrabold text-[#2D221C]">
                {doc.clientName}
              </span>
              {!doc.clientName.endsWith("様") && (
                <span className="ml-2 text-sm font-bold text-[#2D221C]">御中</span>
              )}
            </div>

            <p className="text-xs font-bold text-[#4E4037]">
              件名：{doc.title}
            </p>

            <p className="text-[11px] text-[#7C6A5E]">
              {doc.docType === "ESTIMATE"
                ? "下記の通り御見積申し上げます。ご検討のほどよろしくお願い申し上げます。"
                : doc.docType === "INVOICE"
                  ? "下記の通り御請求申し上げます。期限までにお振込みをお願いいたします。"
                  : "下記の金額を正に領収いたしました。"}
            </p>

            <div className="rounded-xl border border-[#FFD6AD] bg-[#FFF8EE] px-4 py-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-extrabold text-[#8A7568]">
                  {amountCaption}
                </span>
                <span className="text-[26px] font-extrabold tracking-tight text-[#2D221C] tabular-nums">
                  {formatYen(doc.totals.totalAmount)} -
                </span>
              </div>
            </div>

            {doc.docType === "RECEIPT" && (
              <p className="pt-1 text-xs font-bold text-[#4E4037]">
                {doc.notes || "但し、上記工事代金として正に領収いたしました。"}
              </p>
            )}
          </div>

          <div className="col-span-5 flex flex-col items-end justify-between text-right text-[11px] leading-relaxed text-[#5E4E44]">
            <div className="flex flex-col items-end">
              <div className="mb-2 flex items-center gap-2.5">
                <SolLogo variant="document" />
                <SolDigitalSeal />
              </div>
              <p className="text-xs font-extrabold text-[#E85D0E]">
                登録番号：{MOCK_COMPANY.invoiceRegNumber}
              </p>
              <p className="mt-1">
                {MOCK_COMPANY.postalCode} {MOCK_COMPANY.address}
              </p>
              <p>TEL：{MOCK_COMPANY.phone}</p>
              <p>Email：{MOCK_COMPANY.email}</p>
            </div>

            {showStampBox && (
              <div className="mt-3 flex h-[60px] w-[76px] flex-col items-center justify-center rounded border border-dashed border-[#B5A599] text-[10px] font-bold text-[#8A7568]">
                <span>収入印紙</span>
                <span className="text-[8px]">（電子発行不要）</span>
              </div>
            )}
          </div>
        </div>

        {/* 明細テーブル */}
        <div className="mt-6">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-[#F3D2B3] bg-[#FFF2E4] text-[#5E4E44]">
                <th className="px-3 py-2 font-extrabold">品目・工事内容</th>
                <th className="w-[74px] px-2.5 py-2 text-right font-extrabold">
                  数量
                </th>
                <th className="w-[98px] px-2.5 py-2 text-right font-extrabold">
                  単価（税抜）
                </th>
                <th className="w-[54px] px-2 py-2 text-center font-extrabold">
                  税率
                </th>
                <th className="w-[106px] px-3 py-2 text-right font-extrabold">
                  金額（税抜）
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE3D8] border-b border-[#E5D5C5]">
              {doc.items.map((item, idx) => (
                <tr key={item.id} className={idx % 2 === 1 ? "bg-[#FFFDFB]" : ""}>
                  <td
                    className={`px-3 font-bold text-[#2D221C] ${
                      compactRows ? "py-1.5 text-[11px]" : "py-2.5"
                    }`}
                  >
                    {item.name}
                  </td>
                  <td
                    className={`px-2.5 text-right tabular-nums ${
                      compactRows ? "py-1.5 text-[11px]" : "py-2.5"
                    }`}
                  >
                    {item.quantity} {item.unit}
                  </td>
                  <td
                    className={`px-2.5 text-right tabular-nums ${
                      compactRows ? "py-1.5 text-[11px]" : "py-2.5"
                    }`}
                  >
                    {formatYen(item.unitPrice)}
                  </td>
                  <td
                    className={`px-2 text-center ${
                      compactRows ? "py-1.5 text-[11px]" : "py-2.5"
                    }`}
                  >
                    {item.taxRate === 0 ? "非課税" : `${item.taxRate}%`}
                  </td>
                  <td
                    className={`px-3 text-right font-bold tabular-nums ${
                      compactRows ? "py-1.5 text-[11px]" : "py-2.5"
                    }`}
                  >
                    {formatYen(doc.totals.lineAmounts[idx] ?? 0)}
                  </td>
                </tr>
              ))}
              {Array.from({ length: emptyRowCount }).map((_, idx) => (
                <tr key={`empty-${idx}`}>
                  <td className="px-3 py-2.5">&nbsp;</td>
                  <td className="px-2.5 py-2.5">&nbsp;</td>
                  <td className="px-2.5 py-2.5">&nbsp;</td>
                  <td className="px-2 py-2.5">&nbsp;</td>
                  <td className="px-3 py-2.5">&nbsp;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 下部固定バランス領域：振込先・備考・税率別内訳・フッター */}
      <div className="space-y-4">
        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-7 rounded-xl border border-[#EFE2D5] bg-[#FFFBF6] p-4 text-[11px] leading-relaxed text-[#5E4E44]">
            {doc.docType !== "RECEIPT" ? (
              <>
                <p className="text-xs font-extrabold text-[#2D221C]">
                  お振込先口座
                </p>
                <p className="mt-1 font-bold">
                  {MOCK_COMPANY.bankAccount.bankName}{" "}
                  {MOCK_COMPANY.bankAccount.branchName}
                </p>
                <p>
                  {MOCK_COMPANY.bankAccount.accountType}{" "}
                  {MOCK_COMPANY.bankAccount.accountNumber} ／ 口座名義：
                  {MOCK_COMPANY.bankAccount.accountHolder}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-extrabold text-[#2D221C]">
                  領収内訳・決済方法
                </p>
                <p className="mt-1">決済方法：銀行振込</p>
                <p className="text-[10px] text-[#7C6A5E]">
                  ※ 本領収書は電子データにて発行しています。
                </p>
              </>
            )}

            {doc.notes && doc.docType !== "RECEIPT" && (
              <div className="mt-2.5 border-t border-orange-100 pt-2">
                <p className="font-bold text-[#7C6A5E]">備考</p>
                <p className="text-[#5E4E44]">{doc.notes}</p>
              </div>
            )}
          </div>

          <div className="col-span-5 flex flex-col justify-between rounded-xl border border-[#EFE2D5] bg-white p-4 text-xs tabular-nums">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="font-bold text-[#7C6A5E]">小計（税抜）</span>
                <span className="font-extrabold text-[#2D221C]">
                  {formatYen(doc.totals.totalSubtotal)}
                </span>
              </div>
              {doc.totals.buckets.map((b) => (
                <div
                  key={b.taxRate}
                  className="flex justify-between text-[11px] text-[#7C6A5E]"
                >
                  <span>
                    {b.taxRate === 0
                      ? `非課税（${formatYen(b.subtotal)}）`
                      : `${b.taxRate}%対象（${formatYen(b.subtotal)}）税`}
                  </span>
                  <span className="font-bold">{formatYen(b.taxAmount)}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-baseline justify-between border-t-2 border-[#FF7A2F]/50 pt-2.5 font-extrabold text-[#2D221C]">
              <span className="text-xs">合計金額（税込）</span>
              <span className="text-lg">{formatYen(doc.totals.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* A4ページフッター */}
        <div className="flex items-center justify-between border-t border-[#F0E4D8] pt-2.5 text-[10px] font-semibold text-[#9E8B7E]">
          <span>
            {MOCK_COMPANY.companyName}（インボイス登録番号：{MOCK_COMPANY.invoiceRegNumber}）
          </span>
          <span className="tabular-nums">
            {pageNumber && totalPages
              ? `Page ${pageNumber} / ${totalPages}`
              : "Page 1 / 1"}
          </span>
        </div>
      </div>
    </article>
  );
}

/**
 * 税理士提出用：月次請求書一覧サマリー（A4 1ページ目の表紙シート・210mm × 297mm 厳密準拠）
 */
export function MonthlyAccountantSummarySheet({
  summary,
}: {
  summary: MonthlyInvoiceSummary;
}) {
  const totalPages = summary.count + 1;

  return (
    <article className="a4-page">
      <div>
        <div className="flex items-start justify-between border-b-[3px] border-[#FF7A2F] pb-4">
          <div>
            <p className="text-xs font-extrabold text-[#E85D0E]">
              税理士提出用 月次資料
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#2D221C]">
              {summary.label} 請求書一覧・消費税集計表
            </h2>
          </div>
          <div className="text-right text-[11px] text-[#5E4E44]">
            <SolLogo variant="document" />
            <p className="mt-1 font-extrabold text-[#E85D0E]">
              登録番号：{MOCK_COMPANY.invoiceRegNumber}
            </p>
          </div>
        </div>

        {/* 月次サマリーカード */}
        <div className="mt-6 grid grid-cols-3 gap-3 tabular-nums">
          <div className="rounded-xl border border-[#EFE2D5] bg-[#FFFBF6] p-3.5">
            <p className="text-[10px] font-bold text-[#7C6A5E]">
              発行請求書件数 / 請求総額（税込）
            </p>
            <p className="mt-1 text-base font-extrabold text-[#2D221C]">
              {summary.count}件 ／ {formatYen(summary.totalAmount)}
            </p>
          </div>
          <div className="rounded-xl border border-[#EFE2D5] bg-[#FFFBF6] p-3.5">
            <p className="text-[10px] font-bold text-[#7C6A5E]">
              税抜売上合計 / 消費税合計
            </p>
            <p className="mt-1 text-base font-extrabold text-[#2D221C]">
              {formatYen(summary.totalSubtotal)} ／ 税 {formatYen(summary.totalTax)}
            </p>
          </div>
          <div className="rounded-xl border border-[#EFE2D5] bg-[#FFFBF6] p-3.5">
            <p className="text-[10px] font-bold text-[#7C6A5E]">
              入金済額 / 未入金残額
            </p>
            <p className="mt-1 text-base font-extrabold text-[#059669]">
              {formatYen(summary.paidAmount)}
              <span className="block text-[11px] text-[#D97706]">
                未入金残：{formatYen(summary.unpaidAmount)}
              </span>
            </p>
          </div>
        </div>

        {/* インボイス税率別集計 */}
        <div className="mt-5 rounded-xl border border-[#EFE2D5] p-4 text-xs tabular-nums">
          <p className="mb-2 font-extrabold text-[#2D221C]">
            インボイス制度 税率別集計（{summary.label}発行分）
          </p>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-[11px] text-[#8A7568]">10%対象（標準税率）</p>
              <p className="mt-0.5 font-bold">
                税抜 {formatYen(summary.subtotal10)}
              </p>
              <p className="text-[11px] font-bold text-[#E85D0E]">
                消費税 {formatYen(summary.tax10)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#8A7568]">8%対象（軽減税率）</p>
              <p className="mt-0.5 font-bold">
                税抜 {formatYen(summary.subtotal8)}
              </p>
              <p className="text-[11px] font-bold text-[#E85D0E]">
                消費税 {formatYen(summary.tax8)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#8A7568]">非課税対象</p>
              <p className="mt-0.5 font-bold">
                {formatYen(summary.subtotalExempt)}
              </p>
            </div>
          </div>
        </div>

        {/* 対象月の請求書一覧 */}
        <div className="mt-6">
          <table className="w-full border-collapse text-left text-[11px] tabular-nums">
            <thead>
              <tr className="border-y border-[#F3D2B3] bg-[#FFF2E4] text-[#5E4E44]">
                <th className="px-2.5 py-2 font-extrabold">発行日</th>
                <th className="px-2.5 py-2 font-extrabold">請求書番号</th>
                <th className="px-2.5 py-2 font-extrabold">取引先名</th>
                <th className="px-2.5 py-2 text-right font-extrabold">税抜額</th>
                <th className="px-2.5 py-2 text-right font-extrabold">消費税</th>
                <th className="px-2.5 py-2 text-right font-extrabold">請求総額</th>
                <th className="px-2.5 py-2 text-center font-extrabold">状況</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE3D8] border-b border-[#E5D5C5]">
              {summary.invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-2.5 py-2.5">{formatDateJp(inv.issueDate)}</td>
                  <td className="px-2.5 py-2.5 font-bold">{inv.docNumber}</td>
                  <td className="px-2.5 py-2.5 font-bold">{inv.clientName}</td>
                  <td className="px-2.5 py-2.5 text-right">
                    {formatYen(inv.totals.totalSubtotal)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right">
                    {formatYen(inv.totals.totalTax)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-extrabold">
                    {formatYen(inv.totals.totalAmount)}
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-bold">
                    {inv.unpaidAmount === 0
                      ? "入金済"
                      : inv.paidAmount > 0
                        ? "一部入金"
                        : "未入金"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 表紙フッター */}
      <div className="space-y-2">
        <p className="text-[11px] text-[#7C6A5E]">
          ※ 2ページ目以降に、上記 {summary.count} 件の請求書原本（A4サイズ・各1ページ）を添付しています。
        </p>
        <div className="flex items-center justify-between border-t border-[#F0E4D8] pt-2.5 text-[10px] font-semibold text-[#9E8B7E]">
          <span>
            {MOCK_COMPANY.companyName}（インボイス登録番号：{MOCK_COMPANY.invoiceRegNumber}）
          </span>
          <span className="tabular-nums">Page 1 / {totalPages}</span>
        </div>
      </div>
    </article>
  );
}
