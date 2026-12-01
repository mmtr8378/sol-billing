import type { BillingDocument, Client, CompanyProfile } from "./mock-data";

export interface MonthlyInvoiceSummary {
  month: string; // YYYY-MM
  label: string; // YYYY年M月
  invoices: BillingDocument[];
  count: number;
  subtotal10: number;
  tax10: number;
  subtotal8: number;
  tax8: number;
  subtotalExempt: number;
  totalSubtotal: number;
  totalTax: number;
  totalAmount: number;
  paidAmount: number;
  unpaidAmount: number;
}

export function formatYearMonthJp(ym: string): string {
  const [y, m] = ym.split("-");
  if (!y || !m) return ym;
  return `${y}年${Number(m)}月`;
}

/**
 * 請求書を発行月（YYYY-MM）ごとに集計する（整数円厳密集計）
 */
export function groupInvoicesByMonth(
  documents: BillingDocument[]
): MonthlyInvoiceSummary[] {
  const map = new Map<string, BillingDocument[]>();

  for (const doc of documents) {
    if (doc.docType !== "INVOICE") continue;
    const ym = doc.issueDate.slice(0, 7);
    if (!ym || ym.length !== 7) continue;
    const list = map.get(ym);
    if (list) {
      list.push(doc);
    } else {
      map.set(ym, [doc]);
    }
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, list]) => {
      const sorted = [...list].sort((a, b) =>
        a.issueDate.localeCompare(b.issueDate) ||
        a.docNumber.localeCompare(b.docNumber)
      );

      let subtotal10 = 0;
      let tax10 = 0;
      let subtotal8 = 0;
      let tax8 = 0;
      let subtotalExempt = 0;
      let totalSubtotal = 0;
      let totalTax = 0;
      let totalAmount = 0;
      let paidAmount = 0;
      let unpaidAmount = 0;

      for (const inv of sorted) {
        subtotal10 += inv.totals.subtotal10;
        tax10 += inv.totals.tax10;
        subtotal8 += inv.totals.subtotal8;
        tax8 += inv.totals.tax8;
        subtotalExempt += inv.totals.subtotalExempt;
        totalSubtotal += inv.totals.totalSubtotal;
        totalTax += inv.totals.totalTax;
        totalAmount += inv.totals.totalAmount;
        paidAmount += inv.paidAmount;
        unpaidAmount += inv.unpaidAmount;
      }

      return {
        month,
        label: formatYearMonthJp(month),
        invoices: sorted,
        count: sorted.length,
        subtotal10,
        tax10,
        subtotal8,
        tax8,
        subtotalExempt,
        totalSubtotal,
        totalTax,
        totalAmount,
        paidAmount,
        unpaidAmount,
      };
    });
}

/**
 * RFC4180準拠 CSVセルエスケープ（改行・カンマ・ダブルクォート・数式インジェクション対策）
 */
export function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function toCsvText(rows: (string | number)[][]): string {
  return rows.map((r) => r.map(escapeCsvCell).join(",")).join("\r\n");
}

function statusLabelJa(doc: BillingDocument): string {
  if (doc.unpaidAmount === 0) return "入金済";
  if (doc.paidAmount > 0) return "一部入金";
  return "未入金";
}

/**
 * 税理士提出用：月次請求書一覧CSV（インボイス税率別区分・UTF-8 BOM付）
 * ※ 原価・粗利などの社内専用情報は含めない
 */
export function buildAccountantInvoiceCsv(
  summary: MonthlyInvoiceSummary,
  company: CompanyProfile
): string {
  const header = [
    "対象年月",
    "発行日",
    "支払期限",
    "請求書番号",
    "取引先名",
    "件名",
    "10%対象(税抜)",
    "10%消費税",
    "8%対象(税抜)",
    "8%消費税",
    "非課税対象",
    "税抜合計",
    "消費税合計",
    "請求総額(税込)",
    "入金済額",
    "未入金残額",
    "入金状況",
    "発行元インボイス登録番号",
  ];

  const rows: (string | number)[][] = [header];

  for (const inv of summary.invoices) {
    rows.push([
      summary.month,
      inv.issueDate,
      inv.dueDate,
      inv.docNumber,
      inv.clientName,
      inv.title,
      inv.totals.subtotal10,
      inv.totals.tax10,
      inv.totals.subtotal8,
      inv.totals.tax8,
      inv.totals.subtotalExempt,
      inv.totals.totalSubtotal,
      inv.totals.totalTax,
      inv.totals.totalAmount,
      inv.paidAmount,
      inv.unpaidAmount,
      statusLabelJa(inv),
      company.invoiceRegNumber,
    ]);
  }

  // 合計行
  rows.push([
    summary.month,
    "",
    "",
    "合計",
    `${summary.count}件`,
    "",
    summary.subtotal10,
    summary.tax10,
    summary.subtotal8,
    summary.tax8,
    summary.subtotalExempt,
    summary.totalSubtotal,
    summary.totalTax,
    summary.totalAmount,
    summary.paidAmount,
    summary.unpaidAmount,
    "",
    company.invoiceRegNumber,
  ]);

  return `\uFEFF${toCsvText(rows)}`;
}

/**
 * 税理士・会計ソフト向け：月次売上仕訳CSV（弥生・freee・MFクラウド互換ベース）
 * 税率区分（10% / 8% / 非課税）ごとに仕訳行を正確に生成する
 */
export function buildAccountantJournalCsv(
  summary: MonthlyInvoiceSummary
): string {
  const header = [
    "取引日",
    "伝票番号",
    "借方勘定科目",
    "借方補助科目",
    "借方税区分",
    "借方金額",
    "貸方勘定科目",
    "貸方補助科目",
    "貸方税区分",
    "貸方金額",
    "摘要",
  ];

  const rows: (string | number)[][] = [header];

  for (const inv of summary.invoices) {
    const memoBase = `${inv.docNumber} ${inv.clientName} ${inv.title}`;

    if (inv.totals.subtotal10 !== 0) {
      const amount10 = inv.totals.subtotal10 + inv.totals.tax10;
      rows.push([
        inv.issueDate,
        inv.docNumber,
        "売掛金",
        inv.clientName,
        "対象外",
        amount10,
        "売上高",
        "",
        "課税売上10%",
        amount10,
        memoBase,
      ]);
    }

    if (inv.totals.subtotal8 !== 0) {
      const amount8 = inv.totals.subtotal8 + inv.totals.tax8;
      rows.push([
        inv.issueDate,
        inv.docNumber,
        "売掛金",
        inv.clientName,
        "対象外",
        amount8,
        "売上高",
        "",
        "課税売上8%(軽減)",
        amount8,
        `${memoBase}（軽減税率8%）`,
      ]);
    }

    if (inv.totals.subtotalExempt !== 0) {
      rows.push([
        inv.issueDate,
        inv.docNumber,
        "売掛金",
        inv.clientName,
        "対象外",
        inv.totals.subtotalExempt,
        "売上高",
        "",
        "非課税売上",
        inv.totals.subtotalExempt,
        `${memoBase}（非課税）`,
      ]);
    }
  }

  return `\uFEFF${toCsvText(rows)}`;
}

/**
 * 全データバックアップJSON生成
 */
export function buildBackupJson(payload: {
  company: CompanyProfile;
  clients: Client[];
  documents: BillingDocument[];
}): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: "1.0",
      ...payload,
    },
    null,
    2
  );
}

/**
 * ブラウザからファイルをダウンロードさせるユーティリティ
 */
export function triggerFileDownload(
  content: string,
  fileName: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
