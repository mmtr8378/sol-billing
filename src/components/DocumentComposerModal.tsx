"use client";

import React, { useMemo, useState } from "react";
import {
  Calculator,
  CopyPlus,
  EyeOff,
  FilePlus2,
  PackagePlus,
  Percent,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  calculateDocumentTotals,
  calculateGrossMarginRate,
  type TaxRate,
} from "@/lib/billing-math";
import {
  buildDocument,
  formatYen,
  INITIAL_ITEM_MASTERS,
  MOCK_COMPANY,
  type BillingDocument,
  type Client,
  type DocType,
  type DocumentLine,
  type ItemMaster,
} from "@/lib/mock-data";

export interface ComposerSeed {
  mode: "create" | "edit" | "duplicate-pattern";
  docType?: DocType;
  baseDocument?: BillingDocument;
  existingGroups: { groupId: string; projectName: string; clientId: string; clientName: string }[];
}

interface DocumentComposerModalProps {
  seed: ComposerSeed | null;
  clients: Client[];
  nextDocNumber: (docType: DocType, patternSuffix?: string) => string;
  onClose: () => void;
  onSave: (doc: BillingDocument, isEdit: boolean, openNextPattern?: boolean) => void;
}

const PATTERN_LETTERS = ["A", "B", "C", "D", "E", "F"];

function makeEmptyLine(index: number): DocumentLine {
  return {
    id: `line-${Date.now()}-${index}`,
    name: "",
    quantity: 1,
    unit: "式",
    unitPrice: 0,
    costUnitPrice: 0,
    taxRate: 10,
  };
}

function getMarginTone(rate: number) {
  if (rate >= 30) {
    return {
      label: "高粗利・良好",
      badge: "bg-[#E6FAF2] text-[#059669]",
      bar: "from-[#34D399] to-[#10B981]",
      text: "text-[#059669]",
    };
  }
  if (rate >= 20) {
    return {
      label: "標準レンジ",
      badge: "bg-[#FFF5CC] text-[#B45309]",
      bar: "from-[#FFD23F] to-[#FF7A2F]",
      text: "text-[#D97706]",
    };
  }
  return {
    label: "粗利低め・要確認",
    badge: "bg-[#FEE2E2] text-[#DC2626]",
    bar: "from-[#FB7185] to-[#EF4444]",
    text: "text-[#DC2626]",
  };
}

