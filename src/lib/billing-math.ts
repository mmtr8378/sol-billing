/**
 * Sol Billing — 金額・粗利計算コアエンジン（整数円ベース）
 *
 * 設計原則:
 * 1. 浮動小数点誤差を排除するため、すべての金額・原価・粗利を整数（円）で扱う。
 * 2. 数量は小数（例: 1.5 人工、12.25 ㎡）を許容するため、1000倍整数（milli）で厳密演算する。
 * 3. インボイス制度（適格請求書等保存方式）に準拠し、
 *    税率ごと（10% / 8% / 非課税0%）の対価の合計に対して、1書類につき税率ごとに1回のみ端数処理を行う。
 * 4. 粗利額 = 税抜売上合計 − 税抜原価合計、粗利率 = 粗利額 ÷ 税抜売上合計 × 100（小数第1位四捨五入）。
 */

export type TaxRate = 10 | 8 | 0;
export type RoundingMode = "FLOOR" | "ROUND" | "CEIL";

export interface BillingLineInput {
  /** 数量（小数第3位まで対応。例: 1.5 -> 1500 milli） */
  quantity: number;
  /** 売価単価（整数・円・税抜） */
  unitPrice: number;
  /** 仕入原価単価（整数・円・税抜・社内管理用・省略時は0） */
  costUnitPrice?: number;
  /** 消費税率（10 / 8 / 0） */
  taxRate: TaxRate;
}

export interface TaxBucketSummary {
  taxRate: TaxRate;
  subtotal: number;
  taxAmount: number;
  totalWithTax: number;
}

export interface DocumentCalculationResult {
  lineAmounts: number[];
  lineCostAmounts: number[];
  lineGrossProfits: number[];
  subtotal10: number;
  tax10: number;
  subtotal8: number;
  tax8: number;
  subtotalExempt: number;
  totalSubtotal: number;
  totalTax: number;
  totalAmount: number;
  /** 税抜仕入原価合計（社内用） */
  totalCost: number;
  /** 粗利額（税抜売上 − 税抜原価・社内用） */
  grossProfit: number;
  /** 粗利率（%、小数第1位まで。売上0円以下の場合は0） */
  grossMarginRate: number;
  buckets: TaxBucketSummary[];
}

/**
 * 整数除算での厳密な端数処理 (numerator / denominator)
 * denominator > 0 を前提とし、負の値（値引き明細）にも対応する。
 */
export function integerDivideWithRounding(
  numerator: number,
  denominator: number,
  mode: RoundingMode
): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
    throw new Error("金額計算には安全な整数（Safe Integer）のみ使用できます。");
  }
  if (denominator <= 0) {
    throw new Error("除数は正の整数である必要があります。");
  }

  const sign = numerator < 0 ? -1 : 1;
  const absNum = Math.abs(numerator);
  const quotient = Math.trunc(absNum / denominator);
  const remainder = absNum % denominator;

  if (remainder === 0) {
    return sign * quotient;
  }

  switch (mode) {
    case "FLOOR":
      return sign * quotient;
    case "CEIL":
      return sign * (quotient + 1);
    case "ROUND":
      return sign * (remainder * 2 >= denominator ? quotient + 1 : quotient);
  }
}

/**
 * 小数数量を 1000 倍整数（milli）へ安全に変換する
 */
export function toQuantityMilli(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    throw new Error("数量が不正です。");
  }
  return Math.round(quantity * 1000);
}

/**
 * 明細1行の税抜金額（整数・円）を計算する
 */
export function calculateLineAmount(
  quantity: number,
  unitPrice: number,
  roundingMode: RoundingMode = "FLOOR"
): number {
  if (!Number.isSafeInteger(unitPrice)) {
    throw new Error("単価は整数（円）で指定してください。");
  }
  const qtyMilli = toQuantityMilli(quantity);
  return integerDivideWithRounding(qtyMilli * unitPrice, 1000, roundingMode);
}

