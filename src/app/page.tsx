"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Banknote,
  Building2,
  CheckCircle2,
  FileText,
  LayoutDashboard,
  Link2,
  Settings,
} from "lucide-react";
import type { MonthlyInvoiceSummary } from "@/lib/export-utils";
import {
  INITIAL_BANK_CANDIDATES,
  INITIAL_CLIENTS,
  INITIAL_DOCUMENTS,
  MONTHLY_TREND_DATA,
  type BankCsvCandidate,
  type BillingDocument,
  type Client,
  type DocType,
} from "@/lib/mock-data";
import {
  A4DocumentSheet,
  MonthlyAccountantSummarySheet,
} from "@/components/A4DocumentSheet";
import { DashboardView, type NavTab } from "@/components/DashboardView";
import {
  DocumentComposerModal,
  type ComposerSeed,
} from "@/components/DocumentComposerModal";
import {
  ClientsView,
  DocumentPreviewModal,
  DocumentsView,
  PaymentsView,
  SettingsView,
  UnpaidView,
} from "@/components/ModuleViews";
import { SolLogo } from "@/components/SolLogo";

type PrintJob =
  | { kind: "single"; document: BillingDocument }
  | { kind: "monthly"; summary: MonthlyInvoiceSummary }
  | null;

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "dashboard", label: "ダッシュボード", shortLabel: "ホーム", icon: LayoutDashboard },
  { id: "documents", label: "見積・請求・領収書", shortLabel: "書類", icon: FileText },
  { id: "payments", label: "入金管理・CSV照合", shortLabel: "入金", icon: Banknote },
  { id: "unpaid", label: "未入金・期限管理", shortLabel: "未入金", icon: AlertCircle },
  { id: "clients", label: "顧客・取引先", shortLabel: "取引先", icon: Building2 },
  { id: "settings", label: "設定・出力", shortLabel: "設定", icon: Settings },
];

