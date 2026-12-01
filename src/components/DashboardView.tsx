"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Building2,
  Clock,
  FilePlus2,
  FileText,
  Sparkles,
  Sun,
  TrendingUp,
  Trophy,
  Upload,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  daysOverdue,
  formatDateJp,
  formatYen,
  type BillingDocument,
  type Client,
  type MonthlyTrendPoint,
} from "@/lib/mock-data";

export type NavTab =
  | "dashboard"
  | "documents"
  | "clients"
  | "payments"
  | "unpaid"
  | "settings";

interface DashboardViewProps {
  documents: BillingDocument[];
  clients: Client[];
  monthlyTrend: MonthlyTrendPoint[];
  pendingBankCount: number;
  onNavigate: (tab: NavTab) => void;
  onSelectDocument: (doc: BillingDocument) => void;
  onOpenComposer: () => void;
}

export function DashboardView({
  documents,
  clients,
  monthlyTrend,
  pendingBankCount,
  onNavigate,
  onSelectDocument,
  onOpenComposer,
}: DashboardViewProps) {
  // 請求書ベースでダッシュボードKPIをリアルタイム厳密集計
  const invoices = documents.filter((d) => d.docType === "INVOICE");

  // 今月（2026年12月）の請求総額
  const thisMonthInvoices = invoices.filter((d) =>
    d.issueDate.startsWith("2026-12")
  );
  const monthlyBilledTotal = thisMonthInvoices.reduce(
    (sum, d) => sum + d.totals.totalAmount,
    0
  );

  // 今月の入金総額（今月発行分の回収 + 今月消込分をプロトタイプ集計）
  const monthlyPaidTotal = invoices.reduce((sum, d) => {
    if (d.issueDate.startsWith("2026-12") || d.status === "PAID") {
      return sum + d.paidAmount;
    }
    return sum;
  }, 0);

  // 全請求の未入金残額
  const totalUnpaidAmount = invoices.reduce((sum, d) => sum + d.unpaidAmount, 0);
  const unpaidCount = invoices.filter((d) => d.unpaidAmount > 0).length;

  // 支払期限超過額
  const overdueInvoices = invoices.filter(
    (d) => d.unpaidAmount > 0 && daysOverdue(d.dueDate) > 0
  );
  const overdueTotal = overdueInvoices.reduce(
    (sum, d) => sum + d.unpaidAmount,
    0
  );

  // 回収率（今月分）
  const collectionRate =
    monthlyBilledTotal > 0
      ? Math.min(100, Math.round((monthlyPaidTotal / monthlyBilledTotal) * 100))
      : 0;

  // 取引先別入金ランキング Top 5
  const rankedClients = [...clients]
    .sort((a, b) => b.totalPaid - a.totalPaid)
    .slice(0, 5);
  const maxPaid = Math.max(1, ...rankedClients.map((c) => c.totalPaid));

  // 月別推移グラフの最新月（12月）を現在の入金状態で動的同期
  const syncedTrend = monthlyTrend.map((pt, idx) =>
    idx === monthlyTrend.length - 1
      ? { ...pt, billed: monthlyBilledTotal, paid: monthlyPaidTotal }
      : pt
  );

  return (
    <div className="space-y-6">
      {/* ウェルカム＆クイックアクションバナー */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#FF8636] via-[#FF9E3B] to-[#FFD23F] p-6 text-white shadow-[0_14px_34px_-12px_rgba(255,122,47,0.45)] sm:p-7">
        {/* 背景の太陽デコレーション */}
        <div
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/20 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-6 top-4 opacity-20"
          aria-hidden="true"
        >
          <Sun className="h-28 w-28 text-white" />
        </div>

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-1 text-xs font-bold backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>2026年12月度 サマリー（テストデータ稼働中）</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              おはようございます、Sol Home さん！
            </h1>
            <p className="text-sm font-medium text-white/95">
              今月の請求・入金の動きを一目でチェックできます。未確認の銀行CSV候補が{" "}
              <strong className="rounded-full bg-white px-2.5 py-0.5 text-[#E85D0E]">
                {pendingBankCount}件
              </strong>{" "}
              届いています。
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenComposer}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-[#E85D0E] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#FFF9F2]"
            >
              <FilePlus2 className="h-4 w-4" />
              0から見積・請求書を作成
            </button>
            <button
              type="button"
              onClick={() => onNavigate("payments")}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#2D221C]/90 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#2D221C]"
            >
              <Upload className="h-4 w-4 text-[#FFD23F]" />
              銀行CSV取込・消込
              {pendingBankCount > 0 && (
                <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFD23F] px-1.5 text-[11px] font-extrabold text-[#2D221C]">
                  {pendingBankCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* KPIカード 4枚 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. 今月の請求総額 */}
        <div className="sol-card group rounded-3xl p-5 transition hover:-translate-y-0.5">
          <div className="flex items-start justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E2] text-[#FF7A2F]">
              <FileText className="h-6 w-6" />
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4E8] px-2.5 py-1 text-xs font-bold text-[#E85D0E]">
              <TrendingUp className="h-3.5 w-3.5" />
              今月 {thisMonthInvoices.length}件
            </span>
          </div>
          <p className="mt-4 text-xs font-bold text-[#8A7568]">今月の請求総額</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#2D221C] tabular-nums sm:text-[26px]">
            {formatYen(monthlyBilledTotal)}
          </p>
          <p className="mt-2 text-xs text-[#8A7568]">
            税込合計・インボイス区分計算済
          </p>
        </div>

        {/* 2. 今月の入金総額 */}
        <div className="sol-card group rounded-3xl p-5 transition hover:-translate-y-0.5">
          <div className="flex items-start justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6FAF2] text-[#10B981]">
              <Banknote className="h-6 w-6" />
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FAF2] px-2.5 py-1 text-xs font-bold text-[#059669]">
              回収率 {collectionRate}%
            </span>
          </div>
          <p className="mt-4 text-xs font-bold text-[#8A7568]">今月の入金総額</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#059669] tabular-nums sm:text-[26px]">
            {formatYen(monthlyPaidTotal)}
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EEF5F2]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#34D399] to-[#10B981] transition-all duration-500"
              style={{ width: `${collectionRate}%` }}
            />
          </div>
        </div>

        {/* 3. 未入金残額 */}
        <button
          type="button"
          onClick={() => onNavigate("unpaid")}
          className="sol-card group cursor-pointer rounded-3xl p-5 text-left transition hover:-translate-y-0.5 hover:border-[#FFD23F]"
        >
          <div className="flex items-start justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF6CC] text-[#D97706]">
              <Wallet className="h-6 w-6" />
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF6CC] px-2.5 py-1 text-xs font-bold text-[#B45309]">
              <Clock className="h-3.5 w-3.5" />
              未回収 {unpaidCount}件
            </span>
          </div>
          <p className="mt-4 text-xs font-bold text-[#8A7568]">未入金残額</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#2D221C] tabular-nums sm:text-[26px]">
            {formatYen(totalUnpaidAmount)}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#D97706] group-hover:underline">
            未入金一覧を確認する
            <ArrowRight className="h-3.5 w-3.5" />
          </p>
        </button>

        {/* 4. 支払期限超過額 */}
        <button
          type="button"
          onClick={() => onNavigate("unpaid")}
          className={`group cursor-pointer rounded-3xl border p-5 text-left shadow-sm transition hover:-translate-y-0.5 ${
            overdueTotal > 0
              ? "border-[#FECACA] bg-gradient-to-br from-[#FFF5F5] to-white shadow-[0_10px_28px_-12px_rgba(239,68,68,0.22)]"
              : "sol-card"
          }`}
        >
          <div className="flex items-start justify-between">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                overdueTotal > 0
                  ? "bg-[#FEE2E2] text-[#EF4444]"
                  : "bg-[#E6FAF2] text-[#10B981]"
              }`}
            >
              <AlertTriangle className="h-6 w-6" />
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                overdueTotal > 0
                  ? "bg-[#FEE2E2] text-[#DC2626]"
                  : "bg-[#E6FAF2] text-[#059669]"
              }`}
            >
              {overdueTotal > 0 ? `要対応 ${overdueInvoices.length}件` : "超過なし"}
            </span>
          </div>
          <p className="mt-4 text-xs font-bold text-[#8A7568]">支払期限超過額</p>
          <p
            className={`mt-1 text-2xl font-extrabold tracking-tight tabular-nums sm:text-[26px] ${
              overdueTotal > 0 ? "text-[#DC2626]" : "text-[#059669]"
            }`}
          >
            {formatYen(overdueTotal)}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#DC2626] group-hover:underline">
            {overdueTotal > 0 ? "超過案件をすぐ確認" : "すべて期限内です ☀️"}
            {overdueTotal > 0 && <ArrowUpRight className="h-3.5 w-3.5" />}
          </p>
        </button>
      </section>

      {/* メイン2カラム：月別入金推移グラフ & 取引先別入金ランキング */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* 月別入金推移グラフ */}
        <div className="sol-card rounded-3xl p-6 xl:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#2D221C]">
                月別 請求・入金推移
              </h2>
              <p className="text-xs font-medium text-[#8A7568]">
                直近6ヶ月の請求額と入金額のバランスを確認できます
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#7C6A5E]">
                <span className="h-3 w-3 rounded-full bg-[#FFE082]" />
                請求総額
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#7C6A5E]">
                <span className="h-3 w-3 rounded-full bg-[#FF7A2F]" />
                入金総額
              </span>
            </div>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={syncedTrend}
                margin={{ top: 10, right: 8, left: 4, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#F5E6D8"
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#7C6A5E", fontSize: 12, fontWeight: 700 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#9E8B7E", fontSize: 11, fontWeight: 600 }}
                  tickFormatter={(v: number) => `${Math.round(v / 10000)}万`}
                  width={48}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255, 210, 63, 0.14)", radius: 12 }}
                  contentStyle={{
                    borderRadius: "16px",
                    border: "1px solid #FFE0B8",
                    boxShadow: "0 12px 28px -8px rgba(255,122,47,0.22)",
                    padding: "10px 14px",
                  }}
                  formatter={(value: number, name: string) => [
                    formatYen(value),
                    name === "billed" ? "請求総額" : "入金総額",
                  ]}
                />
                <Bar
                  dataKey="billed"
                  name="billed"
                  fill="#FFE082"
                  radius={[10, 10, 4, 4]}
                  maxBarSize={26}
                />
                <Bar
                  dataKey="paid"
                  name="paid"
                  fill="#FF7A2F"
                  radius={[10, 10, 4, 4]}
                  maxBarSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 取引先別入金ランキング */}
        <div className="sol-card rounded-3xl p-6 xl:col-span-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#2D221C]">
                <Trophy className="h-5 w-5 text-[#FFB800]" />
                取引先別 入金ランキング
              </h2>
              <p className="text-xs font-medium text-[#8A7568]">
                累計入金実績の上位5社・お客様
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("clients")}
              className="cursor-pointer rounded-full bg-[#FFF4E8] px-3 py-1 text-xs font-bold text-[#E85D0E] transition hover:bg-[#FFE6CC]"
            >
              すべて見る
            </button>
          </div>

          <div className="space-y-4">
            {rankedClients.map((client, index) => {
              const widthPct = Math.max(
                10,
                Math.round((client.totalPaid / maxPaid) * 100)
              );
              const badgeStyles = [
                "bg-gradient-to-br from-[#FFD23F] to-[#FFA800] text-[#2D221C]",
                "bg-[#E9E4DF] text-[#4E4037]",
                "bg-[#FCD5B5] text-[#9A4212]",
                "bg-[#FFF4E8] text-[#8A7568]",
                "bg-[#FFF4E8] text-[#8A7568]",
              ];

              return (
                <div key={client.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${badgeStyles[index]}`}
                      >
                        {index + 1}
                      </span>
                      <span className="truncate text-sm font-bold text-[#2D221C]">
                        {client.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-sm font-extrabold text-[#2D221C] tabular-nums">
                      {formatYen(client.totalPaid)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 pl-8">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#FFF3E5]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FFD23F] to-[#FF7A2F] transition-all duration-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    {client.unpaidBalance > 0 ? (
                      <span className="shrink-0 text-[11px] font-bold text-[#D97706] tabular-nums">
                        残 {formatYen(client.unpaidBalance)}
                      </span>
                    ) : (
                      <span className="shrink-0 text-[11px] font-bold text-[#10B981]">
                        完済済
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 下部セクション：期限超過アラート & 最近の書類 */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 支払期限超過アラート */}
        <div className="sol-card rounded-3xl p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#2D221C]">
              <AlertTriangle className="h-5 w-5 text-[#EF4444]" />
              支払期限超過アラート
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("unpaid")}
              className="cursor-pointer text-xs font-bold text-[#FF7A2F] hover:underline"
            >
              未入金管理へ →
            </button>
          </div>

          {overdueInvoices.length === 0 ? (
            <div className="rounded-2xl bg-[#E6FAF2] p-5 text-center">
              <p className="text-sm font-bold text-[#059669]">
                期限超過の請求書はありません！
              </p>
              <p className="mt-1 text-xs text-[#047857]">
                すべての入金状況が順調です ☀️
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {overdueInvoices.map((inv) => {
                const lateDays = daysOverdue(inv.dueDate);
                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => onSelectDocument(inv)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#FEE2E2] bg-[#FFF8F8] p-3.5 text-left transition hover:border-[#FCA5A5] hover:bg-[#FFF1F1]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#EF4444] px-2 py-0.5 text-[10px] font-extrabold text-white">
                          {lateDays}日超過
                        </span>
                        <span className="text-xs font-bold text-[#8A7568]">
                          {inv.docNumber}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-bold text-[#2D221C]">
                        {inv.clientName}
                      </p>
                      <p className="truncate text-xs text-[#8A7568]">
                        期限: {formatDateJp(inv.dueDate)} ／ 請求額{" "}
                        {formatYen(inv.totals.totalAmount)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[11px] font-bold text-[#DC2626]">未入金残</p>
                      <p className="text-base font-extrabold text-[#DC2626] tabular-nums">
                        {formatYen(inv.unpaidAmount)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 最近の書類 */}
        <div className="sol-card rounded-3xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#2D221C]">
              <Building2 className="h-5 w-5 text-[#FF7A2F]" />
              最近の見積書・請求書・領収書
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("documents")}
              className="cursor-pointer text-xs font-bold text-[#FF7A2F] hover:underline"
            >
              書類一覧へ →
            </button>
          </div>

          <div className="space-y-2.5">
            {documents.slice(0, 5).map((doc) => {
              const typeBadge =
                doc.docType === "ESTIMATE"
                  ? "bg-[#FFF5CC] text-[#B45309]"
                  : doc.docType === "INVOICE"
                    ? "bg-[#FFF0E2] text-[#E85D0E]"
                    : "bg-[#E6FAF2] text-[#059669]";
              const typeLabel =
                doc.docType === "ESTIMATE"
                  ? "見積書"
                  : doc.docType === "INVOICE"
                    ? "請求書"
                    : "領収書";

              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onSelectDocument(doc)}
                  className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-2xl border border-transparent bg-[#FFFBF6] px-4 py-3 text-left transition hover:border-[#FFD4A8] hover:bg-white"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`shrink-0 rounded-xl px-2.5 py-1 text-xs font-extrabold ${typeBadge}`}
                    >
                      {typeLabel}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#2D221C]">
                        {doc.clientName}
                      </p>
                      <p className="truncate text-xs text-[#8A7568]">
                        {doc.docNumber} ・ {doc.title}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-[#2D221C] tabular-nums">
                      {formatYen(doc.totals.totalAmount)}
                    </p>
                    <p className="text-[11px] font-medium text-[#8A7568]">
                      発行 {formatDateJp(doc.issueDate)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
