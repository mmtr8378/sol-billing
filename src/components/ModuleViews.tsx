"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  Copy,
  CopyPlus,
  Crown,
  Database,
  Download,
  Edit3,
  EyeOff,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Landmark,
  Layers,
  Percent,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  X,
} from "lucide-react";
import { calculateGrossMarginRate } from "@/lib/billing-math";
import {
  buildAccountantInvoiceCsv,
  buildAccountantJournalCsv,
  buildBackupJson,
  groupInvoicesByMonth,
  triggerFileDownload,
  type MonthlyInvoiceSummary,
} from "@/lib/export-utils";
import {
  daysOverdue,
  formatDateJp,
  formatSignedYen,
  formatYen,
  INITIAL_ITEM_MASTERS,
  MOCK_COMPANY,
  type BankCsvCandidate,
  type BillingDocument,
  type Client,
  type DocType,
} from "@/lib/mock-data";
import {
  A4DocumentSheet,
  A4PaperViewport,
  MonthlyAccountantSummarySheet,
} from "./A4DocumentSheet";
import { SolDigitalSeal } from "./SolLogo";

function getMarginBadgeClass(rate: number) {
  if (rate >= 30) return "bg-[#E6FAF2] text-[#059669]";
  if (rate >= 20) return "bg-[#FFF5CC] text-[#B45309]";
  return "bg-[#FEE2E2] text-[#DC2626]";
}

/* =========================================================
   1. 書類管理ビュー（0から作成・見積パターン比較・粗利表示・A4プレビュー）
   ========================================================= */
interface DocumentsViewProps {
  documents: BillingDocument[];
  onSelectDocument: (doc: BillingDocument) => void;
  onPrintSingleDocument: (doc: BillingDocument) => void;
  onPrintMonthlyBundle: (summary: MonthlyInvoiceSummary) => void;
  onCreateNew: (docType?: DocType) => void;
  onEditDocument: (doc: BillingDocument) => void;
  onDuplicateAsPattern: (estimate: BillingDocument) => void;
  onConvertEstimateToInvoice: (estimate: BillingDocument) => void;
  onIssueReceipt: (invoice: BillingDocument) => void;
  onNotify: (msg: string) => void;
}

