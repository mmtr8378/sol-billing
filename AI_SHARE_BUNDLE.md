# 合同会社Sol Home 見積・請求・入金管理アプリ — AI共有用フルバンドル
> 生成日時: 2026/12/1 15:22:58
> ※ このファイル1つを他のAI（ChatGPT / Claude / Gemini等）にアップロードまたは貼り付けるだけで、設計方針から全ソースコードまで正確に共有できます。

# 合同会社Sol Home 見積・請求・入金管理 Web アプリ — AI共有・レビュー用ドキュメント

このファイルは、他の AI（ChatGPT / Claude / Gemini 等）に本プロジェクトの全体像・設計意図・現在の実装状況を正確に共有するための引き継ぎ＆レビュー用資料です。

---

## 1. プロジェクト概要・前提条件

- **対象企業**: 合同会社Sol Home（住宅・太陽光発電・蓄電池・省エネ設備・リフォーム事業）
- **目的**: 見積書・請求書・領収書の作成、複数見積パターンの比較＆粗利率管理、銀行CSVによる入金消込、未入金管理、および税理士への月次請求書提出を一元管理する専用 Web アプリ
- **独立性**: 既存の `Sol Core` や他プロジェクトとは **完全に独立したシステム** として開発（将来的に REST API v1 経由で疎結合に連携できる構造を維持）
- **開発フェーズ**: 現在 **Phase 1（UIプロトタイプ＋コア計算/出力ロジック＋テスト）完了**。テストデータは架空データを使用。次は Phase 2（DB永続化）へ進む予定。

---

## 2. 確定済みのデザイン・業務ルール（厳守事項）

1. **ブランド表記・ロゴ**:
   - 画面・ページタイトル・A4帳票のどこにも **「Sol Billing」という文字を入れない**。
   - 会社公式ロゴ（`public/images/solhome_logo.png`）をサイドバー・モバイルヘッダー・A4帳票に使用する。
2. **デザインテイスト**:
   - 明るくポップで親しみやすいデザイン（堅苦しい会計ソフトにしない）。
   - 白基調＋太陽のオレンジ（`#FF7A2F`）・イエロー（`#FFD23F`）、角丸カード、視認性の高いアイコン、PC / タブレット / スマホのレスポンシブ対応、日本語 UI。
3. **金額計算の正確性（最優先）**:
   - 浮動小数点（`float` / `double`）を金額計算に一切使わない。全金額（売価・原価・消費税・粗利・入金・未入金）を **整数（円）** で扱う。
   - 小数数量（例：`1.5 人工`）は 1000 倍整数（milli）で厳密演算。
   - **インボイス制度（適格請求書）準拠**: 税率別（10% / 8%軽減 / 非課税）に対価を合算し、1書類につき税率ごとに 1 回のみ端数処理（デフォルト切り捨て）。
4. **0からの見積作成・複数パターン比較・粗利率管理**:
   - マスタからのワンクリック追加（標準売価＋標準仕入原価を自動セット）、自由入力行、お値引き行に対応。
   - 同一案件で A案・B案・C案 などの複数パターンを横並び比較し、**お客様提示総額・1案目比差額・仕入原価合計・粗利額・粗利率（%）** を比較可能。
   - **重要セキュリティ要件**: 仕入原価・粗利は社内管理専用であり、**お客様用 A4 PDF および税理士提出用 CSV/PDF には絶対に表示・出力しない**。
5. **A4サイズ（210 × 297 mm）での画面表示・PDF印刷**:
   - 見積書・請求書・領収書・税理士提出用月次表紙のすべてを A4縦（画面 `794×1123px`・印刷 `210mm×296.5mm`、`@page { size: A4 portrait; margin: 0; }`）に厳密準拠。
   - 画面プレビューは「1ページ全体表示 / 横幅に合わせる / A4実寸(100%)」の倍率切替に対応。
   - 印刷はトップレベル `.print-portal` から出力し、モーダル枠による途切れや余分な白紙2ページ目を防止。