export default function BillingWorkspacePage() {
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [documents, setDocuments] = useState<BillingDocument[]>(INITIAL_DOCUMENTS);
  const [clients, setClients] = useState<Client[]>(INITIAL_CLIENTS);
  const [bankCandidates, setBankCandidates] = useState<BankCsvCandidate[]>(
    INITIAL_BANK_CANDIDATES
  );
  const [selectedDoc, setSelectedDoc] = useState<BillingDocument | null>(null);
  const [composerSeed, setComposerSeed] = useState<ComposerSeed | null>(null);
  const [printJob, setPrintJob] = useState<PrintJob>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3800);
  };

  // A4印刷・PDF保存（トップレベルの .print-portal から改ページ崩れなく出力）
  const executeA4Print = (job: Exclude<PrintJob, null>, suggestedTitle: string) => {
    const originalTitle = document.title;
    setPrintJob(job);
    document.title = suggestedTitle;

    const cleanup = () => {
      document.title = originalTitle;
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);

    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 100);
    });
  };

  const handlePrintSingleDocument = (doc: BillingDocument) => {
    const label =
      doc.docType === "ESTIMATE"
        ? "御見積書"
        : doc.docType === "INVOICE"
          ? "御請求書"
          : "領収書";
    executeA4Print(
      { kind: "single", document: doc },
      `${label}_${doc.docNumber}_${doc.clientName}`
    );
  };

  const handlePrintMonthlyBundle = (summary: MonthlyInvoiceSummary) => {
    executeA4Print(
      { kind: "monthly", summary },
      `合同会社SolHome_${summary.month}_月次請求書まとめ_税理士提出用`
    );
  };

  // 既存の見積比較グループ一覧を抽出
  const existingEstimateGroups = useMemo(() => {
    const map = new Map<
      string,
      { groupId: string; projectName: string; clientId: string; clientName: string }
    >();
    for (const d of documents) {
      if (d.docType !== "ESTIMATE") continue;
      const gId = d.estimateGroupId ?? d.id;
      if (!map.has(gId)) {
        map.set(gId, {
          groupId: gId,
          projectName: d.projectName ?? d.title,
          clientId: d.clientId,
          clientName: d.clientName,
        });
      }
    }
    return Array.from(map.values());
  }, [documents]);

  // 書類番号の自動採番
  const getNextDocNumber = (docType: DocType, patternSuffix?: string) => {
    const prefix =
      docType === "ESTIMATE" ? "EST" : docType === "INVOICE" ? "INV" : "RCP";
    const count = documents.filter((d) => d.docType === docType).length + 46;
    const base = `${prefix}-202612-${String(count).padStart(4, "0")}`;
    return patternSuffix && /^[A-Z]$/.test(patternSuffix)
      ? `${base}-${patternSuffix}`
      : base;
  };

  // 0から作成・編集・別パターン保存
  const handleSaveDocument = (
    savedDoc: BillingDocument,
    isEdit: boolean,
    openNextPattern = false
  ) => {
    setDocuments((prev) => {
      if (isEdit) {
        return prev.map((d) => (d.id === savedDoc.id ? savedDoc : d));
      }
      return [savedDoc, ...prev];
    });

    if (openNextPattern && savedDoc.docType === "ESTIMATE") {
      showToast(
        `${savedDoc.patternLabel ?? savedDoc.docNumber} を保存しました！続けて別パターンを作成できます。`
      );
      setComposerSeed({
        mode: "duplicate-pattern",
        docType: "ESTIMATE",
        baseDocument: savedDoc,
        existingGroups: existingEstimateGroups,
      });
    } else {
      setComposerSeed(null);
      setActiveTab("documents");
      showToast(
        `${savedDoc.docNumber}（粗利率 ${savedDoc.totals.grossMarginRate.toFixed(1)}%）を保存しました！`
      );
    }
  };

  // 入金確定（請求書・取引先・ダッシュボードを即時連動）
  const handleConfirmCandidate = (candidateId: string) => {
    const target = bankCandidates.find((c) => c.id === candidateId);
    if (!target || target.status === "CONFIRMED") return;

    setBankCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, status: "CONFIRMED" } : c))
    );

    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id !== target.suggestedInvoiceId) return doc;
        const nextPaid = doc.paidAmount + target.amount;
        const nextUnpaid = Math.max(0, doc.totals.totalAmount - nextPaid);
        return {
          ...doc,
          paidAmount: nextPaid,
          unpaidAmount: nextUnpaid,
          status: nextUnpaid === 0 ? "PAID" : "PARTIAL",
        };
      })
    );

    setClients((prev) =>
      prev.map((cli) => {
        if (cli.id !== target.matchedClientId) return cli;
        return {
          ...cli,
          totalPaid: cli.totalPaid + target.amount,
          unpaidBalance: Math.max(0, cli.unpaidBalance - target.amount),
        };
      })
    );

    showToast(
      `${target.matchedClientName}（${target.suggestedInvoiceNumber}）の入金を確定しました！`
    );
  };

  // 見積書を採用して請求書へワンクリック変換
  const handleConvertEstimateToInvoice = (estimate: BillingDocument) => {
    const newInvoice: BillingDocument = {
      ...estimate,
      id: `doc-inv-${Date.now()}`,
      docType: "INVOICE",
      docNumber: getNextDocNumber("INVOICE"),
      issueDate: "2026-12-01",
      dueDate: "2026-12-31",
      status: "SENT",
      paidAmount: 0,
      unpaidAmount: estimate.totals.totalAmount,
      sourceDocNumber: estimate.docNumber,
      estimateGroupId: undefined,
      patternLabel: undefined,
      isAdopted: undefined,
    };

    setDocuments((prev) => [
      newInvoice,
      ...prev.map((d) =>
        d.id === estimate.id ? { ...d, isAdopted: true } : d
      ),
    ]);
    showToast(
      `見積書 ${estimate.docNumber} を採用し、請求書 ${newInvoice.docNumber} を作成しました！`
    );
  };

  // 入金済み請求書から領収書を発行
  const handleIssueReceipt = (invoice: BillingDocument) => {
    const newReceipt: BillingDocument = {
      ...invoice,
      id: `doc-rcp-${Date.now()}`,
      docType: "RECEIPT",
      docNumber: getNextDocNumber("RECEIPT"),
      issueDate: "2026-12-01",
      dueDate: "2026-12-01",
      status: "PAID",
      sourceDocNumber: invoice.docNumber,
      notes: "但し、上記工事代金として正に領収いたしました。",
    };
    setDocuments((prev) => [newReceipt, ...prev]);
    setSelectedDoc(newReceipt);
    showToast(`領収書 ${newReceipt.docNumber} を発行しました！`);
  };

  const pendingBankCount = bankCandidates.filter(
    (c) => c.status === "PENDING"
  ).length;
  const unpaidCount = documents.filter(
    (d) => d.docType === "INVOICE" && d.unpaidAmount > 0
  ).length;

  return (
    <>
      <div className="no-print min-h-screen pb-20 lg:flex lg:pb-0">
        {/* PC / タブレット向け サイドバー */}
        <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-orange-100/80 lg:bg-white/95 lg:p-5 lg:backdrop-blur-md">
          <div className="space-y-7">
            <div className="px-1">
              <SolLogo />
            </div>

            <nav className="space-y-1.5" aria-label="メインメニュー">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const badge =
                  item.id === "payments" && pendingBankCount > 0
                    ? pendingBankCount
                    : item.id === "unpaid" && unpaidCount > 0
                      ? unpaidCount
                      : null;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-2xl px-4 py-3 text-sm font-extrabold transition ${
                      isActive
                        ? "bg-gradient-to-r from-[#FF7A2F] to-[#FF9B38] text-white shadow-[0_8px_20px_-6px_rgba(255,122,47,0.5)]"
                        : "text-[#6D5B50] hover:bg-[#FFF5EA] hover:text-[#2D221C]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-5 w-5" />
                      {item.label}
                    </span>
                    {badge !== null && (
                      <span
                        className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold ${
                          isActive
                            ? "bg-white text-[#E85D0E]"
                            : "bg-[#FFF0E2] text-[#E85D0E]"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* 独立システムステータスカード */}
          <div className="rounded-3xl bg-gradient-to-br from-[#FFF9EB] to-[#FFF1E0] p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#B85418]">
              <Link2 className="h-4 w-4 text-[#FF7A2F]" />
              独立システム稼働中
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#7C6A5E]">
              Sol Core とは完全分離して安全に運用。将来のAPI連携（v1）に対応した構造です。
            </p>
          </div>
        </aside>

        {/* メインコンテンツ領域 */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* モバイル・タブレット用トップヘッダー */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-orange-100/80 bg-white/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
            <SolLogo variant="mobile" />
            <span className="rounded-full bg-[#FFF5CC] px-3 py-1 text-[11px] font-extrabold text-[#B45309]">
              見積・請求管理
            </span>
          </header>

          {/* トースト通知 */}
          {toast && (
            <div className="fixed right-4 top-4 z-50 flex items-center gap-2 rounded-2xl bg-[#2D221C] px-4 py-3 text-xs font-bold text-white shadow-xl">
              <CheckCircle2 className="h-4 w-4 text-[#FFD23F]" />
              <span>{toast}</span>
            </div>
          )}

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
            {activeTab === "dashboard" && (
              <DashboardView
                documents={documents}
                clients={clients}
                monthlyTrend={MONTHLY_TREND_DATA}
                pendingBankCount={pendingBankCount}
                onNavigate={setActiveTab}
                onSelectDocument={setSelectedDoc}
                onOpenComposer={() =>
                  setComposerSeed({
                    mode: "create",
                    docType: "ESTIMATE",
                    existingGroups: existingEstimateGroups,
                  })
                }
              />
            )}
            {activeTab === "documents" && (
              <DocumentsView
                documents={documents}
                onSelectDocument={setSelectedDoc}
                onPrintSingleDocument={handlePrintSingleDocument}
                onPrintMonthlyBundle={handlePrintMonthlyBundle}
                onCreateNew={(docType = "ESTIMATE") =>
                  setComposerSeed({
                    mode: "create",
                    docType,
                    existingGroups: existingEstimateGroups,
                  })
                }
                onEditDocument={(doc) =>
                  setComposerSeed({
                    mode: "edit",
                    docType: doc.docType,
                    baseDocument: doc,
                    existingGroups: existingEstimateGroups,
                  })
                }
                onDuplicateAsPattern={(estimate) =>
                  setComposerSeed({
                    mode: "duplicate-pattern",
                    docType: "ESTIMATE",
                    baseDocument: estimate,
                    existingGroups: existingEstimateGroups,
                  })
                }
                onConvertEstimateToInvoice={handleConvertEstimateToInvoice}
                onIssueReceipt={handleIssueReceipt}
                onNotify={showToast}
              />
            )}
            {activeTab === "clients" && <ClientsView clients={clients} />}
            {activeTab === "payments" && (
              <PaymentsView
                candidates={bankCandidates}
                onConfirmCandidate={handleConfirmCandidate}
              />
            )}
            {activeTab === "unpaid" && (
              <UnpaidView
                documents={documents}
                onSelectDocument={setSelectedDoc}
              />
            )}
            {activeTab === "settings" && (
              <SettingsView
                documents={documents}
                clients={clients}
                onNotify={showToast}
              />
            )}
          </main>
        </div>

        {/* スマホ向け ボトムナビゲーション */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-orange-100 bg-white/95 px-1 py-1.5 backdrop-blur-md lg:hidden"
          aria-label="モバイルメニュー"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-extrabold transition ${
                  isActive ? "text-[#FF7A2F]" : "text-[#9E8B7E]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* 0から見積書・請求書作成＆粗利計算モーダル */}
        <DocumentComposerModal
          key={
            composerSeed
              ? `${composerSeed.mode}-${composerSeed.baseDocument?.id ?? "new"}-${documents.length}`
              : "closed"
          }
          seed={composerSeed}
          clients={clients}
          nextDocNumber={getNextDocNumber}
          onClose={() => setComposerSeed(null)}
          onSave={handleSaveDocument}
        />

        {/* お客様用 A4 書類プレビューモーダル */}
        <DocumentPreviewModal
          document={selectedDoc}
          onClose={() => setSelectedDoc(null)}
          onPrintDocument={handlePrintSingleDocument}
        />
      </div>

      {/* =================================================
          A4サイズ PDF保存・印刷専用ポータル（画面非表示・印刷時のみ出力）
          fixed/overflow制約を受けないため改ページ・A4余白が一切崩れない
         ================================================= */}
      <div className="print-portal hidden">
        {printJob?.kind === "single" && (
          <A4DocumentSheet document={printJob.document} pageNumber={1} totalPages={1} />
        )}
        {printJob?.kind === "monthly" && (
          <>
            <MonthlyAccountantSummarySheet summary={printJob.summary} />
            {printJob.summary.invoices.map((inv, idx) => (
              <A4DocumentSheet
                key={inv.id}
                document={inv}
                pageNumber={idx + 2}
                totalPages={printJob.summary.count + 1}
              />
            ))}
          </>
        )}
      </div>
    </>
  );
}
