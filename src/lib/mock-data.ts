import {
  calculateDocumentTotals,
  type BillingLineInput,
  type DocumentCalculationResult,
  type RoundingMode,
  type TaxRate,
} from "./billing-math.ts";

export function formatYen(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}¥${Math.abs(amount).toLocaleString("ja-JP")}`;
}

export function formatSignedYen(amount: number): string {
  if (amount === 0) return "±¥0";
  const sign = amount > 0 ? "+" : "-";
  return `${sign}¥${Math.abs(amount).toLocaleString("ja-JP")}`;
}

export function formatDateJp(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${y}/${m}/${d}`;
}

export function daysOverdue(dueDate: string, referenceDate = "2026-12-01"): number {
  const due = new Date(`${dueDate}T00:00:00`);
  const ref = new Date(`${referenceDate}T00:00:00`);
  const diff = Math.floor((ref.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export type DocType = "ESTIMATE" | "INVOICE" | "RECEIPT";
export type DocStatus = "DRAFT" | "ISSUED" | "SENT" | "PARTIAL" | "PAID" | "OVERDUE";

export interface DocumentLine extends BillingLineInput {
  id: string;
  name: string;
  unit: string;
  costUnitPrice: number;
}

export interface BillingDocument {
  id: string;
  docType: DocType;
  docNumber: string;
  title: string;
  clientId: string;
  clientName: string;
  issueDate: string;
  dueDate: string;
  status: DocStatus;
  items: DocumentLine[];
  totals: DocumentCalculationResult;
  paidAmount: number;
  unpaidAmount: number;
  sourceDocNumber?: string;
  notes?: string;
  /** 見積パターン比較用グループID（同一案件のA案・B案・C案を紐付け） */
  estimateGroupId?: string;
  /** 案件グループ表示名 */
  projectName?: string;
  /** パターン名（例: A案：標準プラン / B案：蓄電池セット） */
  patternLabel?: string;
  /** 採用フラグ */
  isAdopted?: boolean;
}

export interface Client {
  id: string;
  clientType: "CORPORATE" | "INDIVIDUAL";
  name: string;
  nameKana: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  payerAliases: string[];
  closingDay: string;
  paymentTerms: string;
  totalBilled: number;
  totalPaid: number;
  unpaidBalance: number;
}

export interface BankCsvCandidate {
  id: string;
  transactionDate: string;
  payerNameRaw: string;
  amount: number;
  matchedClientId: string;
  matchedClientName: string;
  suggestedInvoiceId: string;
  suggestedInvoiceNumber: string;
  suggestedInvoiceUnpaid: number;
  confidence: "HIGH" | "MEDIUM";
  matchType: "EXACT" | "PARTIAL" | "MULTI";
  status: "PENDING" | "CONFIRMED";
  dedupHash: string;
}

export interface MonthlyTrendPoint {
  month: string;
  billed: number;
  paid: number;
}

export interface ItemMaster {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: number;
  /** 標準仕入原価（税抜・社内管理用） */
  costUnitPrice: number;
  taxRate: TaxRate;
}

export interface CompanyProfile {
  companyName: string;
  invoiceRegNumber: string;
  postalCode: string;
  address: string;
  phone: string;
  email: string;
  taxRoundingMode: RoundingMode;
  defaultTaxRate: TaxRate;
  bankAccount: {
    bankName: string;
    branchName: string;
    accountType: string;
    accountNumber: string;
    accountHolder: string;
  };
}

/** 架空の自社設定テストデータ（合同会社Sol Home） */
export const MOCK_COMPANY: CompanyProfile = {
  companyName: "合同会社Sol Home",
  invoiceRegNumber: "T1234567890123",
  postalCode: "〒150-0001",
  address: "東京都渋谷区ひだまり町 2-14-8 ソルテラス 3F",
  phone: "03-5555-0190",
  email: "billing@sol-home.example.jp",
  taxRoundingMode: "FLOOR",
  defaultTaxRate: 10,
  bankAccount: {
    bankName: "サンシャイン銀行",
    branchName: "ひだまり支店（店番 108）",
    accountType: "普通",
    accountNumber: "1234567",
    accountHolder: "ド）ソルホーム",
  },
};

/** 架空の取引先テストデータ */
export const INITIAL_CLIENTS: Client[] = [
  {
    id: "cli-1",
    clientType: "CORPORATE",
    name: "株式会社ひなた工務店",
    nameKana: "ヒナタコウムテン",
    contactPerson: "佐藤 健太",
    email: "sato@hinata-k.example.jp",
    phone: "03-5555-1001",
    address: "東京都世田谷区桜丘 1-2-3",
    payerAliases: ["カ）ヒナタコウムテン", "ヒナタコウムテン"],
    closingDay: "月末締め",
    paymentTerms: "翌月末払い",
    totalBilled: 4620000,
    totalPaid: 3960000,
    unpaidBalance: 660000,
  },
  {
    id: "cli-2",
    clientType: "CORPORATE",
    name: "あおぞら不動産株式会社",
    nameKana: "アオゾラフドウサン",
    contactPerson: "高橋 美咲",
    email: "takahashi@aozora-re.example.jp",
    phone: "045-555-2040",
    address: "神奈川県横浜市中区みなと町 4-5-6",
    payerAliases: ["アオゾラフドウサン（カ", "アオゾラフドウサン"],
    closingDay: "20日締め",
    paymentTerms: "翌月20日払い",
    totalBilled: 3410000,
    totalPaid: 2970000,
    unpaidBalance: 440000,
  },
  {
    id: "cli-3",
    clientType: "CORPORATE",
    name: "みらいソーラー設備株式会社",
    nameKana: "ミライソーラーセツビ",
    contactPerson: "鈴木 大輔",
    email: "suzuki@mirai-solar.example.jp",
    phone: "048-555-3310",
    address: "埼玉県さいたま市大宮区東町 7-8-9",
    payerAliases: ["カ）ミライソーラーセツビ", "ミライソーラー"],
    closingDay: "月末締め",
    paymentTerms: "翌月25日払い",
    totalBilled: 2860000,
    totalPaid: 2860000,
    unpaidBalance: 0,
  },
  {
    id: "cli-4",
    clientType: "INDIVIDUAL",
    name: "山田 太郎 様",
    nameKana: "ヤマダ タロウ",
    contactPerson: "山田 太郎",
    email: "taro.yamada@example.jp",
    phone: "090-0000-1122",
    address: "東京都練馬区光が丘 3-10-2",
    payerAliases: ["ヤマダ タロウ", "ヤマダ ハナコ"],
    closingDay: "都度",
    paymentTerms: "完工後14日以内",
    totalBilled: 935000,
    totalPaid: 550000,
    unpaidBalance: 385000,
  },
  {
    id: "cli-5",
    clientType: "CORPORATE",
    name: "株式会社ぽかぽかリフォーム",
    nameKana: "ポカポカリフォーム",
    contactPerson: "伊藤 陽子",
    email: "ito@pokapoka-rf.example.jp",
    phone: "04-5555-8820",
    address: "千葉県柏市若葉町 5-1-12",
    payerAliases: ["カ）ポカポカリフォーム"],
    closingDay: "月末締め",
    paymentTerms: "翌月末払い",
    totalBilled: 1980000,
    totalPaid: 1650000,
    unpaidBalance: 330000,
  },
];

export function buildDocument(
  input: Omit<BillingDocument, "totals" | "unpaidAmount">
): BillingDocument {
  const totals = calculateDocumentTotals(input.items, MOCK_COMPANY.taxRoundingMode);
  const unpaidAmount = Math.max(0, totals.totalAmount - input.paidAmount);
  return {
    ...input,
    totals,
    unpaidAmount,
  };
}

/** 架空の書類テストデータ（複数パターンの見積比較サンプル含む） */
export const INITIAL_DOCUMENTS: BillingDocument[] = [
  buildDocument({
    id: "doc-1",
    docType: "INVOICE",
    docNumber: "INV-202612-0014",
    title: "世田谷区 太陽光発電パネル設置工事（第2期）",
    clientId: "cli-1",
    clientName: "株式会社ひなた工務店",
    issueDate: "2026-12-01",
    dueDate: "2026-12-31",
    status: "SENT",
    paidAmount: 0,
    sourceDocNumber: "EST-202611-0041",
    notes: "お振込手数料は貴社にてご負担をお願いいたします。",
    items: [
      { id: "i-1", name: "高効率太陽光モジュール 420W", quantity: 12, unit: "枚", unitPrice: 32000, costUnitPrice: 20500, taxRate: 10 },
      { id: "i-2", name: "屋根架台・防水施工一式", quantity: 1, unit: "式", unitPrice: 146000, costUnitPrice: 88000, taxRate: 10 },
      { id: "i-3", name: "電気配線・パワーコンディショナ接続", quantity: 1, unit: "式", unitPrice: 70000, costUnitPrice: 42000, taxRate: 10 },
    ],
  }),
  buildDocument({
    id: "doc-2",
    docType: "INVOICE",
    docNumber: "INV-202611-0009",
    title: "横浜みなと賃貸レジデンス 外壁塗装・断熱改修",
    clientId: "cli-2",
    clientName: "あおぞら不動産株式会社",
    issueDate: "2026-10-25",
    dueDate: "2026-11-20",
    status: "OVERDUE",
    paidAmount: 0,
    sourceDocNumber: "EST-202610-0018",
    notes: "支払期限を超過しています。ご確認をお願いいたします。",
    items: [
      { id: "i-4", name: "高遮熱シリコン外壁塗装（足場含む）", quantity: 1, unit: "式", unitPrice: 340000, costUnitPrice: 225000, taxRate: 10 },
      { id: "i-5", name: "シーリング打ち替え工事", quantity: 1, unit: "式", unitPrice: 60000, costUnitPrice: 35000, taxRate: 10 },
    ],
  }),
  buildDocument({
    id: "doc-3",
    docType: "INVOICE",
    docNumber: "INV-202611-0011",
    title: "練馬区 山田様邸 蓄電池システム導入（残金）",
    clientId: "cli-4",
    clientName: "山田 太郎 様",
    issueDate: "2026-11-05",
    dueDate: "2026-11-25",
    status: "OVERDUE",
    paidAmount: 550000,
    notes: "着手金 ¥550,000 を11/10に受領済み。残額のご入金をお願いいたします。",
    items: [
      { id: "i-6", name: "家庭用リチウム蓄電池 9.8kWh 本体", quantity: 1, unit: "台", unitPrice: 680000, costUnitPrice: 470000, taxRate: 10 },
      { id: "i-7", name: "基礎施工・設置電気工事", quantity: 1, unit: "式", unitPrice: 170000, costUnitPrice: 95000, taxRate: 10 },
    ],
  }),
  buildDocument({
    id: "doc-4",
    docType: "INVOICE",
    docNumber: "INV-202612-0015",
    title: "大宮モデルハウス ソーラーカーポート設置",
    clientId: "cli-3",
    clientName: "みらいソーラー設備株式会社",
    issueDate: "2026-12-01",
    dueDate: "2026-12-25",
    status: "PAID",
    paidAmount: 1320000,
    sourceDocNumber: "EST-202611-0038",
    notes: "12月1日に入金確認済み。",
    items: [
      { id: "i-8", name: "ソーラーカーポート（2台用）本体・施工", quantity: 1, unit: "式", unitPrice: 980000, costUnitPrice: 650000, taxRate: 10 },
      { id: "i-9", name: "EV充電用200Vコンセント増設", quantity: 2, unit: "箇所", unitPrice: 110000, costUnitPrice: 62000, taxRate: 10 },
    ],
  }),
  buildDocument({
    id: "doc-5",
    docType: "INVOICE",
    docNumber: "INV-202612-0016",
    title: "柏市 分譲住宅 エコキュート交換工事（3棟分）",
    clientId: "cli-5",
    clientName: "株式会社ぽかぽかリフォーム",
    issueDate: "2026-12-01",
    dueDate: "2026-12-31",
    status: "PARTIAL",
    paidAmount: 330000,
    notes: "第1回分割入金 ¥330,000 確認済み。",
    items: [
      { id: "i-10", name: "エコキュート 370L フルオート給湯器", quantity: 3, unit: "台", unitPrice: 165000, costUnitPrice: 112000, taxRate: 10 },
      { id: "i-11", name: "既存撤去・配管切替工事", quantity: 3, unit: "棟", unitPrice: 35000, costUnitPrice: 20000, taxRate: 10 },
    ],
  }),
  // ===== 見積パターン比較サンプル（同一案件のA案・B案・C案） =====
  buildDocument({
    id: "doc-6a",
    docType: "ESTIMATE",
    docNumber: "EST-202612-0045-A",
    title: "杉並区 新築戸建 太陽光導入（A案：ベーシック）",
    clientId: "cli-1",
    clientName: "株式会社ひなた工務店",
    issueDate: "2026-12-01",
    dueDate: "2026-12-20",
    status: "ISSUED",
    paidAmount: 0,
    estimateGroupId: "grp-suginami",
    projectName: "杉並区 新築戸建 太陽光・蓄電池ご提案",
    patternLabel: "A案：太陽光ベーシック",
    notes: "お見積り有効期限は発行日より20日間です。",
    items: [
      { id: "i-6a-1", name: "高効率太陽光モジュール 420W", quantity: 14, unit: "枚", unitPrice: 31000, costUnitPrice: 20500, taxRate: 10 },
      { id: "i-6a-2", name: "屋根架台・防水施工一式", quantity: 1, unit: "式", unitPrice: 146000, costUnitPrice: 88000, taxRate: 10 },
      { id: "i-6a-3", name: "設計・電力申請手続き一式", quantity: 1, unit: "式", unitPrice: 60000, costUnitPrice: 22000, taxRate: 10 },
    ],
  }),
  buildDocument({
    id: "doc-6b",
    docType: "ESTIMATE",
    docNumber: "EST-202612-0045-B",
    title: "杉並区 新築戸建 太陽光＋蓄電池（B案：おすすめ）",
    clientId: "cli-1",
    clientName: "株式会社ひなた工務店",
    issueDate: "2026-12-01",
    dueDate: "2026-12-20",
    status: "ISSUED",
    paidAmount: 0,
    estimateGroupId: "grp-suginami",
    projectName: "杉並区 新築戸建 太陽光・蓄電池ご提案",
    patternLabel: "B案：蓄電池セット（おすすめ）",
    notes: "同時施工によるセット割引を適用しています。",
    items: [
      { id: "i-6b-1", name: "高効率太陽光モジュール 420W", quantity: 16, unit: "枚", unitPrice: 30000, costUnitPrice: 20000, taxRate: 10 },
      { id: "i-6b-2", name: "屋根架台・防水施工一式", quantity: 1, unit: "式", unitPrice: 146000, costUnitPrice: 88000, taxRate: 10 },
      { id: "i-6b-3", name: "家庭用リチウム蓄電池 9.8kWh 本体", quantity: 1, unit: "台", unitPrice: 660000, costUnitPrice: 440000, taxRate: 10 },
      { id: "i-6b-4", name: "蓄電池 基礎・電気連系工事", quantity: 1, unit: "式", unitPrice: 150000, costUnitPrice: 78000, taxRate: 10 },
      { id: "i-6b-5", name: "設計・電力申請手続き一式", quantity: 1, unit: "式", unitPrice: 60000, costUnitPrice: 22000, taxRate: 10 },
    ],
  }),
  buildDocument({
    id: "doc-6c",
    docType: "ESTIMATE",
    docNumber: "EST-202612-0045-C",
    title: "杉並区 新築戸建 ZEHフルパッケージ（C案：EV充電込）",
    clientId: "cli-1",
    clientName: "株式会社ひなた工務店",
    issueDate: "2026-12-01",
    dueDate: "2026-12-20",
    status: "ISSUED",
    paidAmount: 0,
    estimateGroupId: "grp-suginami",
    projectName: "杉並区 新築戸建 太陽光・蓄電池ご提案",
    patternLabel: "C案：ZEHフル＋EV充電",
    notes: "HEMS連携およびEV200V充電設備を含むフル仕様プランです。",
    items: [
      { id: "i-6c-1", name: "高効率太陽光モジュール 420W", quantity: 18, unit: "枚", unitPrice: 29500, costUnitPrice: 19800, taxRate: 10 },
      { id: "i-6c-2", name: "屋根架台・防水施工一式", quantity: 1, unit: "式", unitPrice: 156000, costUnitPrice: 92000, taxRate: 10 },
      { id: "i-6c-3", name: "家庭用リチウム蓄電池 9.8kWh 本体", quantity: 1, unit: "台", unitPrice: 650000, costUnitPrice: 440000, taxRate: 10 },
      { id: "i-6c-4", name: "蓄電池 基礎・電気連系工事", quantity: 1, unit: "式", unitPrice: 150000, costUnitPrice: 78000, taxRate: 10 },
      { id: "i-6c-5", name: "EV充電用200Vコンセント増設", quantity: 1, unit: "箇所", unitPrice: 110000, costUnitPrice: 58000, taxRate: 10 },
      { id: "i-6c-6", name: "HEMSエネルギーモニター導入・初期設定", quantity: 1, unit: "式", unitPrice: 84000, costUnitPrice: 46000, taxRate: 10 },
      { id: "i-6c-7", name: "同時施工特別お値引き", quantity: 1, unit: "式", unitPrice: -50000, costUnitPrice: 0, taxRate: 10 },
    ],
  }),
  buildDocument({
    id: "doc-7",
    docType: "RECEIPT",
    docNumber: "RCP-202612-0008",
    title: "大宮モデルハウス ソーラーカーポート設置 代金領収",
    clientId: "cli-3",
    clientName: "みらいソーラー設備株式会社",
    issueDate: "2026-12-01",
    dueDate: "2026-12-01",
    status: "PAID",
    paidAmount: 1320000,
    sourceDocNumber: "INV-202612-0015",
    notes: "但し、上記工事代金として正に領収いたしました（銀行振込）。",
    items: [
      { id: "i-15", name: "ソーラーカーポート（2台用）本体・施工", quantity: 1, unit: "式", unitPrice: 980000, costUnitPrice: 650000, taxRate: 10 },
      { id: "i-16", name: "EV充電用200Vコンセント増設", quantity: 2, unit: "箇所", unitPrice: 110000, costUnitPrice: 62000, taxRate: 10 },
    ],
  }),
];

/** 銀行CSV取込後の自動照合候補テストデータ */
export const INITIAL_BANK_CANDIDATES: BankCsvCandidate[] = [
  {
    id: "bank-1",
    transactionDate: "2026-12-01",
    payerNameRaw: "カ）ヒナタコウムテン",
    amount: 660000,
    matchedClientId: "cli-1",
    matchedClientName: "株式会社ひなた工務店",
    suggestedInvoiceId: "doc-1",
    suggestedInvoiceNumber: "INV-202612-0014",
    suggestedInvoiceUnpaid: 660000,
    confidence: "HIGH",
    matchType: "EXACT",
    status: "PENDING",
    dedupHash: "sha256:20261201-660000-hinata-001",
  },
  {
    id: "bank-2",
    transactionDate: "2026-12-01",
    payerNameRaw: "ヤマダ ハナコ",
    amount: 385000,
    matchedClientId: "cli-4",
    matchedClientName: "山田 太郎 様",
    suggestedInvoiceId: "doc-3",
    suggestedInvoiceNumber: "INV-202611-0011",
    suggestedInvoiceUnpaid: 385000,
    confidence: "HIGH",
    matchType: "EXACT",
    status: "PENDING",
    dedupHash: "sha256:20261201-385000-yamada-002",
  },
  {
    id: "bank-3",
    transactionDate: "2026-11-30",
    payerNameRaw: "カ）ポカポカリフォーム",
    amount: 330000,
    matchedClientId: "cli-5",
    matchedClientName: "株式会社ぽかぽかリフォーム",
    suggestedInvoiceId: "doc-5",
    suggestedInvoiceNumber: "INV-202612-0016",
    suggestedInvoiceUnpaid: 330000,
    confidence: "MEDIUM",
    matchType: "PARTIAL",
    status: "PENDING",
    dedupHash: "sha256:20261130-330000-pokapoka-003",
  },
];

/** 過去6ヶ月の月別入金推移データ */
export const MONTHLY_TREND_DATA: MonthlyTrendPoint[] = [
  { month: "7月", billed: 2150000, paid: 2150000 },
  { month: "8月", billed: 2680000, paid: 2420000 },
  { month: "9月", billed: 2450000, paid: 2580000 },
  { month: "10月", billed: 3120000, paid: 2890000 },
  { month: "11月", billed: 2940000, paid: 2610000 },
  { month: "12月", billed: 2640000, paid: 1650000 },
];

/** 商品・工事項目マスタ（売価＋標準仕入原価付き） */
export const INITIAL_ITEM_MASTERS: ItemMaster[] = [
  { id: "m-1", code: "SOL-PV420", name: "高効率太陽光モジュール 420W", category: "太陽光機器", unit: "枚", unitPrice: 32000, costUnitPrice: 20500, taxRate: 10 },
  { id: "m-2", code: "SOL-BAT98", name: "家庭用リチウム蓄電池 9.8kWh 本体", category: "蓄電池", unit: "台", unitPrice: 680000, costUnitPrice: 440000, taxRate: 10 },
  { id: "m-3", code: "SOL-ROOF", name: "屋根架台・防水施工一式", category: "施工工事", unit: "式", unitPrice: 146000, costUnitPrice: 88000, taxRate: 10 },
  { id: "m-4", code: "SOL-ECO370", name: "エコキュート 370L フルオート給湯器", category: "省エネ設備", unit: "台", unitPrice: 165000, costUnitPrice: 112000, taxRate: 10 },
  { id: "m-5", code: "SOL-EV200", name: "EV充電用200Vコンセント増設", category: "電気工事", unit: "箇所", unitPrice: 110000, costUnitPrice: 58000, taxRate: 10 },
  { id: "m-6", code: "SOL-HEMS", name: "HEMSエネルギーモニター導入・初期設定", category: "省エネ設備", unit: "式", unitPrice: 84000, costUnitPrice: 46000, taxRate: 10 },
  { id: "m-7", code: "SOL-APP", name: "設計・電力申請手続き一式", category: "申請・諸経費", unit: "式", unitPrice: 60000, costUnitPrice: 22000, taxRate: 10 },
];