6. **税理士さんへの月次提出**:
   - 対象月ごとに請求書を集計し、**① 表紙一覧＋請求書原本の一括 A4 PDF（各1ページ）**、**② 月次請求一覧 CSV（UTF-8 BOM付）**、**③ 会計ソフト向け売上仕訳 CSV（弥生/freee/MF向け、税率区分別）** を出力可能。

---

## 3. 技術構成

- **フロントエンド / フレームワーク**: Next.js 15 (App Router) + React 19 + TypeScript
- **スタイリング**: Tailwind CSS v4 + Google Fonts（M PLUS Rounded 1c / Noto Sans JP）
- **グラフ・アイコン**: Recharts + Lucide React
- **テスト**: Node.js v24 標準テストランナー（`node --test`）— 外部バイナリ依存（esbuild 等）を排除し OneDrive 環境下でも安定動作
- **永続化（Phase 2予定）**: Prisma ORM + SQLite（ローカル開発）→ PostgreSQL（本番推奨）

---

## 4. ディレクトリ・ファイル構成

```text
Sol-Billing/
├── package.json                           # 依存関係・npm scripts (dev / build / test / export:ai)
├── public/images/solhome_logo.png         # 合同会社Sol Home 公式ロゴ
├── scripts/export-for-ai.mjs              # 他のAI共有用 1ファイルバンドル生成スクリプト
├── src/
│   ├── app/
│   │   ├── globals.css                    # デザイントークン & A4サイズ(210×297mm)画面/印刷CSS
│   │   ├── layout.tsx                     # ルートレイアウト・日本語フォント・タイトル設定
│   │   └── page.tsx                       # アプリ全体シェル・画面切替・状態管理・印刷ポータル
│   ├── components/
│   │   ├── SolLogo.tsx                    # 公式ロゴ表示 & 電子角印コンポーネント
│   │   ├── DashboardView.tsx              # ダッシュボード（4 KPI・月別推移グラフ・取引先ランキング・超過アラート）
│   │   ├── DocumentComposerModal.tsx      # 0から見積・請求書作成＆別パターン複製＆リアルタイム粗利計算
│   │   ├── A4DocumentSheet.tsx            # A4縦(210×297mm) 見積書・請求書・領収書・月次表紙＆ズームビューポート
│   │   └── ModuleViews.tsx                # 書類一覧・パターン比較・税理士月次提出・顧客・銀行CSV照合・未入金・設定
│   └── lib/
│       ├── billing-math.ts                # 整数円ベース金額・インボイス消費税・原価/粗利率計算コア
│       ├── billing-math.test.ts           # 金額・粗利計算 単体テスト（7件）
│       ├── export-utils.ts                # 月次請求集計・税理士一覧CSV・会計仕訳CSV・JSONバックアップ
│       ├── export-utils.test.ts           # 月次集計・CSV出力 単体テスト（4件）
│       └── mock-data.ts                   # 架空テストデータ（会社情報・取引先・3パターン比較見積・請求・入金候補）
```

---

## 5. データベース設計（Phase 2 実装予定）

主要テーブル構成:
- `users`（認証・RBAC権限: Admin / Staff / Viewer / Accountant）
- `company_settings` & `bank_accounts`（自社情報・インボイス番号・ロゴ/印影・税端数設定・振込先）
- `clients` & `client_payer_aliases`（法人/個人取引先・複数の正規化済み振込名義カナ）
- `item_masters`（商品/工事項目マスタ：標準売価・標準仕入原価・単位・税率）
- `documents` & `document_items` & `document_revisions`（見積/請求/領収書統合、変換履歴、複数パターン比較用 `estimate_group_id` / `pattern_label` / `is_adopted`、社内原価・粗利、発行時スナップショット）
- `bank_csv_imports` & `bank_transactions` & `payment_allocations`（ハッシュ値による二重取込防止、多対多の分割入金・複数請求書割当）
- `audit_logs`（重要操作の監査ログ）
- 将来連携用: 主要テーブルに `external_core_id` を保持し、`/api/v1/*` で Sol Core と連携可能にする設計。

---

## 6. 開発ロードマップ