export function DocumentComposerModal({
  seed,
  clients,
  nextDocNumber,
  onClose,
  onSave,
}: DocumentComposerModalProps) {
  const base = seed?.baseDocument;
  const isEdit = seed?.mode === "edit" && Boolean(base);
  const isPatternCopy = seed?.mode === "duplicate-pattern" && Boolean(base);

  const [docType, setDocType] = useState<DocType>(
    base?.docType ?? seed?.docType ?? "ESTIMATE"
  );
  const [clientId, setClientId] = useState<string>(
    base?.clientId ?? clients[0]?.id ?? "custom"
  );
  const [customClientName, setCustomClientName] = useState<string>(
    base && !clients.some((c) => c.id === base.clientId) ? base.clientName : ""
  );
  const [projectName, setProjectName] = useState<string>(
    base?.projectName ?? base?.title ?? ""
  );
  const [estimateGroupId, setEstimateGroupId] = useState<string>(
    base?.estimateGroupId ?? `grp-${Date.now()}`
  );
  const [patternLabel, setPatternLabel] = useState<string>(() => {
    if (isEdit) return base?.patternLabel ?? "A案：標準プラン";
    if (isPatternCopy) {
      const current = base?.patternLabel ?? "";
      const nextLetter =
        PATTERN_LETTERS.find((l) => !current.startsWith(`${l}案`)) ?? "B";
      return `${nextLetter}案：比較プラン`;
    }
    return "A案：標準プラン";
  });
  const [title, setTitle] = useState<string>(() => {
    if (isEdit && base) return base.title;
    if (isPatternCopy && base) return `${base.projectName ?? base.title}（別案）`;
    return "";
  });
  const [issueDate, setIssueDate] = useState<string>(
    base?.issueDate ?? "2026-12-01"
  );
  const [dueDate, setDueDate] = useState<string>(base?.dueDate ?? "2026-12-20");
  const [notes, setNotes] = useState<string>(
    base?.notes ?? "お見積り有効期限は発行日より20日間です。"
  );
  const [items, setItems] = useState<DocumentLine[]>(() => {
    if (base && base.items.length > 0) {
      return base.items.map((item, idx) => ({
        ...item,
        id: isEdit ? item.id : `copy-${Date.now()}-${idx}`,
      }));
    }
    return [makeEmptyLine(0)];
  });

  const totals = useMemo(
    () => calculateDocumentTotals(items, MOCK_COMPANY.taxRoundingMode),
    [items]
  );

  if (!seed) return null;

  const marginTone = getMarginTone(totals.grossMarginRate);
  const selectedClient = clients.find((c) => c.id === clientId);
  const resolvedClientName =
    clientId === "custom"
      ? customClientName.trim() || "新規お客様"
      : selectedClient?.name ?? "新規お客様";

  const updateLine = (
    id: string,
    patch: Partial<DocumentLine>
  ) => {
    setItems((prev) =>
      prev.map((line) => (line.id === id ? { ...line, ...patch } : line))
    );
  };

  const addMasterItem = (master: ItemMaster) => {
    const newLine: DocumentLine = {
      id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: master.name,
      quantity: 1,
      unit: master.unit,
      unitPrice: master.unitPrice,
      costUnitPrice: master.costUnitPrice,
      taxRate: master.taxRate,
    };
    setItems((prev) => {
      // 最初の空行しかなければ置き換える
      if (prev.length === 1 && !prev[0].name.trim() && prev[0].unitPrice === 0) {
        return [newLine];
      }
      return [...prev, newLine];
    });
  };

  const addDiscountLine = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `disc-${Date.now()}`,
        name: "セット特別お値引き",
        quantity: 1,
        unit: "式",
        unitPrice: -30000,
        costUnitPrice: 0,
        taxRate: 10,
      },
    ]);
  };

  const removeLine = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  };

  const handleSubmit = (openNextPattern = false) => {
    const validItems = items.filter((i) => i.name.trim().length > 0);
    if (validItems.length === 0) {
      alert("明細を1行以上入力してください。");
      return;
    }

    const cleanProjectName =
      projectName.trim() || title.trim() || `${resolvedClientName} 案件`;
    const cleanTitle =
      title.trim() ||
      (docType === "ESTIMATE" && patternLabel.trim()
        ? `${cleanProjectName}（${patternLabel.trim()}）`
        : cleanProjectName);

    const docNumber =
      isEdit && base
        ? base.docNumber
        : nextDocNumber(
            docType,
            docType === "ESTIMATE"
              ? patternLabel.trim().slice(0, 1).toUpperCase()
              : undefined
          );

    const saved = buildDocument({
      id: isEdit && base ? base.id : `doc-${Date.now()}`,
      docType,
      docNumber,
      title: cleanTitle,
      clientId: clientId === "custom" ? `cli-custom-${Date.now()}` : clientId,
      clientName: resolvedClientName,
      issueDate,
      dueDate,
      status:
        isEdit && base
          ? base.status
          : docType === "ESTIMATE"
            ? "ISSUED"
            : "SENT",
      paidAmount: isEdit && base ? base.paidAmount : 0,
      sourceDocNumber: isEdit && base ? base.sourceDocNumber : undefined,
      notes: notes.trim() || undefined,
      estimateGroupId:
        docType === "ESTIMATE" ? estimateGroupId : undefined,
      projectName:
        docType === "ESTIMATE" ? cleanProjectName : undefined,
      patternLabel:
        docType === "ESTIMATE"
          ? patternLabel.trim() || "A案：標準プラン"
          : undefined,
      isAdopted: isEdit && base ? base.isAdopted : false,
      items: validItems,
    });

    onSave(saved, isEdit, openNextPattern);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D221C]/55 p-3 backdrop-blur-xs sm:p-5">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-[#FFFBF6] shadow-2xl">
        {/* ヘッダー */}
        <div className="flex items-center justify-between border-b border-orange-100 bg-white px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFD23F] to-[#FF7A2F] text-white shadow-sm">
              <FilePlus2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#2D221C]">
                {isEdit
                  ? "書類を編集"
                  : isPatternCopy
                    ? "比較用の別パターンを作成"
                    : "0から見積書・請求書を作成"}
              </h2>
              <p className="text-xs font-medium text-[#8A7568]">
                原価を入れるとリアルタイムで粗利額・粗利率を自動計算します
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl p-2 text-[#7C6A5E] hover:bg-orange-100"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 入力フォーム本体 */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-7">
          {/* 基本情報カード */}
          <div className="sol-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {(
                  [
                    { id: "ESTIMATE", label: "見積書（パターン比較・粗利対応）" },
                    { id: "INVOICE", label: "請求書" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={isEdit}
                    onClick={() => setDocType(t.id)}
                    className={`cursor-pointer rounded-2xl px-4 py-2 text-xs font-extrabold transition ${
                      docType === t.id
                        ? "bg-[#FF7A2F] text-white shadow-sm"
                        : "bg-[#FFF5EA] text-[#7C6A5E] hover:bg-[#FFE6CC]"
                    } disabled:cursor-not-allowed disabled:opacity-70`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {docType === "ESTIMATE" && seed.existingGroups.length > 0 && !isEdit && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-[#8A7568]">既存案件に追加:</span>
                  <select
                    value={
                      seed.existingGroups.some((g) => g.groupId === estimateGroupId)
                        ? estimateGroupId
                        : ""
                    }
                    onChange={(e) => {
                      const found = seed.existingGroups.find(
                        (g) => g.groupId === e.target.value
                      );
                      if (found) {
                        setEstimateGroupId(found.groupId);
                        setProjectName(found.projectName);
                        if (clients.some((c) => c.id === found.clientId)) {
                          setClientId(found.clientId);
                        }
                      } else {
                        setEstimateGroupId(`grp-${Date.now()}`);
                      }
                    }}
                    className="rounded-xl border border-[#F0D9C4] bg-[#FFFBF6] px-2.5 py-1.5 text-xs font-bold text-[#2D221C] outline-none focus:border-[#FF7A2F]"
                  >
                    <option value="">＋ 新規案件として作成</option>
                    {seed.existingGroups.map((g) => (
                      <option key={g.groupId} value={g.groupId}>
                        {g.projectName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {/* 取引先 */}
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#7C6A5E]">
                  お客様・取引先
                </label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full rounded-2xl border border-[#F0D9C4] bg-[#FFFBF6] px-3.5 py-2.5 text-sm font-bold text-[#2D221C] outline-none focus:border-[#FF7A2F] focus:bg-white"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="custom">＋ 新しいお客様名を手入力する</option>
                </select>
                {clientId === "custom" && (
                  <input
                    type="text"
                    value={customClientName}
                    onChange={(e) => setCustomClientName(e.target.value)}
                    placeholder="例：鈴木 一郎 様 / ○○建設株式会社"
                    className="mt-2 w-full rounded-2xl border border-[#FFBD80] bg-white px-3.5 py-2 text-sm font-bold text-[#2D221C] outline-none focus:border-[#FF7A2F]"
                  />
                )}
              </div>

              {/* 案件グループ名（見積書時） */}
              {docType === "ESTIMATE" && (
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#7C6A5E]">
                    案件グループ名（比較時にまとめる名前）
                  </label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="例：世田谷区 新築戸建 太陽光ご提案"
                    className="w-full rounded-2xl border border-[#F0D9C4] bg-[#FFFBF6] px-3.5 py-2.5 text-sm font-bold text-[#2D221C] outline-none focus:border-[#FF7A2F] focus:bg-white"
                  />
                </div>
              )}

              {/* パターン名（見積書時） */}
              {docType === "ESTIMATE" && (
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#7C6A5E]">
                    パターン名
                  </label>
                  <input
                    type="text"
                    value={patternLabel}
                    onChange={(e) => setPatternLabel(e.target.value)}
                    placeholder="例：A案：標準プラン / B案：蓄電池付"
                    className="w-full rounded-2xl border border-[#F0D9C4] bg-[#FFFBF6] px-3.5 py-2.5 text-sm font-bold text-[#2D221C] outline-none focus:border-[#FF7A2F] focus:bg-white"
                  />
                </div>
              )}

              {/* 書類件名 */}
              <div className={docType === "ESTIMATE" ? "md:col-span-2" : "md:col-span-2"}>
                <label className="mb-1 block text-xs font-extrabold text-[#7C6A5E]">
                  書類に表示する件名
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="空欄の場合は「案件グループ名（パターン名）」が自動で入ります"
                  className="w-full rounded-2xl border border-[#F0D9C4] bg-[#FFFBF6] px-3.5 py-2.5 text-sm font-bold text-[#2D221C] outline-none focus:border-[#FF7A2F] focus:bg-white"
                />
              </div>

              {/* 発行日・期限 */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#7C6A5E]">
                    発行日
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full rounded-2xl border border-[#F0D9C4] bg-[#FFFBF6] px-3 py-2.5 text-xs font-bold text-[#2D221C] outline-none focus:border-[#FF7A2F] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#7C6A5E]">
                    {docType === "ESTIMATE" ? "有効期限" : "支払期限"}
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-2xl border border-[#F0D9C4] bg-[#FFFBF6] px-3 py-2.5 text-xs font-bold text-[#2D221C] outline-none focus:border-[#FF7A2F] focus:bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* マスタからワンクリック追加 */}
          <div className="rounded-3xl border border-[#FFE1BF] bg-[#FFF8EE] p-4">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold text-[#B85418]">
              <PackagePlus className="h-4 w-4 text-[#FF7A2F]" />
              商品・工事マスタからワンクリック追加（売価＋標準仕入原価を自動セット）
            </div>
            <div className="flex flex-wrap gap-2">
              {INITIAL_ITEM_MASTERS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => addMasterItem(m)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-[#FFD7B0] bg-white px-3 py-1.5 text-xs font-bold text-[#2D221C] shadow-2xs transition hover:-translate-y-0.5 hover:border-[#FF7A2F] hover:text-[#E85D0E]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#FF7A2F]" />
                  <span>{m.name}</span>
                  <span className="text-[10px] text-[#8A7568] tabular-nums">
                    ({formatYen(m.unitPrice)})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* 明細テーブル（売価＋社内原価＋行粗利） */}
          <div className="sol-card rounded-3xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-[#FF7A2F]" />
                <h3 className="text-sm font-extrabold text-[#2D221C]">
                  見積・請求明細（税抜単価 / 社内仕入原価）
                </h3>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addDiscountLine}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#FFF5CC] px-3 py-1.5 text-xs font-extrabold text-[#B45309] hover:bg-[#FFEAA3]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  お値引き行を追加
                </button>
                <button
                  type="button"
                  onClick={() => setItems((prev) => [...prev, makeEmptyLine(prev.length)])}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#FFF0E2] px-3 py-1.5 text-xs font-extrabold text-[#E85D0E] hover:bg-[#FFE0C2]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  自由入力行を追加
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-orange-100 text-[#8A7568]">
                    <th className="pb-2 pr-2 font-extrabold">品目・工事内容</th>
                    <th className="w-20 pb-2 pr-2 text-right font-extrabold">数量</th>
                    <th className="w-16 pb-2 pr-2 font-extrabold">単位</th>
                    <th className="w-28 pb-2 pr-2 text-right font-extrabold">売価単価(税抜)</th>
                    <th className="w-28 pb-2 pr-2 text-right font-extrabold text-[#B45309]">
                      仕入原価(社内)
                    </th>
                    <th className="w-20 pb-2 pr-2 text-center font-extrabold">税率</th>
                    <th className="w-32 pb-2 pr-2 text-right font-extrabold">売上 / 行粗利</th>
                    <th className="w-9 pb-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-orange-50">
                  {items.map((line, idx) => {
                    const lineRev = totals.lineAmounts[idx] ?? 0;
                    const lineProfit = totals.lineGrossProfits[idx] ?? 0;
                    const lineMargin = calculateGrossMarginRate(lineRev, lineProfit);

                    return (
                      <tr key={line.id} className="align-middle">
                        <td className="py-2 pr-2">
                          <input
                            type="text"
                            value={line.name}
                            onChange={(e) => updateLine(line.id, { name: e.target.value })}
                            placeholder="例：太陽光パネル設置工事"
                            className="w-full rounded-xl border border-[#EFE0D0] bg-[#FFFDF9] px-3 py-2 text-xs font-bold text-[#2D221C] outline-none focus:border-[#FF7A2F] focus:bg-white"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <input
                            type="number"
                            step="0.5"
                            value={line.quantity}
                            onChange={(e) =>
                              updateLine(line.id, {
                                quantity: Number.isFinite(Number(e.target.value))
                                  ? Number(e.target.value)
                                  : 0,
                              })
                            }
                            className="w-full rounded-xl border border-[#EFE0D0] bg-[#FFFDF9] px-2.5 py-2 text-right text-xs font-bold tabular-nums outline-none focus:border-[#FF7A2F] focus:bg-white"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <input
                            type="text"
                            value={line.unit}
                            onChange={(e) => updateLine(line.id, { unit: e.target.value })}
                            className="w-full rounded-xl border border-[#EFE0D0] bg-[#FFFDF9] px-2 py-2 text-center text-xs font-bold outline-none focus:border-[#FF7A2F] focus:bg-white"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <input
                            type="number"
                            step="1000"
                            value={line.unitPrice}
                            onChange={(e) =>
                              updateLine(line.id, {
                                unitPrice: Math.trunc(Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded-xl border border-[#EFE0D0] bg-[#FFFDF9] px-2.5 py-2 text-right text-xs font-bold tabular-nums outline-none focus:border-[#FF7A2F] focus:bg-white"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <input
                            type="number"
                            step="1000"
                            value={line.costUnitPrice}
                            onChange={(e) =>
                              updateLine(line.id, {
                                costUnitPrice: Math.max(
                                  0,
                                  Math.trunc(Number(e.target.value) || 0)
                                ),
                              })
                            }
                            className="w-full rounded-xl border border-[#FDE2A8] bg-[#FFFDF2] px-2.5 py-2 text-right text-xs font-bold text-[#9A5200] tabular-nums outline-none focus:border-[#F59E0B] focus:bg-white"
                          />
                        </td>
                        <td className="py-2 pr-2">
                          <select
                            value={line.taxRate}
                            onChange={(e) =>
                              updateLine(line.id, {
                                taxRate: Number(e.target.value) as TaxRate,
                              })
                            }
                            className="w-full rounded-xl border border-[#EFE0D0] bg-[#FFFDF9] px-1.5 py-2 text-center text-xs font-bold outline-none focus:border-[#FF7A2F]"
                          >
                            <option value={10}>10%</option>
                            <option value={8}>8%</option>
                            <option value={0}>非課税</option>
                          </select>
                        </td>
                        <td className="py-2 pr-2 text-right tabular-nums">
                          <p className="font-extrabold text-[#2D221C]">
                            {formatYen(lineRev)}
                          </p>
                          <p
                            className={`text-[10px] font-bold ${
                              lineProfit >= 0 ? "text-[#059669]" : "text-[#DC2626]"
                            }`}
                          >
                            粗利 {formatYen(lineProfit)}
                            {lineRev > 0 ? ` (${lineMargin.toFixed(1)}%)` : ""}
                          </p>
                        </td>
                        <td className="py-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeLine(line.id)}
                            disabled={items.length <= 1}
                            className="cursor-pointer rounded-lg p-1.5 text-[#9E8B7E] hover:bg-red-50 hover:text-red-500 disabled:opacity-30"
                            aria-label="行を削除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 備考 */}
            <div className="mt-4">
              <label className="mb-1 block text-xs font-extrabold text-[#7C6A5E]">
                備考（お客様用書類に記載されます）
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-2xl border border-[#F0D9C4] bg-[#FFFBF6] px-3.5 py-2 text-xs font-medium text-[#2D221C] outline-none focus:border-[#FF7A2F] focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* フッター：リアルタイム粗利ダッシュボード＆保存ボタン */}
        <div className="border-t border-orange-100 bg-white px-5 py-4 sm:px-7">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
            {/* 左：お客様提示金額 */}
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 lg:col-span-4">
              <div>
                <p className="text-[11px] font-bold text-[#8A7568]">
                  お客様提示総額（税込）
                </p>
                <p className="text-2xl font-extrabold text-[#2D221C] tabular-nums">
                  {formatYen(totals.totalAmount)}
                </p>
              </div>
              <div className="text-[11px] font-bold text-[#8A7568] tabular-nums">
                <p>税抜小計: {formatYen(totals.totalSubtotal)}</p>
                <p>消費税計: {formatYen(totals.totalTax)}</p>
              </div>
            </div>

            {/* 中央：社内専用 粗利・粗利率メーター */}
            <div className="rounded-2xl border border-[#FFE5C4] bg-[#FFFBF3] px-4 py-2.5 lg:col-span-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#7C6A5E]">
                  <Percent className="h-3.5 w-3.5 text-[#FF7A2F]" />
                  社内粗利シミュレーション
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${marginTone.badge}`}
                >
                  {marginTone.label}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2 tabular-nums">
                <span className="text-xs font-bold text-[#8A7568]">
                  原価 {formatYen(totals.totalCost)} ／ 粗利{" "}
                  <strong className="text-[#2D221C]">
                    {formatYen(totals.grossProfit)}
                  </strong>
                </span>
                <span className={`text-lg font-extrabold ${marginTone.text}`}>
                  {totals.grossMarginRate.toFixed(1)}%
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-orange-100">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${marginTone.bar} transition-all duration-300`}
                  style={{
                    width: `${Math.max(0, Math.min(100, totals.grossMarginRate))}%`,
                  }}
                />
              </div>
              <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-[#9E8B7E]">
                <EyeOff className="h-3 w-3 shrink-0" />
                原価・粗利は社内管理用です。お客様用PDFには印字されません。
              </p>
            </div>

            {/* 右：保存アクション */}
            <div className="flex flex-wrap justify-end gap-2 lg:col-span-4">
              {docType === "ESTIMATE" && (
                <button
                  type="button"
                  onClick={() => handleSubmit(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FFF4E8] px-3.5 py-2.5 text-xs font-extrabold text-[#E85D0E] transition hover:bg-[#FFE3C7]"
                >
                  <CopyPlus className="h-4 w-4" />
                  保存して別パターン作成
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSubmit(false)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#FF7A2F] to-[#FF9B38] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105"
              >
                {isEdit ? <Save className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                {isEdit ? "変更を保存" : "この内容で保存"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