/**
 * 粗利率（%、小数第1位四捨五入）を整数演算ベースで算出する
 */
export function calculateGrossMarginRate(
  revenueSubtotal: number,
  grossProfit: number
): number {
  if (revenueSubtotal <= 0) {
    return 0;
  }
  const tenths = integerDivideWithRounding(
    grossProfit * 1000,
    revenueSubtotal,
    "ROUND"
  );
  return tenths / 10;
}

/**
 * 書類全体の金額内訳・粗利内訳をインボイス制度準拠（税率ごとに1回端数処理）で算出する
 */
export function calculateDocumentTotals(
  items: BillingLineInput[],
  roundingMode: RoundingMode = "FLOOR"
): DocumentCalculationResult {
  const lineAmounts: number[] = [];
  const lineCostAmounts: number[] = [];
  const lineGrossProfits: number[] = [];
  let subtotal10 = 0;
  let subtotal8 = 0;
  let subtotalExempt = 0;
  let totalCost = 0;

  for (const item of items) {
    const amount = calculateLineAmount(item.quantity, item.unitPrice, roundingMode);
    const costUnit = item.costUnitPrice ?? 0;
    const costAmount = calculateLineAmount(item.quantity, costUnit, roundingMode);

    lineAmounts.push(amount);
    lineCostAmounts.push(costAmount);
    lineGrossProfits.push(amount - costAmount);
    totalCost += costAmount;

    if (item.taxRate === 10) {
      subtotal10 += amount;
    } else if (item.taxRate === 8) {
      subtotal8 += amount;
    } else {
      subtotalExempt += amount;
    }
  }

  const tax10 = integerDivideWithRounding(subtotal10 * 10, 100, roundingMode);
  const tax8 = integerDivideWithRounding(subtotal8 * 8, 100, roundingMode);

  const totalSubtotal = subtotal10 + subtotal8 + subtotalExempt;
  const totalTax = tax10 + tax8;
  const totalAmount = totalSubtotal + totalTax;
  const grossProfit = totalSubtotal - totalCost;
  const grossMarginRate = calculateGrossMarginRate(totalSubtotal, grossProfit);

  const buckets: TaxBucketSummary[] = [];
  if (subtotal10 !== 0) {
    buckets.push({
      taxRate: 10,
      subtotal: subtotal10,
      taxAmount: tax10,
      totalWithTax: subtotal10 + tax10,
    });
  }
  if (subtotal8 !== 0) {
    buckets.push({
      taxRate: 8,
      subtotal: subtotal8,
      taxAmount: tax8,
      totalWithTax: subtotal8 + tax8,
    });
  }
  if (subtotalExempt !== 0) {
    buckets.push({
      taxRate: 0,
      subtotal: subtotalExempt,
      taxAmount: 0,
      totalWithTax: subtotalExempt,
    });
  }

  return {
    lineAmounts,
    lineCostAmounts,
    lineGrossProfits,
    subtotal10,
    tax10,
    subtotal8,
    tax8,
    subtotalExempt,
    totalSubtotal,
    totalTax,
    totalAmount,
    totalCost,
    grossProfit,
    grossMarginRate,
    buckets,
  };
}

/**
 * 未入金残額を厳密計算（0未満にならないよう検証）
 */
export function calculateUnpaidBalance(
  invoiceTotal: number,
  allocatedPayments: number[]
): { paidAmount: number; unpaidAmount: number; isOverpaid: boolean } {
  const paidAmount = allocatedPayments.reduce((sum, p) => {
    if (!Number.isSafeInteger(p) || p < 0) {
      throw new Error("入金額は0以上の整数である必要があります。");
    }
    return sum + p;
  }, 0);

  const diff = invoiceTotal - paidAmount;
  return {
    paidAmount,
    unpaidAmount: Math.max(0, diff),
    isOverpaid: diff < 0,
  };
}