- [x] **Phase 1**: 設計・UIプロトタイプ・金額/粗利計算コア・0から見積作成＆パターン比較・税理士月次提出・A4印刷最適化（単体テスト 11/11 合格）
- [ ] **Phase 2**: DB 永続化・顧客/振込名義 CRUD・商品/工事項目マスタ CRUD・自社設定保存
- [ ] **Phase 3**: 書類 DB 保存・自動採番永続化・発行履歴リビジョン管理・サーバーサイド PDF 出力検討
- [ ] **Phase 4**: 実銀行 CSV ファイル取込（Shift_JIS/UTF-8 自動判定・重複ブロック・名義照合・分割/複数割当）
- [ ] **Phase 5**: 認証・アクセス権限・データリストア・監査ログ
- [ ] **Phase 6**: セキュリティ・計算総合検証・Sol Core 連携 API v1 整備

---

## 7. 他のAIへレビューを依頼するときのプロンプト例

このファイル（または `AI_SHARE_BUNDLE.md`）と画面スクリーンショットを他の AI に添付して、次のように聞くと的確なフィードバックが得られます：

> 「合同会社Sol Home 向けに開発中の見積・請求・入金管理Webアプリの設計書とコードです。日本のインボイス制度・建築/太陽光リフォーム業の実務・税理士への月次提出・UX・セキュリティ・DB設計の観点で、良い点と改善すべき抜け漏れを具体的にレビューしてください。」

---

# 添付ソースコード一覧

## `package.json`

```json
{
  "name": "sol-billing",
  "version": "0.1.0",
  "private": true,
  "description": "合同会社Sol Home 専用 見積・請求・入金管理Webアプリ",
  "scripts": {
    "dev": "next dev --port 3000",
    "build": "next build",
    "start": "next start --port 3000",
    "lint": "next lint",
    "test": "node --test src/lib/billing-math.test.ts src/lib/export-utils.test.ts",
    "export:ai": "node scripts/export-for-ai.mjs"
  },
  "dependencies": {
    "lucide-react": "^0.511.0",
    "next": "^15.3.2",
    "react": "^19.1.0",
    "react-dom": "^19.1.0",
    "recharts": "^2.15.3"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.1.7",
    "@types/node": "^22.15.18",
    "@types/react": "^19.1.4",
    "@types/react-dom": "^19.1.4",
    "postcss": "^8.5.3",
    "tailwindcss": "^4.1.7",
    "typescript": "^5.8.3"
  }
}
```

## `src/app/globals.css`

```css
@import "tailwindcss";

:root {
  --sol-bg: #fffbf5;
  --sol-card: #ffffff;
  --sol-orange: #ff7a2f;
  --sol-orange-dark: #eb6117;
  --sol-yellow: #ffd23f;
  --sol-yellow-soft: #fff5cc;
  --sol-ink: #2d221c;
  --sol-muted: #7c6a5e;
}

@layer base {
  body {
    background-color: var(--sol-bg);
    color: var(--sol-ink);
    font-family: var(--font-mplus-rounded), var(--font-noto-sans-jp), "Hiragino Maru Gothic ProN", "Yu Gothic UI", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
}

.sol-card {
  background: #ffffff;
  border: 1px solid rgba(255, 168, 92, 0.22);
  box-shadow: 0 10px 28px -12px rgba(255, 122, 47, 0.14);
}

.sol-sun-bg {
  background-image:
    radial-gradient(circle at 92% 6%, rgba(255, 210, 63, 0.26) 0%, rgba(255, 210, 63, 0) 34%),
    radial-gradient(circle at 12% 94%, rgba(255, 122, 47, 0.1) 0%, rgba(255, 122, 47, 0) 32%);
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

/* ===== A4サイズ（210mm × 297mm）画面プレビュー＆PDF印刷 共通設計 ===== */
/* 96dpi基準: 210mm = 794px, 297mm = 1123px */
.a4-page {
  box-sizing: border-box;
  width: 794px;
  height: 1123px;
  padding: 52px 56px;
  background: #ffffff;
  color: #2d221c;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  box-shadow: 0 18px 42px -18px rgba(45, 34, 28, 0.28), 0 0 0 1px rgba(214, 198, 184, 0.7);
}

@page {
  size: A4 portrait;
  margin: 0;
}

@media print {
  html,
  body {
    width: 210mm !important;
    background: #ffffff !important;
    background-image: none !important;
    margin: 0 !important;
    padding: 0 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .no-print {
    display: none !important;
  }

  .print-portal {
    display: block !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  .a4-page {
    width: 210mm !important;
    height: 296.5mm !important;
    max-height: 296.5mm !important;
    padding: 14mm 15mm !important;
    margin: 0 !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    overflow: hidden !important;
    break-after: page;
    page-break-after: always;
    break-inside: avoid;
  }

  .a4-page:last-child {
    break-after: auto;
    page-break-after: auto;
  }
}
```