export function DocumentsView({
  documents,
  onSelectDocument,
  onPrintSingleDocument,
  onPrintMonthlyBundle,
  onCreateNew,
  onEditDocument,
  onDuplicateAsPattern,
  onConvertEstimateToInvoice,
  onIssueReceipt,
  onNotify,
}: DocumentsViewProps) {
  const [filterTab, setFilterTab] = useState<
    "ALL" | DocType | "COMPARE" | "ACCOUNTANT"
  >("ALL");
  const [query, setQuery] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [previewMonthlyBundle, setPreviewMonthlyBundle] =
    useState<MonthlyInvoiceSummary | null>(null);

  // 月別の請求書集計（税理士提出用）
  const monthlySummaries = useMemo(
    () => groupInvoicesByMonth(documents),
    [documents]
  );
  const activeMonthSummary =
    monthlySummaries.find((m) => m.month === selectedMonth) ??
    monthlySummaries[0] ??
    null;

  // 見積パターン比較グループを自動集計
  const estimateGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        groupId: string;
        projectName: string;
        clientName: string;
        patterns: BillingDocument[];
      }
    >();

    for (const doc of documents) {
      if (doc.docType !== "ESTIMATE") continue;
      const gId = doc.estimateGroupId ?? doc.id;
      const existing = map.get(gId);
      if (existing) {
        existing.patterns.push(doc);
      } else {
        map.set(gId, {
          groupId: gId,
          projectName: doc.projectName ?? doc.title,
          clientName: doc.clientName,
          patterns: [doc],
        });
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => b.patterns.length - a.patterns.length
    );
  }, [documents]);

  const activeGroup =
    estimateGroups.find((g) => g.groupId === selectedGroupId) ??
    estimateGroups[0] ??
    null;

  const filtered = documents.filter((doc) => {
    if (
      filterTab !== "ALL" &&
      filterTab !== "COMPARE" &&
      filterTab !== "ACCOUNTANT" &&
      doc.docType !== filterTab
    ) {
      return false;
    }
    if (
      query.trim() &&
      !`${doc.docNumber} ${doc.clientName} ${doc.title} ${doc.patternLabel ?? ""}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const statusMeta = (doc: BillingDocument) => {
    if (doc.docType === "ESTIMATE") {
      if (doc.isAdopted) {
        return { label: "採用・請求済", cls: "bg-[#E6FAF2] text-[#059669]" };
      }
      return { label: "見積発行済", cls: "bg-[#FFF5CC] text-[#B45309]" };
    }
    if (doc.docType === "RECEIPT" || doc.status === "PAID") {
      return { label: "入金済", cls: "bg-[#E6FAF2] text-[#059669]" };
    }
    if (doc.unpaidAmount > 0 && daysOverdue(doc.dueDate) > 0) {
      return { label: "期限超過", cls: "bg-[#FEE2E2] text-[#DC2626]" };
    }
    if (doc.paidAmount > 0 && doc.unpaidAmount > 0) {
      return { label: "一部入金", cls: "bg-[#FEF3C7] text-[#B45309]" };
    }
    return { label: "未入金", cls: "bg-[#FFF0E2] text-[#E85D0E]" };
  };

  // 比較グループ内の最大粗利額・最大粗利率
  const bestProfit = activeGroup
    ? Math.max(...activeGroup.patterns.map((p) => p.totals.grossProfit))
    : 0;
  const bestMarginRate = activeGroup
    ? Math.max(...activeGroup.patterns.map((p) => p.totals.grossMarginRate))
    : 0;
  const basePatternTotal = activeGroup?.patterns[0]?.totals.totalAmount ?? 0;

  // 比較グループ内の全明細品目名リスト（横並び比較表用）
  const allItemNames = useMemo(() => {
    if (!activeGroup) return [];
    const names: string[] = [];
    for (const p of activeGroup.patterns) {
      for (const item of p.items) {
        if (!names.includes(item.name)) names.push(item.name);
      }
    }
    return names;
  }, [activeGroup]);

  return (
    <div className="space-y-5">
      {/* ヘッダー＋0から新規作成ボタン */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2D221C]">
            書類作成・見積比較
          </h1>
          <p className="text-xs font-medium text-[#8A7568]">
            0からの見積書・請求書作成、複数パターンの横並び比較＆粗利率チェック、A4インボイスPDF出力
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFilterTab("ACCOUNTANT")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#2D221C] px-4 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#43332B]"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#FFD23F]" />
            税理士提出（月次出力）
          </button>
          <button
            type="button"
            onClick={() => setFilterTab("COMPARE")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FFF5CC] px-4 py-2.5 text-xs font-extrabold text-[#B45309] shadow-2xs transition hover:bg-[#FFE999]"
          >
            <Layers className="h-4 w-4" />
            見積パターン比較（粗利）
          </button>
          <button
            type="button"
            onClick={() => onCreateNew("ESTIMATE")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#FF7A2F] to-[#FF9B38] px-4 py-2.5 text-xs font-extrabold text-white shadow-[0_8px_18px_-6px_rgba(255,122,47,0.55)] transition hover:-translate-y-0.5"
          >
            <FilePlus2 className="h-4 w-4" />
            0から新規作成
          </button>
        </div>
      </div>

      {/* タブ＆検索 */}
      <div className="sol-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "ALL", label: "すべて" },
              { id: "ESTIMATE", label: "見積書" },
              { id: "COMPARE", label: "パターン比較・粗利" },
              { id: "INVOICE", label: "請求書" },
              { id: "RECEIPT", label: "領収書" },
              { id: "ACCOUNTANT", label: "税理士提出（月別）" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold transition ${
                filterTab === tab.id
                  ? "bg-[#FF7A2F] text-white shadow-sm"
                  : "bg-[#FFF7EE] text-[#7C6A5E] hover:bg-[#FFEAD4]"
              }`}
            >
              {tab.id === "COMPARE" && <Layers className="h-3.5 w-3.5" />}
              {tab.id === "ACCOUNTANT" && <FileSpreadsheet className="h-3.5 w-3.5" />}
              {tab.label}
              {tab.id === "COMPARE" && estimateGroups.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    filterTab === "COMPARE"
                      ? "bg-white/25 text-white"
                      : "bg-[#FFE6CC] text-[#E85D0E]"
                  }`}
                >
                  {estimateGroups.length}案件
                </span>
              )}
              {tab.id === "ACCOUNTANT" && monthlySummaries.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    filterTab === "ACCOUNTANT"
                      ? "bg-white/25 text-white"
                      : "bg-[#FFE6CC] text-[#E85D0E]"
                  }`}
                >
                  {monthlySummaries.length}ヶ月
                </span>
              )}
            </button>
          ))}
        </div>

        {filterTab !== "COMPARE" && filterTab !== "ACCOUNTANT" && (
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E8B7E]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="書類番号・取引先・件名で検索..."
              className="w-full rounded-2xl border border-[#F3DFCC] bg-[#FFFBF6] py-2 pl-10 pr-4 text-sm text-[#2D221C] outline-none focus:border-[#FF7A2F] focus:bg-white"
            />
          </div>
        )}
      </div>

      {/* =================================================
          税理士提出（月別請求書まとめ渡し・一括A4 PDF・CSV出力）
         ================================================= */}
      {filterTab === "ACCOUNTANT" ? (
        <div className="space-y-5">
          {!activeMonthSummary ? (
            <div className="sol-card rounded-3xl p-10 text-center">
              <p className="text-base font-extrabold text-[#2D221C]">
                発行済みの請求書がまだありません
              </p>
            </div>
          ) : (
            <>
              {/* 対象月選択＆一括出力アクション */}
              <div className="sol-card rounded-3xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0E2] px-3 py-0.5 text-[11px] font-extrabold text-[#E85D0E]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      インボイス税率別集計・原価/粗利除外済
                    </span>
                    <h2 className="text-xl font-extrabold text-[#2D221C]">
                      税理士提出用 月次請求書パッケージ
                    </h2>
                    <p className="text-xs text-[#8A7568]">
                      月ごとの請求書を一括A4 PDF（表紙一覧＋請求書原本を各1ページ）またはCSVでそのまま税理士さんへ共有できます
                    </p>
                  </div>

                  {/* 対象月ピル切替 */}
                  <div className="flex flex-wrap gap-2">
                    {monthlySummaries.map((m) => (
                      <button
                        key={m.month}
                        type="button"
                        onClick={() => setSelectedMonth(m.month)}
                        className={`cursor-pointer rounded-2xl px-4 py-2 text-xs font-extrabold transition ${
                          activeMonthSummary.month === m.month
                            ? "bg-[#2D221C] text-white shadow-sm"
                            : "bg-[#FFF7EE] text-[#7C6A5E] hover:bg-[#FFE6CC]"
                        }`}
                      >
                        {m.label}（{m.count}件）
                      </button>
                    ))}
                  </div>
                </div>

                {/* 対象月の税率別サマリー */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 tabular-nums">
                  <div className="rounded-2xl bg-[#FFFBF5] p-4 border border-orange-100">
                    <p className="text-[11px] font-bold text-[#8A7568]">
                      {activeMonthSummary.label} 請求総額（税込）
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-[#2D221C]">
                      {formatYen(activeMonthSummary.totalAmount)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8A7568]">
                      対象請求書 {activeMonthSummary.count}件
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#FFFBF5] p-4 border border-orange-100">
                    <p className="text-[11px] font-bold text-[#8A7568]">
                      10%対象（税抜 / 消費税）
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-[#2D221C]">
                      {formatYen(activeMonthSummary.subtotal10)}
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-[#E85D0E]">
                      消費税 {formatYen(activeMonthSummary.tax10)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#FFFBF5] p-4 border border-orange-100">
                    <p className="text-[11px] font-bold text-[#8A7568]">
                      8%軽減・非課税対象
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-[#2D221C]">
                      {formatYen(
                        activeMonthSummary.subtotal8 +
                          activeMonthSummary.subtotalExempt
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8A7568]">
                      8%税 {formatYen(activeMonthSummary.tax8)} ／ 非課税{" "}
                      {formatYen(activeMonthSummary.subtotalExempt)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F0FDF7] p-4 border border-[#BBF7D0]">
                    <p className="text-[11px] font-bold text-[#059669]">
                      入金済 / 未入金残額
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-[#059669]">
                      {formatYen(activeMonthSummary.paidAmount)}
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-[#D97706]">
                      未入金残 {formatYen(activeMonthSummary.unpaidAmount)}
                    </p>
                  </div>
                </div>

                {/* 税理士渡し用ワンクリック出力ボタン群 */}
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onPrintMonthlyBundle(activeMonthSummary)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF7A2F] to-[#FF9B38] px-5 py-3 text-xs font-extrabold text-white shadow-[0_8px_18px_-6px_rgba(255,122,47,0.55)] transition hover:-translate-y-0.5"
                  >
                    <Printer className="h-4 w-4" />
                    {activeMonthSummary.label}の請求書をまとめてA4 PDF保存 / 印刷（表紙＋{activeMonthSummary.count}枚）
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewMonthlyBundle(activeMonthSummary)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#FFF4E8] px-4 py-3 text-xs font-extrabold text-[#E85D0E] hover:bg-[#FFE3C7]"
                  >
                    <FileText className="h-4 w-4" />
                    一括A4プレビューを確認
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const csv = buildAccountantInvoiceCsv(
                        activeMonthSummary,
                        MOCK_COMPANY
                      );
                      triggerFileDownload(
                        csv,
                        `SolHome_${activeMonthSummary.month}_月次請求一覧_税理士提出用.csv`,
                        "text/csv;charset=utf-8;"
                      );
                      onNotify(
                        `${activeMonthSummary.label}の税理士提出用・請求一覧CSVをダウンロードしました！`
                      );
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#2D221C] px-4 py-3 text-xs font-extrabold text-white hover:bg-[#43332B]"
                  >
                    <Download className="h-4 w-4 text-[#FFD23F]" />
                    月次請求一覧CSV（Excel対応）
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const csv = buildAccountantJournalCsv(activeMonthSummary);
                      triggerFileDownload(
                        csv,
                        `SolHome_${activeMonthSummary.month}_売上仕訳_会計ソフト用.csv`,
                        "text/csv;charset=utf-8;"
                      );
                      onNotify(
                        `${activeMonthSummary.label}の会計ソフト仕訳CSV（弥生・freee・MF向け）をダウンロードしました！`
                      );
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#FFF5CC] px-4 py-3 text-xs font-extrabold text-[#B45309] hover:bg-[#FFE999]"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    会計ソフト仕訳CSV（弥生/freee/MF）
                  </button>
                </div>
              </div>

              {/* 対象月の請求書明細リスト */}
              <div className="sol-card rounded-3xl p-6">
                <h3 className="mb-4 text-sm font-extrabold text-[#2D221C]">
                  {activeMonthSummary.label} 提出対象の請求書一覧（{activeMonthSummary.count}件）
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-orange-100 text-[#8A7568]">
                        <th className="py-2 pr-3 font-extrabold">発行日</th>
                        <th className="py-2 pr-3 font-extrabold">請求書番号</th>
                        <th className="py-2 pr-3 font-extrabold">取引先名</th>
                        <th className="py-2 pr-3 font-extrabold">件名</th>
                        <th className="py-2 pr-3 text-right font-extrabold">税抜</th>
                        <th className="py-2 pr-3 text-right font-extrabold">消費税</th>
                        <th className="py-2 pr-3 text-right font-extrabold">税込合計</th>
                        <th className="py-2 text-right font-extrabold">個別PDF</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-orange-50">
                      {activeMonthSummary.invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="py-2.5 pr-3">{formatDateJp(inv.issueDate)}</td>
                          <td className="py-2.5 pr-3 font-extrabold text-[#FF7A2F]">
                            {inv.docNumber}
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-[#2D221C]">
                            {inv.clientName}
                          </td>
                          <td className="py-2.5 pr-3 text-[#7C6A5E]">{inv.title}</td>
                          <td className="py-2.5 pr-3 text-right">
                            {formatYen(inv.totals.totalSubtotal)}
                          </td>
                          <td className="py-2.5 pr-3 text-right">
                            {formatYen(inv.totals.totalTax)}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-extrabold text-[#2D221C]">
                            {formatYen(inv.totals.totalAmount)}
                          </td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => onPrintSingleDocument(inv)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#FFF4E8] px-2.5 py-1.5 text-[11px] font-extrabold text-[#E85D0E] hover:bg-[#FFE3C7]"
                            >
                              <Printer className="h-3 w-3" />
                              A4 PDF
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* 月次一括A4プレビューモーダル */}
          {previewMonthlyBundle && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D221C]/60 p-3 backdrop-blur-xs sm:p-5">
              <div className="flex h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-[#ECE5DD] shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 bg-white px-5 py-3.5">
                  <div>
                    <p className="font-extrabold text-[#2D221C]">
                      {previewMonthlyBundle.label} 税理士提出用 A4一括プレビュー（全{" "}
                      {previewMonthlyBundle.count + 1} ページ）
                    </p>
                    <p className="text-[11px] text-[#8A7568]">
                      印刷時は「送信先：PDFに保存」「用紙サイズ：A4」「余白：なし（デフォルト可）」で1枚ずつ綺麗に出力されます
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPrintMonthlyBundle(previewMonthlyBundle)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FF7A2F] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#EB6117]"
                    >
                      <Printer className="h-4 w-4" />
                      まとめてA4 PDF保存 / 印刷
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMonthlyBundle(null)}
                      className="cursor-pointer rounded-xl p-2 text-[#7C6A5E] hover:bg-orange-100"
                      aria-label="閉じる"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <A4PaperViewport pageCount={previewMonthlyBundle.count + 1}>
                  <MonthlyAccountantSummarySheet summary={previewMonthlyBundle} />
                  {previewMonthlyBundle.invoices.map((inv, idx) => (
                    <A4DocumentSheet
                      key={inv.id}
                      document={inv}
                      pageNumber={idx + 2}
                      totalPages={previewMonthlyBundle.count + 1}
                    />
                  ))}
                </A4PaperViewport>
              </div>
            </div>
          )}
        </div>
      ) : filterTab === "COMPARE" ? (
        <div className="space-y-5">
          {!activeGroup ? (
            <div className="sol-card rounded-3xl p-10 text-center">
              <p className="text-base font-extrabold text-[#2D221C]">
                比較できる見積書がまだありません
              </p>
              <button
                type="button"
                onClick={() => onCreateNew("ESTIMATE")}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FF7A2F] px-5 py-2.5 text-xs font-extrabold text-white"
              >
                <FilePlus2 className="h-4 w-4" />
                最初の見積書を作成する
              </button>
            </div>
          ) : (
            <>
              {/* 案件選択バー */}
              <div className="sol-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#FFF0E2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#E85D0E]">
                      比較中の案件
                    </span>
                    <span className="text-xs font-bold text-[#8A7568]">
                      {activeGroup.clientName}
                    </span>
                  </div>
                  {estimateGroups.length > 1 ? (
                    <select
                      value={activeGroup.groupId}
                      onChange={(e) => setSelectedGroupId(e.target.value)}
                      className="rounded-xl border border-[#F0D9C4] bg-[#FFFBF6] px-3 py-1.5 text-base font-extrabold text-[#2D221C] outline-none focus:border-[#FF7A2F]"
                    >
                      {estimateGroups.map((g) => (
                        <option key={g.groupId} value={g.groupId}>
                          {g.projectName}（{g.patterns.length}パターン）
                        </option>
                      ))}
                    </select>
                  ) : (
                    <h2 className="text-lg font-extrabold text-[#2D221C]">
                      {activeGroup.projectName}（{activeGroup.patterns.length}パターン比較中）
                    </h2>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBF3] px-3 py-1 text-[11px] font-bold text-[#8A7568] ring-1 ring-orange-100">
                    <EyeOff className="h-3.5 w-3.5 text-[#FF7A2F]" />
                    原価・粗利は社内比較専用（PDF非表示）
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onDuplicateAsPattern(
                        activeGroup.patterns[activeGroup.patterns.length - 1]
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FF7A2F] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#EB6117]"
                  >
                    <CopyPlus className="h-4 w-4" />
                    この案件に別パターンを追加
                  </button>
                </div>
              </div>

              {/* パターン横並び比較カード */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {activeGroup.patterns.map((pattern, index) => {
                  const isBestProfit =
                    activeGroup.patterns.length > 1 &&
                    pattern.totals.grossProfit === bestProfit &&
                    bestProfit > 0;
                  const isBestMargin =
                    activeGroup.patterns.length > 1 &&
                    pattern.totals.grossMarginRate === bestMarginRate &&
                    bestMarginRate > 0;
                  const diffFromFirst =
                    pattern.totals.totalAmount - basePatternTotal;

                  return (
                    <div
                      key={pattern.id}
                      className={`flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-sm transition ${
                        pattern.isAdopted
                          ? "border-[#10B981] ring-2 ring-[#10B981]/20"
                          : isBestMargin
                            ? "border-[#FF9B38] shadow-[0_12px_28px_-12px_rgba(255,122,47,0.28)]"
                            : "border-orange-100"
                      }`}
                    >
                      <div>
                        {/* パターンバッジ群 */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-xl bg-[#2D221C] px-2.5 py-1 text-xs font-extrabold text-white">
                            {pattern.patternLabel ?? `パターン ${index + 1}`}
                          </span>
                          {pattern.isAdopted && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FAF2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#059669]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              採用済
                            </span>
                          )}
                          {isBestMargin && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF5CC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                              <Sparkles className="h-3 w-3" />
                              粗利率 No.1
                            </span>
                          )}
                          {isBestProfit && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0E2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#E85D0E]">
                              <Crown className="h-3 w-3" />
                              粗利額 No.1
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-xs font-bold text-[#8A7568]">
                          {pattern.docNumber} ・ 明細 {pattern.items.length}項目
                        </p>

                        {/* 見積総額（税込） */}
                        <div className="mt-3 rounded-2xl bg-[#FFFBF5] p-4">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#8A7568]">
                              お客様提示総額（税込）
                            </span>
                            {index > 0 && (
                              <span className="text-[11px] font-extrabold text-[#FF7A2F] tabular-nums">
                                1案目比 {formatSignedYen(diffFromFirst)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-2xl font-extrabold text-[#2D221C] tabular-nums">
                            {formatYen(pattern.totals.totalAmount)}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-[#8A7568] tabular-nums">
                            税抜 {formatYen(pattern.totals.totalSubtotal)} ＋ 税{" "}
                            {formatYen(pattern.totals.totalTax)}
                          </p>
                        </div>

                        {/* 粗利・粗利率パネル */}
                        <div className="mt-3 rounded-2xl border border-orange-100 bg-white p-4">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1 text-xs font-extrabold text-[#7C6A5E]">
                              <Percent className="h-3.5 w-3.5 text-[#FF7A2F]" />
                              粗利率・粗利額
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-sm font-extrabold tabular-nums ${getMarginBadgeClass(
                                pattern.totals.grossMarginRate
                              )}`}
                            >
                              {pattern.totals.grossMarginRate.toFixed(1)}%
                            </span>
                          </div>

                          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#FFF2E5]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#FFD23F] to-[#FF7A2F] transition-all"
                              style={{
                                width: `${Math.max(
                                  4,
                                  Math.min(100, pattern.totals.grossMarginRate)
                                )}%`,
                              }}
                            />
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-2 text-xs tabular-nums">
                            <div className="rounded-xl bg-[#FFFBF6] p-2">
                              <p className="text-[10px] font-bold text-[#8A7568]">
                                仕入原価合計
                              </p>
                              <p className="font-extrabold text-[#5E4E44]">
                                {formatYen(pattern.totals.totalCost)}
                              </p>
                            </div>
                            <div className="rounded-xl bg-[#F0FDF7] p-2">
                              <p className="text-[10px] font-bold text-[#059669]">
                                粗利額（税抜）
                              </p>
                              <p className="font-extrabold text-[#059669]">
                                {formatYen(pattern.totals.grossProfit)}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* 含まれる主な明細 */}
                        <ul className="mt-3 space-y-1 text-xs text-[#5E4E44]">
                          {pattern.items.map((it) => (
                            <li
                              key={it.id}
                              className="flex items-center justify-between gap-2 border-b border-dashed border-orange-100/80 py-1"
                            >
                              <span className="truncate font-medium">
                                {it.name}
                              </span>
                              <span className="shrink-0 font-bold text-[#8A7568] tabular-nums">
                                {it.quantity}
                                {it.unit}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* パターンごとの操作ボタン */}
                      <div className="mt-4 grid grid-cols-2 gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => onEditDocument(pattern)}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-2xl bg-[#FFF7EE] px-3 py-2 text-xs font-extrabold text-[#7C6A5E] hover:bg-[#FFE8D1]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          編集
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateAsPattern(pattern)}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-2xl bg-[#FFF7EE] px-3 py-2 text-xs font-extrabold text-[#E85D0E] hover:bg-[#FFE3C7]"
                        >
                          <CopyPlus className="h-3.5 w-3.5" />
                          複製して新案
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectDocument(pattern)}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-2xl bg-[#FFF4E8] px-3 py-2 text-xs font-extrabold text-[#E85D0E] hover:bg-[#FFE3C7]"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          A4見積書
                        </button>
                        <button
                          type="button"
                          onClick={() => onConvertEstimateToInvoice(pattern)}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-2xl bg-[#FF7A2F] px-3 py-2 text-xs font-extrabold text-white shadow-2xs hover:bg-[#EB6117]"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          採用→請求書
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 横並び明細比較テーブル */}
              <div className="sol-card rounded-3xl p-6">
                <h3 className="mb-4 text-sm font-extrabold text-[#2D221C]">
                  パターン別 明細・粗利 詳細比較表
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b-2 border-orange-100 text-[#7C6A5E]">
                        <th className="py-2.5 pr-4 font-extrabold">比較項目</th>
                        {activeGroup.patterns.map((p, idx) => (
                          <th
                            key={p.id}
                            className="px-3 py-2.5 text-right font-extrabold text-[#2D221C]"
                          >
                            {p.patternLabel ?? `パターン ${idx + 1}`}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-orange-50 tabular-nums">
                      {allItemNames.map((name) => (
                        <tr key={name}>
                          <td className="py-2.5 pr-4 font-bold text-[#5E4E44]">
                            {name}
                          </td>
                          {activeGroup.patterns.map((p) => {
                            const foundIdx = p.items.findIndex(
                              (it) => it.name === name
                            );
                            if (foundIdx === -1) {
                              return (
                                <td
                                  key={p.id}
                                  className="px-3 py-2.5 text-right text-[#C7B8AC]"
                                >
                                  —
                                </td>
                              );
                            }
                            const lineRev = p.totals.lineAmounts[foundIdx] ?? 0;
                            return (
                              <td
                                key={p.id}
                                className="px-3 py-2.5 text-right font-bold text-[#2D221C]"
                              >
                                {formatYen(lineRev)}
                                <span className="ml-1 text-[10px] text-[#8A7568]">
                                  ({p.items[foundIdx].quantity}
                                  {p.items[foundIdx].unit})
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}

                      <tr className="bg-[#FFFBF5] font-extrabold">
                        <td className="py-3 pr-4 text-[#2D221C]">見積総額（税込）</td>
                        {activeGroup.patterns.map((p) => (
                          <td key={p.id} className="px-3 py-3 text-right text-[#2D221C]">
                            {formatYen(p.totals.totalAmount)}
                          </td>
                        ))}
                      </tr>
                      <tr className="bg-[#FFFDF5] font-bold">
                        <td className="py-2.5 pr-4 text-[#8A7568]">仕入原価合計（税抜）</td>
                        {activeGroup.patterns.map((p) => (
                          <td key={p.id} className="px-3 py-2.5 text-right text-[#7C6A5E]">
                            {formatYen(p.totals.totalCost)}
                          </td>
                        ))}
                      </tr>
                      <tr className="bg-[#F0FDF7] font-extrabold">
                        <td className="py-3 pr-4 text-[#059669]">粗利額 / 粗利率</td>
                        {activeGroup.patterns.map((p) => (
                          <td key={p.id} className="px-3 py-3 text-right text-[#059669]">
                            {formatYen(p.totals.grossProfit)}（
                            {p.totals.grossMarginRate.toFixed(1)}%）
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        /* =================================================
           書類カード一覧（すべて / 見積書 / 請求書 / 領収書）
           ================================================= */
        <div className="space-y-3">
          {filtered.map((doc) => {
            const st = statusMeta(doc);
            const typeLabel =
              doc.docType === "ESTIMATE"
                ? "見積書"
                : doc.docType === "INVOICE"
                  ? "請求書"
                  : "領収書";

            return (
              <div
                key={doc.id}
                className="sol-card flex flex-col justify-between gap-4 rounded-3xl p-5 transition hover:border-[#FFB980] md:flex-row md:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-xl bg-[#2D221C] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      {typeLabel}
                    </span>
                    <span className="text-xs font-extrabold text-[#FF7A2F]">
                      {doc.docNumber}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${st.cls}`}
                    >
                      {st.label}
                    </span>
                    {doc.patternLabel && (
                      <span className="rounded-full bg-[#FFF7EE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B85418]">
                        {doc.patternLabel}
                      </span>
                    )}
                    {doc.totals.totalCost > 0 && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${getMarginBadgeClass(
                          doc.totals.grossMarginRate
                        )}`}
                      >
                        粗利 {formatYen(doc.totals.grossProfit)} (
                        {doc.totals.grossMarginRate.toFixed(1)}%)
                      </span>
                    )}
                  </div>
                  <p className="text-base font-extrabold text-[#2D221C]">
                    {doc.clientName}
                  </p>
                  <p className="truncate text-xs font-medium text-[#7C6A5E]">
                    {doc.title} ／ 発行日 {formatDateJp(doc.issueDate)} ・ 期限{" "}
                    {formatDateJp(doc.dueDate)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 md:justify-end">
                  <div className="text-left md:text-right">
                    <p className="text-[11px] font-bold text-[#8A7568]">
                      合計金額（税込）
                    </p>
                    <p className="text-xl font-extrabold text-[#2D221C] tabular-nums">
                      {formatYen(doc.totals.totalAmount)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {doc.docType !== "RECEIPT" && (
                      <button
                        type="button"
                        onClick={() => onEditDocument(doc)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-2xl bg-[#FFF7EE] px-3 py-2 text-xs font-extrabold text-[#7C6A5E] transition hover:bg-[#FFE8D1]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        編集
                      </button>
                    )}

                    {doc.docType === "ESTIMATE" && (
                      <button
                        type="button"
                        onClick={() => onDuplicateAsPattern(doc)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-2xl bg-[#FFF5CC] px-3 py-2 text-xs font-extrabold text-[#B45309] transition hover:bg-[#FFE899]"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                        別パターン作成
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectDocument(doc)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FFF4E8] px-3.5 py-2 text-xs font-extrabold text-[#E85D0E] transition hover:bg-[#FFE3C7]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      A4プレビュー
                    </button>

                    {doc.docType === "ESTIMATE" && (
                      <button
                        type="button"
                        onClick={() => onConvertEstimateToInvoice(doc)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FF7A2F] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#EB6117]"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        請求書へ変換
                      </button>
                    )}

                    {doc.docType === "INVOICE" && doc.status === "PAID" && (
                      <button
                        type="button"
                        onClick={() => onIssueReceipt(doc)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#10B981] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#059669]"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        領収書を発行
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   A4 書類プレビューモーダル（見積書・請求書・領収書 A4 PDF印刷対応）
   ※ 原価・粗利はお客様提出用のため絶対に表示しない
   ========================================================= */
interface DocumentPreviewModalProps {
  document: BillingDocument | null;
  onClose: () => void;
  onPrintDocument: (doc: BillingDocument) => void;
}

export function DocumentPreviewModal({
  document: doc,
  onClose,
  onPrintDocument,
}: DocumentPreviewModalProps) {
  if (!doc) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#2D221C]/60 p-3 backdrop-blur-xs sm:p-5">
      <div className="flex h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-[#ECE5DD] shadow-2xl">
        {/* モーダル上部バー */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-[#FF7A2F]" />
            <div>
              <p className="font-extrabold text-[#2D221C]">
                {doc.docNumber} お客様用 A4サイズ プレビュー
              </p>
              <p className="text-[11px] font-medium text-[#8A7568]">
                画面表示・印刷ともに A4縦（210 × 297 mm）実寸比率で1ページに収まるよう最適化されています
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPrintDocument(doc)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#FF7A2F] to-[#FF9B38] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:brightness-105"
            >
              <Printer className="h-4 w-4" />
              A4 PDF保存 / 印刷
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl p-2 text-[#7C6A5E] hover:bg-orange-100"
              aria-label="閉じる"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* A4 帳票シート本体（210×297mm 自動フィット＆ズーム切替） */}
        <A4PaperViewport pageCount={1}>
          <A4DocumentSheet document={doc} pageNumber={1} totalPages={1} />
        </A4PaperViewport>
      </div>
    </div>
  );
}

/* =========================================================
   2. 顧客・取引先管理ビュー
   ========================================================= */
export function ClientsView({ clients }: { clients: Client[] }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#2D221C]">
          顧客・取引先管理
        </h1>
        <p className="text-xs font-medium text-[#8A7568]">
          法人・個人マスタ、複数振込名義の登録、請求・入金・未入金サマリー
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {clients.map((c) => (
          <div key={c.id} className="sol-card rounded-3xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    c.clientType === "CORPORATE"
                      ? "bg-[#FFF0E2] text-[#FF7A2F]"
                      : "bg-[#FFF5CC] text-[#D97706]"
                  }`}
                >
                  {c.clientType === "CORPORATE" ? (
                    <Building2 className="h-5 w-5" />
                  ) : (
                    <User className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <span className="text-[11px] font-extrabold text-[#8A7568]">
                    {c.clientType === "CORPORATE" ? "法人" : "個人"} ・{" "}
                    {c.closingDay} / {c.paymentTerms}
                  </span>
                  <h2 className="text-base font-extrabold text-[#2D221C]">
                    {c.name}
                  </h2>
                </div>
              </div>
              {c.unpaidBalance > 0 ? (
                <span className="rounded-full bg-[#FFF5CC] px-3 py-1 text-xs font-extrabold text-[#B45309] tabular-nums">
                  未入金 {formatYen(c.unpaidBalance)}
                </span>
              ) : (
                <span className="rounded-full bg-[#E6FAF2] px-3 py-1 text-xs font-extrabold text-[#059669]">
                  未入金なし
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#8A7568]">
                登録振込名義:
              </span>
              {c.payerAliases.map((alias) => (
                <span
                  key={alias}
                  className="rounded-xl bg-[#FFF7EE] px-2.5 py-0.5 text-[11px] font-bold text-[#B85418]"
                >
                  {alias}
                </span>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[#FFFBF6] p-3 text-center">
              <div>
                <p className="text-[10px] font-bold text-[#8A7568]">累計請求</p>
                <p className="text-xs font-extrabold text-[#2D221C] tabular-nums">
                  {formatYen(c.totalBilled)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#8A7568]">累計入金</p>
                <p className="text-xs font-extrabold text-[#059669] tabular-nums">
                  {formatYen(c.totalPaid)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#8A7568]">未入金残</p>
                <p className="text-xs font-extrabold text-[#E85D0E] tabular-nums">
                  {formatYen(c.unpaidBalance)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   3. 入金管理ビュー（銀行CSV取込・振込名義自動照合・手動確定）
   ========================================================= */
interface PaymentsViewProps {
  candidates: BankCsvCandidate[];
  onConfirmCandidate: (candidateId: string) => void;
}

export function PaymentsView({
  candidates,
  onConfirmCandidate,
}: PaymentsViewProps) {
  const pendingCount = candidates.filter((c) => c.status === "PENDING").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2D221C]">
            入金管理・銀行CSV照合
          </h1>
          <p className="text-xs font-medium text-[#8A7568]">
            銀行CSVの取り込み、振込名義からの照合候補自動抽出、手動確認による安全な入金確定（二重登録防止機能付き）
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6FAF2] px-3.5 py-1.5 text-xs font-extrabold text-[#059669]">
          <ShieldCheck className="h-4 w-4" />
          ハッシュ値による二重取込ガード有効
        </span>
      </div>

      {/* CSVドロップゾーン */}
      <div className="sol-card flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#FFBD80] bg-[#FFFBF5] p-7 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E2] text-[#FF7A2F]">
          <Upload className="h-6 w-6" />
        </div>
        <p className="mt-3 text-sm font-extrabold text-[#2D221C]">
          銀行明細CSVファイルをここにドラッグ＆ドロップ（Phase 4で実ファイル読込実装）
        </p>
        <p className="mt-1 text-xs text-[#8A7568]">
          Shift_JIS / UTF-8 自動判定・全銀協フォーマット対応・分割入金／複数請求書割当対応
        </p>
      </div>

      {/* 自動照合候補リスト */}
      <div className="sol-card rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#2D221C]">
            <Sparkles className="h-5 w-5 text-[#FF7A2F]" />
            振込名義による自動照合候補（未確定 {pendingCount}件）
          </h2>
          <span className="text-xs font-bold text-[#8A7568]">
            「入金を確定する」を押すとダッシュボードと未入金残額が即時更新されます
          </span>
        </div>

        <div className="space-y-3">
          {candidates.map((cand) => (
            <div
              key={cand.id}
              className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 md:flex-row md:items-center ${
                cand.status === "CONFIRMED"
                  ? "border-[#A7F3D0] bg-[#F0FDF7]"
                  : "border-[#FFE0BD] bg-[#FFFBF6]"
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#8A7568]">
                    {formatDateJp(cand.transactionDate)}
                  </span>
                  <span className="rounded-lg bg-[#2D221C] px-2 py-0.5 text-xs font-bold text-white">
                    {cand.payerNameRaw}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      cand.matchType === "EXACT"
                        ? "bg-[#E6FAF2] text-[#059669]"
                        : "bg-[#FFF5CC] text-[#B45309]"
                    }`}
                  >
                    {cand.matchType === "EXACT"
                      ? "名義＆金額 一致"
                      : "分割・残額消込候補"}
                  </span>
                </div>
                <p className="text-sm font-extrabold text-[#2D221C]">
                  照合先: {cand.matchedClientName} ／ {cand.suggestedInvoiceNumber}
                </p>
                <p className="text-[11px] text-[#8A7568]">
                  重複防止キー: <code>{cand.dedupHash}</code>
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 md:justify-end">
                <div className="text-right">
                  <p className="text-[11px] font-bold text-[#8A7568]">入金額</p>
                  <p className="text-lg font-extrabold text-[#059669] tabular-nums">
                    {formatYen(cand.amount)}
                  </p>
                </div>

                {cand.status === "CONFIRMED" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-2xl bg-[#10B981] px-4 py-2 text-xs font-extrabold text-white">
                    <CheckCircle2 className="h-4 w-4" />
                    確定済み
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onConfirmCandidate(cand.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FF7A2F] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#EB6117]"
                  >
                    <FileCheck2 className="h-4 w-4" />
                    入金を確定する
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   4. 未入金管理ビュー
   ========================================================= */
export function UnpaidView({
  documents,
  onSelectDocument,
}: {
  documents: BillingDocument[];
  onSelectDocument: (doc: BillingDocument) => void;
}) {
  const unpaidInvoices = documents
    .filter((d) => d.docType === "INVOICE" && d.unpaidAmount > 0)
    .sort((a, b) => daysOverdue(b.dueDate) - daysOverdue(a.dueDate));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#2D221C]">
          未入金・期限超過管理
        </h1>
        <p className="text-xs font-medium text-[#8A7568]">
          請求額と累計入金額の差額を厳密計算し、支払期限超過を自動で警告表示します
        </p>
      </div>

      {unpaidInvoices.length === 0 ? (
        <div className="sol-card rounded-3xl p-10 text-center">
          <p className="text-lg font-extrabold text-[#059669]">
            現在、未入金の請求書はありません ☀️
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {unpaidInvoices.map((inv) => {
            const lateDays = daysOverdue(inv.dueDate);
            const isOverdue = lateDays > 0;
            return (
              <div
                key={inv.id}
                className={`flex flex-col justify-between gap-4 rounded-3xl border p-5 md:flex-row md:items-center ${
                  isOverdue ? "border-[#FECACA] bg-[#FFF8F8]" : "sol-card"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {isOverdue ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EF4444] px-2.5 py-0.5 text-xs font-extrabold text-white">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        支払期限 {lateDays}日超過
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#FFF5CC] px-2.5 py-0.5 text-xs font-extrabold text-[#B45309]">
                        入金待ち（期限 {formatDateJp(inv.dueDate)}）
                      </span>
                    )}
                    <span className="text-xs font-bold text-[#8A7568]">
                      {inv.docNumber}
                    </span>
                  </div>
                  <p className="text-base font-extrabold text-[#2D221C]">
                    {inv.clientName}
                  </p>
                  <p className="text-xs text-[#7C6A5E]">{inv.title}</p>
                </div>

                <div className="flex flex-wrap items-center gap-5">
                  <div className="grid grid-cols-3 gap-4 text-right text-xs">
                    <div>
                      <p className="text-[#8A7568]">請求総額</p>
                      <p className="font-bold text-[#2D221C] tabular-nums">
                        {formatYen(inv.totals.totalAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#8A7568]">入金済</p>
                      <p className="font-bold text-[#059669] tabular-nums">
                        {formatYen(inv.paidAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-[#DC2626]">未入金残額</p>
                      <p className="text-base font-extrabold text-[#DC2626] tabular-nums">
                        {formatYen(inv.unpaidAmount)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDocument(inv)}
                    className="cursor-pointer rounded-2xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#E85D0E] shadow-xs ring-1 ring-orange-200 hover:bg-[#FFF5EC]"
                  >
                    請求書を確認
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   5. 設定ビュー（自社情報・口座・税設定・マスタ・バックアップ/CSV）
   ========================================================= */
export function SettingsView({
  documents,
  clients,
  onNotify,
}: {
  documents: BillingDocument[];
  clients: Client[];
  onNotify: (msg: string) => void;
}) {
  const latestMonth = useMemo(
    () => groupInvoicesByMonth(documents)[0] ?? null,
    [documents]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#2D221C]">システム設定</h1>
        <p className="text-xs font-medium text-[#8A7568]">
          自社情報・インボイス番号・振込先口座・消費税端数設定・商品/工事マスタ・データ出力
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 自社情報 & インボイス */}
        <div className="sol-card rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#2D221C]">
              <Building2 className="h-5 w-5 text-[#FF7A2F]" />
              自社情報・電子印影
            </h2>
            <SolDigitalSeal />
          </div>
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between border-b border-orange-50 pb-2">
              <dt className="font-bold text-[#8A7568]">会社名</dt>
              <dd className="font-extrabold text-[#2D221C]">
                {MOCK_COMPANY.companyName}
              </dd>
            </div>
            <div className="flex justify-between border-b border-orange-50 pb-2">
              <dt className="font-bold text-[#8A7568]">インボイス登録番号</dt>
              <dd className="font-extrabold text-[#FF7A2F]">
                {MOCK_COMPANY.invoiceRegNumber}
              </dd>
            </div>
            <div className="flex justify-between border-b border-orange-50 pb-2">
              <dt className="font-bold text-[#8A7568]">所在地</dt>
              <dd className="font-bold text-[#2D221C]">
                {MOCK_COMPANY.postalCode} {MOCK_COMPANY.address}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-bold text-[#8A7568]">消費税・端数処理</dt>
              <dd className="font-bold text-[#2D221C]">
                標準 {MOCK_COMPANY.defaultTaxRate}% ／ 税率ごとに切り捨て
              </dd>
            </div>
          </dl>
        </div>

        {/* 振込先口座 & 出力 */}
        <div className="space-y-5">
          <div className="sol-card rounded-3xl p-6">
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-[#2D221C]">
              <Landmark className="h-5 w-5 text-[#FF7A2F]" />
              振込先口座設定
            </h2>
            <div className="rounded-2xl bg-[#FFFBF5] p-4 text-xs font-bold text-[#2D221C]">
              <p>
                {MOCK_COMPANY.bankAccount.bankName}{" "}
                {MOCK_COMPANY.bankAccount.branchName}
              </p>
              <p className="mt-1 text-[#7C6A5E]">
                {MOCK_COMPANY.bankAccount.accountType}{" "}
                {MOCK_COMPANY.bankAccount.accountNumber} ／ 名義:{" "}
                {MOCK_COMPANY.bankAccount.accountHolder}
              </p>
            </div>
          </div>

          <div className="sol-card rounded-3xl p-6">
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-[#2D221C]">
              <Database className="h-5 w-5 text-[#FF7A2F]" />
              データバックアップ & 税理士向けCSV出力
            </h2>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const json = buildBackupJson({
                    company: MOCK_COMPANY,
                    clients,
                    documents,
                  });
                  triggerFileDownload(
                    json,
                    `SolHome_全データバックアップ_${new Date().toISOString().slice(0, 10)}.json`,
                    "application/json;charset=utf-8;"
                  );
                  onNotify("全データバックアップ（JSON）をダウンロードしました！");
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FFF4E8] px-4 py-2.5 text-xs font-extrabold text-[#E85D0E] hover:bg-[#FFE3C7]"
              >
                <Download className="h-4 w-4" />
                全データバックアップ (JSON)
              </button>
              <button
                type="button"
                disabled={!latestMonth}
                onClick={() => {
                  if (!latestMonth) return;
                  const csv = buildAccountantJournalCsv(latestMonth);
                  triggerFileDownload(
                    csv,
                    `SolHome_${latestMonth.month}_売上仕訳_会計ソフト用.csv`,
                    "text/csv;charset=utf-8;"
                  );
                  onNotify(
                    `${latestMonth.label}の税理士向け仕訳CSVをダウンロードしました！`
                  );
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#2D221C] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#43332B] disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4 text-[#FFD23F]" />
                税理士向け仕訳CSV出力
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 商品・工事項目マスタ（売価＋標準仕入原価＋標準粗利率） */}
      <div className="sol-card rounded-3xl p-6">
        <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-[#2D221C]">
          <Copy className="h-5 w-5 text-[#FF7A2F]" />
          商品・工事項目マスター（標準売価・仕入原価・粗利率）
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-orange-100 text-[#8A7568]">
                <th className="py-2 pr-3 font-extrabold">コード</th>
                <th className="py-2 pr-3 font-extrabold">項目名</th>
                <th className="py-2 pr-3 font-extrabold">カテゴリ</th>
                <th className="py-2 pr-3 text-right font-extrabold">標準売価</th>
                <th className="py-2 pr-3 text-right font-extrabold">標準原価</th>
                <th className="py-2 pr-3 text-right font-extrabold">標準粗利率</th>
                <th className="py-2 text-center font-extrabold">税率</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-50 tabular-nums">
              {INITIAL_ITEM_MASTERS.map((m) => {
                const margin = calculateGrossMarginRate(
                  m.unitPrice,
                  m.unitPrice - m.costUnitPrice
                );
                return (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-3 font-bold text-[#FF7A2F]">
                      {m.code}
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-[#2D221C]">
                      {m.name}
                    </td>
                    <td className="py-2.5 pr-3 text-[#7C6A5E]">{m.category}</td>
                    <td className="py-2.5 pr-3 text-right font-extrabold">
                      {formatYen(m.unitPrice)} / {m.unit}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-bold text-[#8A7568]">
                      {formatYen(m.costUnitPrice)}
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${getMarginBadgeClass(
                          margin
                        )}`}
                      >
                        {margin.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-2.5 text-center font-bold">{m.taxRate}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