## `src/app/layout.tsx`

```tsx
import type { Metadata } from "next";
import { M_PLUS_Rounded_1c, Noto_Sans_JP } from "next/font/google";
import "./globals.css";

const mplusRounded = M_PLUS_Rounded_1c({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-mplus-rounded",
  display: "swap",
});

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-noto-sans-jp",
  display: "swap",
});

export const metadata: Metadata = {
  title: "合同会社Sol Home | 見積・請求・入金管理",
  description:
    "合同会社Sol Home専用の見積書・請求書・領収書・入金消込管理Webアプリケーション",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className={`${mplusRounded.variable} ${notoSansJp.variable}`}>
      <body className="min-h-screen sol-sun-bg antialiased">{children}</body>
    </html>
  );
}
```

## `src/app/page.tsx`

```tsx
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
```

## `src/lib/billing-math.ts`

```tsx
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
```

## `src/lib/billing-math.test.ts`

```tsx
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateDocumentTotals,
  calculateGrossMarginRate,
  calculateLineAmount,
  calculateUnpaidBalance,
  integerDivideWithRounding,
} from "./billing-math.ts";

describe("金額・粗利計算コアエンジン", () => {
  it("小数数量 × 単価を整数円で正確に計算できる", () => {
    assert.equal(calculateLineAmount(1.5, 35000, "FLOOR"), 52500);
    assert.equal(calculateLineAmount(2.25, 1000, "FLOOR"), 2250);
    assert.equal(calculateLineAmount(0.333, 100, "FLOOR"), 33);
    assert.equal(calculateLineAmount(0.333, 100, "CEIL"), 34);
  });

  it("インボイス制度準拠: 税率ごとに合算してから1回だけ端数処理を行う", () => {
    const items = [
      { quantity: 1, unitPrice: 333, taxRate: 10 as const },
      { quantity: 1, unitPrice: 333, taxRate: 10 as const },
      { quantity: 1, unitPrice: 333, taxRate: 10 as const },
    ];

    const floored = calculateDocumentTotals(items, "FLOOR");
    assert.equal(floored.subtotal10, 999);
    assert.equal(floored.tax10, 99);
    assert.equal(floored.totalAmount, 1098);

    const rounded = calculateDocumentTotals(items, "ROUND");
    assert.equal(rounded.tax10, 100);
    assert.equal(rounded.totalAmount, 1099);
  });

  it("10%・8%・非課税の混在請求書を正しく区分計算できる", () => {
    const result = calculateDocumentTotals(
      [
        { quantity: 1, unitPrice: 450000, taxRate: 10 },
        { quantity: 2, unitPrice: 12500, taxRate: 10 },
        { quantity: 10, unitPrice: 540, taxRate: 8 },
        { quantity: 1, unitPrice: 30000, taxRate: 0 },
      ],
      "FLOOR"
    );

    assert.equal(result.subtotal10, 475000);
    assert.equal(result.tax10, 47500);
    assert.equal(result.subtotal8, 5400);
    assert.equal(result.tax8, 432);
    assert.equal(result.subtotalExempt, 30000);
    assert.equal(result.totalSubtotal, 510400);
    assert.equal(result.totalTax, 47932);
    assert.equal(result.totalAmount, 558332);
  });

  it("原価合計・粗利額・粗利率（%）を正確に計算できる", () => {
    const result = calculateDocumentTotals(
      [
        { quantity: 10, unitPrice: 32000, costUnitPrice: 20000, taxRate: 10 },
        { quantity: 1, unitPrice: 180000, costUnitPrice: 110000, taxRate: 10 },
      ],
      "FLOOR"
    );

    // 売上税抜: 320,000 + 180,000 = 500,000
    // 原価税抜: 200,000 + 110,000 = 310,000
    // 粗利額: 190,000 / 粗利率: 38.0%
    assert.equal(result.totalSubtotal, 500000);
    assert.equal(result.totalCost, 310000);
    assert.equal(result.grossProfit, 190000);
    assert.equal(result.grossMarginRate, 38);
    assert.deepEqual(result.lineCostAmounts, [200000, 110000]);
    assert.deepEqual(result.lineGrossProfits, [120000, 70000]);
  });

  it("値引きや赤字ケース・売上0円でも粗利率が安全に算出される", () => {
    assert.equal(calculateGrossMarginRate(0, 0), 0);
    assert.equal(calculateGrossMarginRate(300000, 100000), 33.3);
    assert.equal(calculateGrossMarginRate(300000, -30000), -10);

    const discounted = calculateDocumentTotals(
      [
        { quantity: 1, unitPrice: 200000, costUnitPrice: 140000, taxRate: 10 },
        { quantity: 1, unitPrice: -20000, costUnitPrice: 0, taxRate: 10 },
      ],
      "FLOOR"
    );
    // 売上180,000, 原価140,000, 粗利40,000 -> 22.2%
    assert.equal(discounted.grossProfit, 40000);
    assert.equal(discounted.grossMarginRate, 22.2);
  });

  it("分割入金の未入金残額と過入金を正確に判定できる", () => {
    const partial = calculateUnpaidBalance(1100000, [500000, 300000]);
    assert.equal(partial.paidAmount, 800000);
    assert.equal(partial.unpaidAmount, 300000);
    assert.equal(partial.isOverpaid, false);

    const paid = calculateUnpaidBalance(1100000, [500000, 600000]);
    assert.equal(paid.unpaidAmount, 0);
    assert.equal(paid.isOverpaid, false);

    const overpaid = calculateUnpaidBalance(100000, [120000]);
    assert.equal(overpaid.unpaidAmount, 0);
    assert.equal(overpaid.isOverpaid, true);
  });

  it("端数処理モード（FLOOR / ROUND / CEIL）が厳密に動作する", () => {
    assert.equal(integerDivideWithRounding(105, 10, "FLOOR"), 10);
    assert.equal(integerDivideWithRounding(105, 10, "ROUND"), 11);
    assert.equal(integerDivideWithRounding(101, 10, "CEIL"), 11);
  });
});
```

## `src/lib/export-utils.ts`

```tsx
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
```

## `src/lib/export-utils.test.ts`

```tsx
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildAccountantInvoiceCsv,
  buildAccountantJournalCsv,
  escapeCsvCell,
  groupInvoicesByMonth,
} from "./export-utils.ts";
import { buildDocument, MOCK_COMPANY } from "./mock-data.ts";

describe("月次税理士提出・CSV出力ユーティリティ", () => {
  const sampleDocs = [
    buildDocument({
      id: "inv-a",
      docType: "INVOICE",
      docNumber: "INV-202612-0001",
      title: "太陽光工事A",
      clientId: "c1",
      clientName: "株式会社テストA",
      issueDate: "2026-12-01",
      dueDate: "2026-12-31",
      status: "PAID",
      paidAmount: 110000,
      items: [
        { id: "l1", name: "太陽光工事", quantity: 1, unit: "式", unitPrice: 100000, costUnitPrice: 60000, taxRate: 10 },
      ],
    }),
    buildDocument({
      id: "inv-b",
      docType: "INVOICE",
      docNumber: "INV-202612-0002",
      title: "設備販売B",
      clientId: "c2",
      clientName: "テストB様",
      issueDate: "2026-12-15",
      dueDate: "2027-01-15",
      status: "SENT",
      paidAmount: 0,
      items: [
        { id: "l2", name: "標準品", quantity: 1, unit: "式", unitPrice: 200000, costUnitPrice: 120000, taxRate: 10 },
        { id: "l3", name: "軽減品", quantity: 1, unit: "式", unitPrice: 10000, costUnitPrice: 5000, taxRate: 8 },
      ],
    }),
    buildDocument({
      id: "est-ignore",
      docType: "ESTIMATE",
      docNumber: "EST-202612-0001",
      title: "見積書は月次請求集計に含めない",
      clientId: "c1",
      clientName: "株式会社テストA",
      issueDate: "2026-12-05",
      dueDate: "2026-12-25",
      status: "ISSUED",
      paidAmount: 0,
      items: [
        { id: "l4", name: "見積品目", quantity: 1, unit: "式", unitPrice: 500000, costUnitPrice: 300000, taxRate: 10 },
      ],
    }),
  ];

  it("請求書のみを月別に厳密集計できる（見積書は除外）", () => {
    const groups = groupInvoicesByMonth(sampleDocs);
    assert.equal(groups.length, 1);
    const dec = groups[0];
    assert.equal(dec.month, "2026-12");
    assert.equal(dec.count, 2);
    assert.equal(dec.subtotal10, 300000);
    assert.equal(dec.tax10, 30000);
    assert.equal(dec.subtotal8, 10000);
    assert.equal(dec.tax8, 800);
    assert.equal(dec.totalAmount, 340800);
    assert.equal(dec.paidAmount, 110000);
    assert.equal(dec.unpaidAmount, 230800);
  });

  it("税理士向け月次一覧CSVにUTF-8 BOM・インボイス区分が含まれ、原価/粗利は含まれない", () => {
    const [dec] = groupInvoicesByMonth(sampleDocs);
    const csv = buildAccountantInvoiceCsv(dec, MOCK_COMPANY);
    assert.equal(csv.startsWith("\uFEFF"), true);
    assert.match(csv, /INV-202612-0001/);
    assert.match(csv, /T1234567890123/);
    assert.match(csv, /合計,2件/);
    assert.doesNotMatch(csv, /原価|粗利/);
  });

  it("税理士向け仕訳CSVが税率区分（10%・8%）ごとに仕訳行を分割出力できる", () => {
    const [dec] = groupInvoicesByMonth(sampleDocs);
    const journal = buildAccountantJournalCsv(dec);
    const lines = journal.trim().split("\r\n");
    // ヘッダ1行 + inv-a(10%) 1行 + inv-b(10% + 8%) 2行 = 4行
    assert.equal(lines.length, 4);
    assert.match(journal, /課税売上10%/);
    assert.match(journal, /課税売上8%\(軽減\)/);
  });

  it("CSVセルの特殊文字・数式インジェクションを安全にエスケープできる", () => {
    assert.equal(escapeCsvCell('a,b"c'), '"a,b""c"');
    assert.equal(escapeCsvCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
  });
});
```

## `src/lib/mock-data.ts`

```tsx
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
```

## `src/components/SolLogo.tsx`

```tsx
"use client";

import React from "react";

interface SolLogoProps {
  compact?: boolean;
  variant?: "app" | "mobile" | "document";
}

/**
 * 合同会社Sol Home 公式ロゴ表示コンポーネント
 */
export function SolLogo({ compact = false, variant = "app" }: SolLogoProps) {
  if (variant === "mobile" || compact) {
    return (
      <div className="flex items-center select-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/solhome_logo.png"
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
          src="/images/solhome_logo.png"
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
        src="/images/solhome_logo.png"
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
```

## `src/components/DashboardView.tsx`

```tsx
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
```

## `src/components/DocumentComposerModal.tsx`

```tsx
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
```

## `src/components/A4DocumentSheet.tsx`

```tsx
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
```

## `src/components/ModuleViews.tsx`

```tsx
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
```
