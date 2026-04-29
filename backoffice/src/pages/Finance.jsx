import { useState, useCallback, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronUp, Download, Loader2 } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  LineChart, Line, AreaChart, Area, ComposedChart,
} from "recharts";

// ─── Constants ────────────────────────────────────────────────────────────────

const TABS = [
  { id: "P&L",          slug: "pl",           key: "finance.tab_pl" },
  { id: "COGS",         slug: "cogs",         key: "finance.tab_cogs" },
  { id: "Revenue",      slug: "revenue",      key: "finance.tab_revenue" },
  { id: "Cash Flow",    slug: "cash-flow",    key: "finance.tab_cashflow" },
  { id: "Fixed Costs",  slug: "fixed-costs",  key: "finance.tab_fixed_costs" },
  { id: "Projections",  slug: "projections",  key: "finance.tab_projections" },
];
const SLUG_TO_ID = Object.fromEntries(TABS.map((t) => [t.slug, t.id]));

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];

const API_BASE = "http://localhost:5002";

const GOLD = "#C9A84C";
const BLACK = "#111110";
const RED = "#8A3030";
const BORDER = "#E8E5E0";
const SOFT = "#F8F6F3";
const CREAM = "#F0EDE8";
const EBITDA_BG = "#F5EDD6";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtR(val) {
  if (val === null || val === undefined || val === "") return "—";
  const n = Number(val);
  if (isNaN(n)) return "—";
  const abs = Math.abs(n);
  const formatted = abs.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (n < 0) return `(${formatted})`;
  return formatted;
}

function fmtPct(val) {
  if (val === null || val === undefined) return "—";
  return `${Number(val).toFixed(1)}%`;
}

function fmtCurrency(val) {
  if (val === null || val === undefined) return "—";
  const n = Number(val);
  if (isNaN(n)) return "—";
  return `R$ ${fmtR(n)}`;
}

function exportCSV(rows, filename) {
  const lines = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([lines], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Working Capital mock data (replace with API when available) ──────────────

const WC_MOCK = {
  current_assets: 89000,
  current_liabilities: 40800,
  net_working_capital: 48200,
  trend_pct: 8.4,
  status: "healthy",
  history: [
    { month: "Nov", value: 32000 },
    { month: "Dez", value: 36000 },
    { month: "Jan", value: 39500 },
    { month: "Fev", value: 43000 },
    { month: "Mar", value: 44500 },
    { month: "Abr", value: 48200 },
  ],
};

// ─── Working Capital Card ─────────────────────────────────────────────────────

function WorkingCapitalCard({ data = WC_MOCK }) {
  const { t } = useTranslation();

  const net = data.net_working_capital;
  const isPositive = net >= 0;
  const lineColor = isPositive ? GOLD : RED;
  const mainValueColor = isPositive ? BLACK : RED;

  const trendPct = data.trend_pct;
  const trendUp = trendPct >= 0;

  let statusLabel, statusBg, statusText;
  if (!isPositive || net < 10000) {
    statusLabel = t("finance.wc_critical");
    statusBg = "#F5F0F0";
    statusText = RED;
  } else if (net < 30000) {
    statusLabel = t("finance.wc_warning");
    statusBg = "#F5F0E8";
    statusText = "#6B6868";
  } else {
    statusLabel = t("finance.wc_healthy");
    statusBg = "#F5EDD6";
    statusText = "#8A6820";
  }

  const lastIdx = data.history.length - 1;

  return (
    <div style={{
      background: "#FFFFFF",
      border: "1px solid #D0C5B2",
      borderRadius: 8,
      padding: 24,
      marginBottom: 28,
      display: "flex",
      gap: 0,
    }}>
      {/* LEFT — 60% */}
      <div style={{ flex: "0 0 60%", paddingRight: 28 }}>
        <p style={{
          fontFamily: "DM Sans, sans-serif",
          fontSize: 10,
          textTransform: "uppercase",
          letterSpacing: "0.12em",
          color: "#B0ADA8",
          marginBottom: 8,
        }}>
          {t("finance.working_capital")}
        </p>

        <p style={{
          fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif",
          fontSize: 40,
          fontWeight: 300,
          color: mainValueColor,
          lineHeight: 1,
          marginBottom: 10,
        }}>
          {fmtCurrency(net)}
        </p>

        {/* Trend */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
          <span style={{
            fontFamily: "DM Sans, sans-serif",
            fontSize: 12,
            color: trendUp ? "#4A9E6B" : RED,
          }}>
            {trendUp ? "↑" : "↓"} {Math.abs(trendPct).toFixed(1)}% {t("finance.wc_vs_previous")}
          </span>
        </div>

        {/* Status badge */}
        <span style={{
          display: "inline-block",
          fontFamily: "DM Sans, sans-serif",
          fontSize: 11,
          fontWeight: 500,
          padding: "3px 10px",
          borderRadius: 20,
          background: statusBg,
          color: statusText,
          letterSpacing: "0.04em",
        }}>
          {statusLabel}
        </span>
      </div>

      {/* CENTER — divider */}
      <div style={{ width: 1, background: "#E8E5E0", flexShrink: 0 }} />

      {/* RIGHT — 40% */}
      <div style={{ flex: "0 0 40%", paddingLeft: 28, display: "flex", flexDirection: "column", gap: 0 }}>
        {/* Breakdown rows */}
        <div style={{ marginBottom: 8 }}>
          {[
            { label: t("finance.current_assets"), value: data.current_assets, color: BLACK, weight: 400 },
            { label: t("finance.current_liabilities"), value: -data.current_liabilities, color: RED, weight: 400, parens: true },
          ].map(({ label, value, color, weight, parens }) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 34 }}>
              <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#6B6868" }}>{label}</span>
              <span style={{ fontFamily: "DM Mono, monospace", fontSize: 12, color, fontWeight: weight }}>
                {parens ? `(${fmtR(data.current_liabilities)})` : fmtCurrency(value)}
              </span>
            </div>
          ))}
          <div style={{ height: 1, background: "#E8E5E0", margin: "4px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 34 }}>
            <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#6B6868" }}>{t("finance.net_working_capital")}</span>
            <span style={{ fontFamily: "DM Mono, monospace", fontSize: 12, color: mainValueColor, fontWeight: 500 }}>
              {fmtCurrency(net)}
            </span>
          </div>
        </div>

        {/* Mini trend line */}
        <div style={{ flex: 1, minHeight: 64 }}>
          <ResponsiveContainer width="100%" height={64}>
            <LineChart data={data.history} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
              <Tooltip
                formatter={(v) => [fmtCurrency(v), ""]}
                labelFormatter={(label) => label}
                contentStyle={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, border: `1px solid ${BORDER}`, borderRadius: 4 }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={lineColor}
                strokeWidth={1.5}
                dot={(props) => {
                  const { index, cx, cy } = props;
                  if (index !== lastIdx) return <g key={index} />;
                  return <circle key={index} cx={cx} cy={cy} r={3} fill={lineColor} stroke="none" />;
                }}
                activeDot={{ r: 3, fill: lineColor, stroke: "none" }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ─── Shared table styles ──────────────────────────────────────────────────────

const TH = {
  fontFamily: "DM Sans, sans-serif",
  fontSize: 10,
  fontWeight: 500,
  textTransform: "uppercase",
  letterSpacing: "0.12em",
  color: "#B0ADA8",
  background: CREAM,
  padding: "10px 12px",
  textAlign: "right",
  whiteSpace: "nowrap",
};
const TH_LABEL = { ...TH, textAlign: "left", width: 200, minWidth: 200 };
const TD_LABEL = {
  fontFamily: "DM Sans, sans-serif",
  fontSize: 13,
  color: BLACK,
  padding: "0 12px",
  width: 200,
  minWidth: 200,
};
const TD_VAL = {
  fontFamily: "DM Mono, monospace",
  fontSize: 12,
  color: BLACK,
  padding: "0 12px",
  textAlign: "right",
  whiteSpace: "nowrap",
};
const ROW_H = { height: 44 };

// ─── Table cell component ─────────────────────────────────────────────────────

function Cell_({ value, isAI, isNeg }) {
  const v = fmtR(value);
  const color = isNeg || (typeof value === "number" && value < 0) ? RED : BLACK;
  return (
    <td
      style={{
        ...TD_VAL,
        color,
        background: isAI ? SOFT : "#FFFFFF",
        fontStyle: isAI ? "italic" : "normal",
        borderBottom: "none",
        borderLeft: "none",
        borderRight: "none",
        borderTop: `1px solid ${BORDER}`,
      }}
    >
      {v}
    </td>
  );
}

// ─── Row types ────────────────────────────────────────────────────────────────

function SectionHeaderRow({ label, colCount }) {
  return (
    <tr style={{ background: CREAM }}>
      <td
        style={{
          ...TD_LABEL,
          fontFamily: "DM Sans, sans-serif",
          fontSize: 11,
          fontWeight: 500,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          color: "#6B6868",
          borderTop: `1px solid ${BORDER}`,
          padding: "0 12px",
          height: 36,
        }}
      >
        {label}
      </td>
      {Array.from({ length: colCount }).map((_, i) => (
        <td key={i} style={{ background: CREAM, borderTop: `1px solid ${BORDER}` }} />
      ))}
    </tr>
  );
}

function DataRow({ label, values, isAI, indent, isNeg }) {
  return (
    <tr style={{ ...ROW_H, background: "#FFFFFF" }}
      onMouseEnter={(e) => { e.currentTarget.style.background = "#F6F3EE"; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "#FFFFFF"; }}
    >
      <td style={{ ...TD_LABEL, paddingLeft: indent ? 28 : 12, borderTop: `1px solid ${BORDER}` }}>
        {label}
      </td>
      {values.map((v, i) => (
        <Cell_ key={i} value={v} isAI={isAI} isNeg={isNeg} />
      ))}
    </tr>
  );
}

function SubtotalRow({ label, values, pctValues }) {
  return (
    <tr style={{ ...ROW_H, background: CREAM }}>
      <td style={{ ...TD_LABEL, fontWeight: 500, borderTop: `1px solid ${BORDER}` }}>
        {label}
      </td>
      {values.map((v, i) => (
        <td
          key={i}
          style={{
            ...TD_VAL,
            fontWeight: 500,
            background: CREAM,
            color: typeof v === "number" && v < 0 ? RED : BLACK,
            borderTop: `1px solid ${BORDER}`,
          }}
        >
          {fmtR(v)}
          {pctValues && (
            <span style={{ fontSize: 10, color: "#B0ADA8", marginLeft: 4 }}>
              {fmtPct(pctValues[i])}
            </span>
          )}
        </td>
      ))}
    </tr>
  );
}

function EbitdaRow({ label, values }) {
  return (
    <tr style={{ ...ROW_H, background: EBITDA_BG }}>
      <td style={{ ...TD_LABEL, fontWeight: 600, borderLeft: `2px solid ${GOLD}`, borderTop: `1px solid ${BORDER}` }}>
        {label}
      </td>
      {values.map((v, i) => (
        <td
          key={i}
          style={{
            ...TD_VAL,
            fontWeight: 600,
            background: EBITDA_BG,
            color: typeof v === "number" && v < 0 ? RED : BLACK,
            borderTop: `1px solid ${BORDER}`,
          }}
        >
          {fmtR(v)}
        </td>
      ))}
    </tr>
  );
}

function NetIncomeRow({ label, values }) {
  return (
    <tr style={{ ...ROW_H, background: BLACK }}>
      <td style={{ ...TD_LABEL, color: "#FFFFFF", fontFamily: "Cormorant Garamond, serif", fontSize: 16, borderTop: `1px solid ${BORDER}` }}>
        {label}
      </td>
      {values.map((v, i) => (
        <td
          key={i}
          style={{
            ...TD_VAL,
            color: "#FFFFFF",
            fontFamily: "Cormorant Garamond, serif",
            fontSize: 16,
            background: BLACK,
            borderTop: `1px solid ${BORDER}`,
          }}
        >
          {fmtR(v)}
        </td>
      ))}
    </tr>
  );
}

function HighlightRow({ label, values }) {
  return (
    <tr style={{ ...ROW_H, background: EBITDA_BG }}>
      <td style={{ ...TD_LABEL, fontWeight: 600, borderLeft: `2px solid ${GOLD}`, borderTop: `1px solid ${BORDER}` }}>
        {label}
      </td>
      {values.map((v, i) => (
        <td
          key={i}
          style={{
            ...TD_VAL,
            fontWeight: 600,
            background: EBITDA_BG,
            color: typeof v === "number" && v < 0 ? RED : BLACK,
            borderTop: `1px solid ${BORDER}`,
          }}
        >
          {fmtR(v)}
        </td>
      ))}
    </tr>
  );
}

function BoldFinalRow({ label, values }) {
  return (
    <tr style={{ ...ROW_H, background: CREAM }}>
      <td style={{ ...TD_LABEL, fontWeight: 700, borderTop: `2px solid ${BORDER}` }}>
        {label}
      </td>
      {values.map((v, i) => (
        <td
          key={i}
          style={{
            ...TD_VAL,
            fontWeight: 700,
            background: CREAM,
            color: typeof v === "number" && v < 0 ? RED : BLACK,
            borderTop: `2px solid ${BORDER}`,
          }}
        >
          {fmtR(v)}
        </td>
      ))}
    </tr>
  );
}

// ─── Statement wrapper ────────────────────────────────────────────────────────

function StatementCard({ title, onExport, children }) {
  return (
    <div style={{ background: "#FFFFFF", borderRadius: 6, border: `1px solid ${BORDER}`, marginBottom: 32 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px 12px", borderBottom: `1px solid ${BORDER}` }}>
        <h2 style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 20, fontWeight: 300, color: BLACK, letterSpacing: "0.02em" }}>
          {title}
        </h2>
        <button
          onClick={onExport}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            fontFamily: "DM Sans, sans-serif", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em",
            color: "#6B6868", background: "transparent", border: `1px solid ${BORDER}`,
            borderRadius: 4, padding: "6px 12px", cursor: "pointer",
          }}
        >
          <Download size={12} /> CSV
        </button>
      </div>
      <div style={{ overflowX: "auto" }}>
        {children}
      </div>
    </div>
  );
}

// ─── Projection table builders ────────────────────────────────────────────────

function buildPL(data, periods) {
  const p = data?.pl || {};
  const zeros = periods.map(() => 0);
  const get = (key) => periods.map((_, i) => p[key]?.[i] ?? null);

  const grossRev = get("gross_revenue");
  const returns = get("returns");
  const netRev = get("net_revenue");
  const cogs = get("product_cogs");
  const packaging = get("packaging");
  const copacker = get("copacker_fees");
  const grossProfit = get("gross_profit");
  const grossMarginPct = get("gross_margin_pct");
  const marketing = get("marketing");
  const salaries = get("salaries");
  const logistics = get("logistics");
  const tech = get("tech");
  const ga = get("ga");
  const totalOpex = get("total_opex");
  const ebitda = get("ebitda");
  const netIncome = get("net_income");

  return { grossRev, returns, netRev, cogs, packaging, copacker, grossProfit, grossMarginPct, marketing, salaries, logistics, tech, ga, totalOpex, ebitda, netIncome };
}

// ─── P&L Statement ───────────────────────────────────────────────────────────

function PLStatement({ data, periods, isAI }) {
  const pl = buildPL(data, periods);

  const handleExport = () => {
    const rows = [
      ["", ...periods],
      ["Gross Revenue", ...pl.grossRev],
      ["Returns & Discounts", ...pl.returns],
      ["Net Revenue", ...pl.netRev],
      ["Product COGS", ...pl.cogs],
      ["Packaging", ...pl.packaging],
      ["Copacker Fees", ...pl.copacker],
      ["Gross Profit", ...pl.grossProfit],
      ["Marketing", ...pl.marketing],
      ["Salaries", ...pl.salaries],
      ["Logistics", ...pl.logistics],
      ["Tech", ...pl.tech],
      ["G&A", ...pl.ga],
      ["Total OpEx", ...pl.totalOpex],
      ["EBITDA", ...pl.ebitda],
      ["Net Income", ...pl.netIncome],
    ];
    exportCSV(rows, "pl_projection.csv");
  };

  const colCount = periods.length;

  return (
    <StatementCard title="Projected P&L" onExport={handleExport}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: CREAM }}>
            <th style={TH_LABEL}>Item</th>
            {periods.map((p) => <th key={p} style={TH}>{p}</th>)}
          </tr>
        </thead>
        <tbody>
          <SectionHeaderRow label="Revenue" colCount={colCount} />
          <DataRow label="+ Gross Revenue" values={pl.grossRev} isAI={isAI} indent />
          <DataRow label="− Returns & Discounts" values={pl.returns} isAI={isAI} indent isNeg />
          <SubtotalRow label="= Net Revenue" values={pl.netRev} />

          <SectionHeaderRow label="Cost of Goods Sold" colCount={colCount} />
          <DataRow label="− Product Cost (COGS)" values={pl.cogs} isAI={isAI} indent isNeg />
          <DataRow label="− Packaging" values={pl.packaging} isAI={isAI} indent isNeg />
          <DataRow label="− Copacker Fees" values={pl.copacker} isAI={isAI} indent isNeg />
          <SubtotalRow label="= Gross Profit" values={pl.grossProfit} pctValues={pl.grossMarginPct} />

          <SectionHeaderRow label="Operating Expenses" colCount={colCount} />
          <DataRow label="− Marketing & Advertising" values={pl.marketing} isAI={isAI} indent isNeg />
          <DataRow label="− Salaries & Benefits" values={pl.salaries} isAI={isAI} indent isNeg />
          <DataRow label="− Logistics & Fulfillment" values={pl.logistics} isAI={isAI} indent isNeg />
          <DataRow label="− Technology & Tools" values={pl.tech} isAI={isAI} indent isNeg />
          <DataRow label="− G&A (General & Admin)" values={pl.ga} isAI={isAI} indent isNeg />
          <SubtotalRow label="= Total OpEx" values={pl.totalOpex} />

          <EbitdaRow label="= EBITDA" values={pl.ebitda} />
          <NetIncomeRow label="= Net Income" values={pl.netIncome} />
        </tbody>
      </table>
    </StatementCard>
  );
}

// ─── Cash Flow Statement ──────────────────────────────────────────────────────

function CashFlowStatement({ data, periods, isAI }) {
  const cf = data?.cash_flow || {};
  const get = (key) => periods.map((_, i) => cf[key]?.[i] ?? null);

  const netIncome = get("net_income");
  const depreciation = get("depreciation");
  const changeAR = get("change_ar");
  const changeInventory = get("change_inventory");
  const changeAP = get("change_ap");
  const netOps = get("net_cash_operations");
  const equipment = get("equipment_purchases");
  const intangibles = get("intangible_assets");
  const netInvesting = get("net_cash_investing");
  const capitalContrib = get("capital_contributions");
  const loanRepayments = get("loan_repayments");
  const distributions = get("distributions");
  const netFinancing = get("net_cash_financing");
  const netChange = get("net_change_cash");
  const closingCash = get("closing_cash_balance");

  const chartData = periods.map((p, i) => ({
    period: p,
    balance: closingCash[i] ?? 0,
  }));

  const handleExport = () => {
    const rows = [["", ...periods], ["Net Income", ...netIncome], ["Net Cash from Operations", ...netOps], ["Net Cash from Investing", ...netInvesting], ["Net Cash from Financing", ...netFinancing], ["Net Change in Cash", ...netChange], ["Closing Cash Balance", ...closingCash]];
    exportCSV(rows, "cashflow_projection.csv");
  };

  const colCount = periods.length;

  return (
    <StatementCard title="Projected Cash Flow" onExport={handleExport}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: CREAM }}>
            <th style={TH_LABEL}>Item</th>
            {periods.map((p) => <th key={p} style={TH}>{p}</th>)}
          </tr>
        </thead>
        <tbody>
          <SectionHeaderRow label="Operating Activities" colCount={colCount} />
          <DataRow label="+ Net Income" values={netIncome} isAI={isAI} indent />
          <DataRow label="+ Depreciation & Amortization" values={depreciation} isAI={isAI} indent />
          <DataRow label="+/− Change in Accounts Receivable" values={changeAR} isAI={isAI} indent />
          <DataRow label="+/− Change in Inventory" values={changeInventory} isAI={isAI} indent />
          <DataRow label="+/− Change in Accounts Payable" values={changeAP} isAI={isAI} indent />
          <SubtotalRow label="= Net Cash from Operations" values={netOps} />

          <SectionHeaderRow label="Investing Activities" colCount={colCount} />
          <DataRow label="− Equipment Purchases" values={equipment} isAI={isAI} indent isNeg />
          <DataRow label="− Intangible Assets" values={intangibles} isAI={isAI} indent isNeg />
          <SubtotalRow label="= Net Cash from Investing" values={netInvesting} />

          <SectionHeaderRow label="Financing Activities" colCount={colCount} />
          <DataRow label="+ Capital Contributions" values={capitalContrib} isAI={isAI} indent />
          <DataRow label="− Loan Repayments" values={loanRepayments} isAI={isAI} indent isNeg />
          <DataRow label="− Distributions to Founders" values={distributions} isAI={isAI} indent isNeg />
          <SubtotalRow label="= Net Cash from Financing" values={netFinancing} />

          <HighlightRow label="= Net Change in Cash" values={netChange} />
          <BoldFinalRow label="= Closing Cash Balance" values={closingCash} />
        </tbody>
      </table>

      {/* Mini bar chart */}
      <div style={{ padding: "20px 20px 16px", borderTop: `1px solid ${BORDER}` }}>
        <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.10em", color: "#B0ADA8", marginBottom: 12 }}>
          Cash Balance Trend
        </p>
        <ResponsiveContainer width="100%" height={100}>
          <BarChart data={chartData} margin={{ top: 0, right: 8, left: -20, bottom: 0 }}>
            <XAxis dataKey="period" tick={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, fill: "#B0ADA8" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, fill: "#B0ADA8" }} axisLine={false} tickLine={false} />
            <Tooltip
              formatter={(v) => [`R$ ${fmtR(v)}`, "Saldo"]}
              contentStyle={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, border: `1px solid ${BORDER}`, borderRadius: 4 }}
            />
            <Bar dataKey="balance" radius={[2, 2, 0, 0]} barSize={18}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.balance >= 0 ? GOLD : RED} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </StatementCard>
  );
}

// ─── Balance Sheet ────────────────────────────────────────────────────────────

function BalanceSheetStatement({ data, periods }) {
  const [selectedPeriod, setSelectedPeriod] = useState(0);
  const bs = data?.balance_sheet?.[selectedPeriod] || {};

  const get = (key) => bs[key] ?? null;

  const cash = get("cash");
  const ar = get("accounts_receivable");
  const inventory = get("inventory");
  const prepaid = get("prepaid_expenses");
  const totalCurrentAssets = get("total_current_assets");
  const equipment = get("equipment_net");
  const intangibles = get("intangibles");
  const totalNonCurrentAssets = get("total_non_current_assets");
  const totalAssets = get("total_assets");

  const ap = get("accounts_payable");
  const accrued = get("accrued_expenses");
  const shortDebt = get("short_term_debt");
  const totalCurrentLiab = get("total_current_liabilities");
  const longDebt = get("long_term_debt");
  const totalNonCurrentLiab = get("total_non_current_liabilities");
  const paidInCapital = get("paid_in_capital");
  const retainedEarnings = get("retained_earnings");
  const currentNetIncome = get("current_net_income");
  const totalEquity = get("total_equity");
  const totalLiabEquity = get("total_liabilities_equity");

  const isBalanced = totalAssets !== null && totalLiabEquity !== null && Math.abs(totalAssets - totalLiabEquity) < 1;
  const diff = totalAssets !== null && totalLiabEquity !== null ? Math.abs(totalAssets - totalLiabEquity) : null;

  const BSRow = ({ label, value, indent, isBold, isTotal }) => (
    <tr style={{ height: 38, background: isTotal ? CREAM : "#FFFFFF" }}>
      <td style={{
        fontFamily: "DM Sans, sans-serif",
        fontSize: 13,
        color: BLACK,
        fontWeight: isBold || isTotal ? 600 : 400,
        paddingLeft: indent ? 20 : 12,
        paddingRight: 12,
        borderTop: `1px solid ${BORDER}`,
        borderBottom: "none",
      }}>
        {label}
      </td>
      <td style={{
        fontFamily: "DM Mono, monospace",
        fontSize: 12,
        color: typeof value === "number" && value < 0 ? RED : BLACK,
        fontWeight: isBold || isTotal ? 600 : 400,
        textAlign: "right",
        paddingRight: 20,
        paddingLeft: 12,
        borderTop: `1px solid ${BORDER}`,
        background: isTotal ? CREAM : "#FFFFFF",
      }}>
        {fmtR(value)}
      </td>
    </tr>
  );

  const GoldTotalRow = ({ label, value }) => (
    <tr style={{ height: 44, background: CREAM }}>
      <td style={{
        fontFamily: "DM Sans, sans-serif",
        fontSize: 14,
        color: BLACK,
        fontWeight: 700,
        paddingLeft: 12,
        paddingRight: 12,
        borderTop: `2px solid ${GOLD}`,
      }}>
        {label}
      </td>
      <td style={{
        fontFamily: "DM Mono, monospace",
        fontSize: 14,
        color: typeof value === "number" && value < 0 ? RED : BLACK,
        fontWeight: 700,
        textAlign: "right",
        paddingRight: 20,
        paddingLeft: 12,
        borderTop: `2px solid ${GOLD}`,
        background: CREAM,
      }}>
        {fmtR(value)}
      </td>
    </tr>
  );

  const BSSectionHeader = ({ label }) => (
    <tr style={{ background: CREAM, height: 32 }}>
      <td colSpan={2} style={{
        fontFamily: "DM Sans, sans-serif",
        fontSize: 11,
        fontWeight: 500,
        textTransform: "uppercase",
        letterSpacing: "0.06em",
        color: "#6B6868",
        padding: "0 12px",
        borderTop: `1px solid ${BORDER}`,
      }}>
        {label}
      </td>
    </tr>
  );

  const handleExport = () => {
    exportCSV([
      ["Balance Sheet — " + periods[selectedPeriod]],
      ["ASSETS"],
      ["Cash & Equivalents", cash],
      ["Accounts Receivable", ar],
      ["Inventory", inventory],
      ["Total Current Assets", totalCurrentAssets],
      ["Total Non-Current Assets", totalNonCurrentAssets],
      ["TOTAL ASSETS", totalAssets],
      ["LIABILITIES + EQUITY"],
      ["Accounts Payable", ap],
      ["Total Current Liabilities", totalCurrentLiab],
      ["Total Non-Current Liabilities", totalNonCurrentLiab],
      ["Total Equity", totalEquity],
      ["TOTAL LIABILITIES + EQUITY", totalLiabEquity],
    ], "balance_sheet.csv");
  };

  return (
    <div style={{ background: "#FFFFFF", borderRadius: 6, border: `1px solid ${BORDER}`, marginBottom: 32 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px 12px", borderBottom: `1px solid ${BORDER}` }}>
        <h2 style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 20, fontWeight: 300, color: BLACK }}>
          Projected Balance Sheet
        </h2>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* Period selector */}
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(Number(e.target.value))}
            style={{
              fontFamily: "DM Sans, sans-serif",
              fontSize: 12,
              color: BLACK,
              background: "#FFFFFF",
              border: `1px solid ${BORDER}`,
              borderRadius: 4,
              padding: "6px 10px",
              cursor: "pointer",
            }}
          >
            {periods.map((p, i) => (
              <option key={p} value={i}>{p}</option>
            ))}
          </select>
          {/* Balance indicator */}
          {totalAssets !== null && (
            <span style={{
              fontFamily: "DM Sans, sans-serif",
              fontSize: 11,
              fontWeight: 500,
              padding: "4px 10px",
              borderRadius: 20,
              background: isBalanced ? "#D4EDDA" : "#FADBD8",
              color: isBalanced ? "#155724" : "#721C24",
            }}>
              {isBalanced ? "Balanced ✓" : `Out of balance — R$ ${fmtR(diff)}`}
            </span>
          )}
          <button
            onClick={handleExport}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              fontFamily: "DM Sans, sans-serif", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em",
              color: "#6B6868", background: "transparent", border: `1px solid ${BORDER}`,
              borderRadius: 4, padding: "6px 12px", cursor: "pointer",
            }}
          >
            <Download size={12} /> CSV
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
        {/* ASSETS */}
        <div style={{ borderRight: `1px solid ${BORDER}` }}>
          <div style={{ padding: "10px 12px", background: CREAM, borderBottom: `1px solid ${BORDER}` }}>
            <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", fontWeight: 500 }}>
              Assets
            </span>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              <BSSectionHeader label="Current Assets" />
              <BSRow label="Cash & Equivalents" value={cash} indent />
              <BSRow label="Accounts Receivable" value={ar} indent />
              <BSRow label="Inventory" value={inventory} indent />
              <BSRow label="Prepaid Expenses" value={prepaid} indent />
              <BSRow label="= Total Current Assets" value={totalCurrentAssets} isTotal />
              <BSSectionHeader label="Non-Current Assets" />
              <BSRow label="Equipment (net of depreciation)" value={equipment} indent />
              <BSRow label="Intangibles" value={intangibles} indent />
              <BSRow label="= Total Non-Current Assets" value={totalNonCurrentAssets} isTotal />
              <GoldTotalRow label="TOTAL ASSETS" value={totalAssets} />
            </tbody>
          </table>
        </div>

        {/* LIABILITIES + EQUITY */}
        <div>
          <div style={{ padding: "10px 12px", background: CREAM, borderBottom: `1px solid ${BORDER}` }}>
            <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", fontWeight: 500 }}>
              Liabilities + Equity
            </span>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              <BSSectionHeader label="Current Liabilities" />
              <BSRow label="Accounts Payable" value={ap} indent />
              <BSRow label="Accrued Expenses" value={accrued} indent />
              <BSRow label="Short-term Debt" value={shortDebt} indent />
              <BSRow label="= Total Current Liabilities" value={totalCurrentLiab} isTotal />
              <BSSectionHeader label="Non-Current Liabilities" />
              <BSRow label="Long-term Debt" value={longDebt} indent />
              <BSRow label="= Total Non-Current Liabilities" value={totalNonCurrentLiab} isTotal />
              <BSSectionHeader label="Equity" />
              <BSRow label="Paid-in Capital" value={paidInCapital} indent />
              <BSRow label="Retained Earnings" value={retainedEarnings} indent />
              <BSRow label="Current Period Net Income" value={currentNetIncome} indent />
              <BSRow label="= Total Equity" value={totalEquity} isTotal />
              <GoldTotalRow label="TOTAL LIABILITIES + EQUITY" value={totalLiabEquity} />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Financial Health Dashboard ───────────────────────────────────────────────

function RatioCard({ label, value, target, unit, prevValue }) {
  const numVal = typeof value === "number" ? value : null;
  const numTarget = typeof target === "number" ? target : null;

  let dotColor = "#B0ADA8";
  if (numVal !== null && numTarget !== null) {
    const ratio = numVal / numTarget;
    if (ratio >= 1) dotColor = "#27AE60";
    else if (ratio >= 0.9) dotColor = "#E6A817";
    else dotColor = RED;
  }

  const trend = prevValue !== null && prevValue !== undefined && numVal !== null
    ? numVal > prevValue ? "↑" : numVal < prevValue ? "↓" : "→"
    : null;

  const displayVal = numVal !== null
    ? (unit === "%" ? fmtPct(numVal) : unit === "R$" ? fmtCurrency(numVal) : numVal.toFixed(1) + (unit || "x"))
    : "—";

  return (
    <div style={{
      background: "#FFFFFF",
      border: `1px solid ${BORDER}`,
      borderRadius: 6,
      padding: "16px 18px",
    }}>
      <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.10em", color: "#B0ADA8", marginBottom: 8 }}>
        {label}
      </p>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <span style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 24, fontWeight: 300, color: BLACK }}>
          {displayVal}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
          {trend && (
            <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: trend === "↑" ? "#27AE60" : trend === "↓" ? RED : "#B0ADA8" }}>
              {trend}
            </span>
          )}
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: dotColor, display: "inline-block" }} />
        </div>
      </div>
      {numTarget !== null && (
        <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, color: "#B0ADA8", marginTop: 6 }}>
          Target: {unit === "%" ? fmtPct(numTarget) : unit === "R$" ? fmtCurrency(numTarget) : numTarget.toFixed(1) + (unit || "x")}
        </p>
      )}
    </div>
  );
}

function FinancialHealthDashboard({ data }) {
  const { t } = useTranslation();
  const r = data?.ratios || {};

  return (
    <div style={{ background: "#FFFFFF", borderRadius: 6, border: `1px solid ${BORDER}`, marginBottom: 32 }}>
      <div style={{ padding: "16px 20px 12px", borderBottom: `1px solid ${BORDER}` }}>
        <h2 style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 20, fontWeight: 300, color: BLACK }}>
          Financial Health
        </h2>
      </div>
      <div style={{ padding: 20 }}>
        {/* Row 1 — Liquidity */}
        <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 12 }}>
          {t("finance.liquidity")}
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
          <RatioCard label={t("finance.working_capital")} value={r.working_capital ?? WC_MOCK.net_working_capital} target={30000} unit="R$" prevValue={r.prev_working_capital} />
          <RatioCard label={t("finance.current_ratio")} value={r.current_ratio} target={1.5} unit="x" prevValue={r.prev_current_ratio} />
          <RatioCard label={t("finance.quick_ratio")} value={r.quick_ratio} target={1.0} unit="x" prevValue={r.prev_quick_ratio} />
          <RatioCard label={t("finance.cash_ratio")} value={r.cash_ratio} target={0.5} unit="x" prevValue={r.prev_cash_ratio} />
        </div>

        {/* Row 2 — Profitability */}
        <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 12 }}>
          Profitability
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 24 }}>
          <RatioCard label="Gross Margin %" value={r.gross_margin_pct} target={55} unit="%" prevValue={r.prev_gross_margin_pct} />
          <RatioCard label="EBITDA Margin %" value={r.ebitda_margin_pct} target={20} unit="%" prevValue={r.prev_ebitda_margin_pct} />
          <RatioCard label="Net Margin %" value={r.net_margin_pct} target={15} unit="%" prevValue={r.prev_net_margin_pct} />
        </div>

        {/* Row 3 — Efficiency */}
        <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 12 }}>
          Efficiency
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
          <RatioCard label="Days Sales Outstanding" value={r.dso} target={30} unit=" days" prevValue={r.prev_dso} />
          <RatioCard label="Days Payable Outstanding" value={r.dpo} target={45} unit=" days" prevValue={r.prev_dpo} />
          <RatioCard label="Cash Conversion Cycle" value={r.ccc} target={0} unit=" days" prevValue={r.prev_ccc} />
        </div>
      </div>
    </div>
  );
}

// ─── Assumptions Panel ────────────────────────────────────────────────────────

const DEFAULT_ASSUMPTIONS = {
  growth_rate: 5,
  gross_margin: 55,
  fixed_costs: 15000,
  cogs_pct: 45,
  ar_days: 30,
  ap_days: 45,
  opening_cash: 50000,
};

function AssumptionsPanel({ assumptions, onChange, onGenerate, loading }) {
  const [open, setOpen] = useState(true);

  const inputStyle = {
    height: 44,
    fontFamily: "DM Sans, sans-serif",
    fontSize: 13,
    color: BLACK,
    background: "#FFFFFF",
    border: `1px solid #D0C5B2`,
    borderRadius: 4,
    padding: "0 12px",
    width: "100%",
    outline: "none",
    boxSizing: "border-box",
  };

  const LabelledInput = ({ label, field, suffix }) => (
    <div>
      <label style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#B0ADA8", display: "block", marginBottom: 6 }}>
        {label}
      </label>
      <div style={{ position: "relative" }}>
        <input
          type="number"
          value={assumptions[field]}
          onChange={(e) => onChange(field, e.target.value)}
          style={inputStyle}
          onFocus={(e) => { e.target.style.borderColor = GOLD; }}
          onBlur={(e) => { e.target.style.borderColor = "#D0C5B2"; }}
        />
        {suffix && (
          <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#B0ADA8", pointerEvents: "none" }}>
            {suffix}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div style={{ background: "#FFFFFF", borderRadius: 6, border: `1px solid ${BORDER}`, marginBottom: 28 }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 20px",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          borderBottom: open ? `1px solid ${BORDER}` : "none",
        }}
      >
        <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, fontWeight: 500, color: BLACK, letterSpacing: "0.02em" }}>
          Projection Assumptions
        </span>
        {open ? <ChevronUp size={16} color="#B0ADA8" /> : <ChevronDown size={16} color="#B0ADA8" />}
      </button>

      {open && (
        <div style={{ padding: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 20 }}>
            <LabelledInput label="Monthly Revenue Growth" field="growth_rate" suffix="%" />
            <LabelledInput label="Gross Margin Target" field="gross_margin" suffix="%" />
            <LabelledInput label="COGS as % of Revenue" field="cogs_pct" suffix="%" />
            <LabelledInput label="Fixed Costs / Month" field="fixed_costs" suffix="R$" />
            <LabelledInput label="Accounts Receivable Days" field="ar_days" suffix="days" />
            <LabelledInput label="Accounts Payable Days" field="ap_days" suffix="days" />
            <LabelledInput label="Opening Cash Balance" field="opening_cash" suffix="R$" />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              onClick={onGenerate}
              disabled={loading}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                height: 44,
                padding: "0 28px",
                background: GOLD,
                color: BLACK,
                fontFamily: "DM Sans, sans-serif",
                fontSize: 12,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.10em",
                border: "none",
                borderRadius: 4,
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading && <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />}
              {loading ? "Generating…" : "Generate Projections"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Period Toggle ────────────────────────────────────────────────────────────

function PeriodToggle({ value, onChange }) {
  const pill = (label, active) => ({
    fontFamily: "DM Sans, sans-serif",
    fontSize: 12,
    fontWeight: 500,
    padding: "6px 18px",
    borderRadius: 20,
    border: `1px solid ${active ? BLACK : "#D0C5B2"}`,
    background: active ? BLACK : "#FFFFFF",
    color: active ? "#FFFFFF" : BLACK,
    cursor: "pointer",
    transition: "all 0.15s",
  });

  return (
    <div style={{ display: "flex", gap: 6 }}>
      <button style={pill("Monthly", value === "monthly")} onClick={() => onChange("monthly")}>Monthly</button>
      <button style={pill("Quarterly", value === "quarterly")} onClick={() => onChange("quarterly")}>Quarterly</button>
    </div>
  );
}

// ─── Projections Tab ──────────────────────────────────────────────────────────

function ProjectionsTab() {
  const [period, setPeriod] = useState("monthly");
  const [assumptions, setAssumptions] = useState(DEFAULT_ASSUMPTIONS);
  const [projectionData, setProjectionData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const periods = period === "monthly" ? MONTHS : QUARTERS;
  const isAI = projectionData !== null;

  const handleChange = useCallback((field, val) => {
    setAssumptions((prev) => ({ ...prev, [field]: Number(val) }));
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/finance/projections/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assumptions, period }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const json = await res.json();
      setProjectionData(json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // Placeholder data for display before generation
  const displayData = projectionData || {
    pl: {
      gross_revenue: periods.map(() => null),
      returns: periods.map(() => null),
      net_revenue: periods.map(() => null),
      product_cogs: periods.map(() => null),
      packaging: periods.map(() => null),
      copacker_fees: periods.map(() => null),
      gross_profit: periods.map(() => null),
      gross_margin_pct: periods.map(() => null),
      marketing: periods.map(() => null),
      salaries: periods.map(() => null),
      logistics: periods.map(() => null),
      tech: periods.map(() => null),
      ga: periods.map(() => null),
      total_opex: periods.map(() => null),
      ebitda: periods.map(() => null),
      net_income: periods.map(() => null),
    },
    cash_flow: {
      net_income: periods.map(() => null),
      depreciation: periods.map(() => null),
      change_ar: periods.map(() => null),
      change_inventory: periods.map(() => null),
      change_ap: periods.map(() => null),
      net_cash_operations: periods.map(() => null),
      equipment_purchases: periods.map(() => null),
      intangible_assets: periods.map(() => null),
      net_cash_investing: periods.map(() => null),
      capital_contributions: periods.map(() => null),
      loan_repayments: periods.map(() => null),
      distributions: periods.map(() => null),
      net_cash_financing: periods.map(() => null),
      net_change_cash: periods.map(() => null),
      closing_cash_balance: periods.map(() => null),
    },
    balance_sheet: periods.map(() => ({})),
    ratios: {},
  };

  return (
    <div style={{ background: SOFT, minHeight: "60vh", padding: "24px 0" }}>
      {/* Top bar */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 20 }}>
        <PeriodToggle value={period} onChange={setPeriod} />
      </div>

      {/* Working Capital */}
      <WorkingCapitalCard data={projectionData?.working_capital ?? WC_MOCK} />

      {/* Assumptions */}
      <AssumptionsPanel
        assumptions={assumptions}
        onChange={handleChange}
        onGenerate={handleGenerate}
        loading={loading}
      />

      {error && (
        <div style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: RED, marginBottom: 16, padding: "10px 16px", background: "#FDF0F0", border: `1px solid #F5C6CB`, borderRadius: 4 }}>
          Error generating projections: {error}
        </div>
      )}

      {!isAI && (
        <div style={{ textAlign: "center", padding: "32px 0 40px", color: "#B0ADA8", fontFamily: "Cormorant Garamond, serif", fontSize: 18, fontWeight: 300 }}>
          Set your assumptions above and click Generate Projections to populate the statements.
        </div>
      )}

      {/* Statements — always rendered, empty when no data */}
      <PLStatement data={displayData} periods={periods} isAI={isAI} />
      <CashFlowStatement data={displayData} periods={periods} isAI={isAI} />
      <BalanceSheetStatement data={displayData} periods={periods} />
      <FinancialHealthDashboard data={displayData} />
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonBlock({ width = "100%", height = 20, radius = 4 }) {
  return (
    <div style={{
      width, height, borderRadius: radius,
      background: "linear-gradient(90deg, #F0EDE8 25%, #E8E5E0 50%, #F0EDE8 75%)",
      backgroundSize: "200% 100%",
      animation: "skeleton-shimmer 1.4s ease-in-out infinite",
      display: "inline-block",
    }} />
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({ label }) {
  return (
    <div style={{ padding: "64px 0", textAlign: "center" }}>
      <p style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 20, fontWeight: 300, color: "#B0ADA8" }}>
        {label}
      </p>
    </div>
  );
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({ label, value, loading, valueColor, sub }) {
  return (
    <div style={{ background: "#FFFFFF", border: `1px solid ${BORDER}`, borderRadius: 6, padding: "16px 18px", minWidth: 0 }}>
      <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 8 }}>
        {label}
      </p>
      {loading
        ? <SkeletonBlock height={28} width="70%" />
        : <p style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 22, fontWeight: 300, color: valueColor || BLACK, lineHeight: 1, marginBottom: sub ? 6 : 0 }}>
            {value ?? "—"}
          </p>
      }
      {!loading && sub && (
        <div style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11 }}>{sub}</div>
      )}
    </div>
  );
}

// ─── P&L Tab (agent data) ─────────────────────────────────────────────────────

function PLTab({ plData, loading }) {
  const { t } = useTranslation();

  if (!loading && !plData) return <EmptyState label={t("finance.no_data")} />;

  const pl    = plData || {};
  const rev   = pl.revenue || {};
  const cogs  = pl.cogs || {};
  const gp    = pl.gross_profit || {};
  const opex  = pl.opex || {};
  const ebitda = pl.ebitda || {};
  const ni    = pl.net_income || {};
  const baseRev = rev.net || 1;

  const asNeg = (v) => (typeof v === "number" ? -Math.abs(v) : v);
  const pctOfRev = (v) => (typeof v === "number" && baseRev !== 0 ? `${((Math.abs(v) / baseRev) * 100).toFixed(1)}%` : "");

  function PLRow({ label, val, pct = "", indent = false, rowType = "data" }) {
    const numVal = typeof val === "number" ? val : null;
    const color  = numVal !== null && numVal < 0 ? RED : BLACK;

    if (rowType === "section") {
      return (
        <tr style={{ height: 34, background: CREAM }}>
          <td colSpan={3} style={{ ...TD_LABEL, fontSize: 11, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.06em", color: "#6B6868", borderTop: `1px solid ${BORDER}` }}>
            {label}
          </td>
        </tr>
      );
    }
    if (rowType === "ebitda") {
      return (
        <tr style={{ height: 44, background: EBITDA_BG }}>
          <td style={{ ...TD_LABEL, fontWeight: 600, borderLeft: `2px solid ${GOLD}`, borderTop: `1px solid ${BORDER}` }}>{label}</td>
          <td style={{ ...TD_VAL, fontWeight: 600, background: EBITDA_BG, color, borderTop: `1px solid ${BORDER}` }}>{loading ? "—" : fmtR(numVal)}</td>
          <td style={{ ...TD_VAL, background: EBITDA_BG, color: "#B0ADA8", fontSize: 11, borderTop: `1px solid ${BORDER}` }}>{!loading ? pct : ""}</td>
        </tr>
      );
    }
    if (rowType === "net") {
      return (
        <tr style={{ height: 44, background: BLACK }}>
          <td style={{ ...TD_LABEL, color: "#FFFFFF", fontFamily: "Cormorant Garamond, serif", fontSize: 16, borderTop: `1px solid ${BORDER}` }}>{label}</td>
          <td style={{ ...TD_VAL, color: numVal !== null && numVal < 0 ? "#F08080" : "#FFFFFF", fontFamily: "Cormorant Garamond, serif", fontSize: 16, background: BLACK, borderTop: `1px solid ${BORDER}` }}>{loading ? "—" : fmtR(numVal)}</td>
          <td style={{ ...TD_VAL, background: BLACK, color: "#666", fontSize: 11, borderTop: `1px solid ${BORDER}` }}>{!loading ? pct : ""}</td>
        </tr>
      );
    }
    if (rowType === "subtotal") {
      return (
        <tr style={{ height: 44, background: CREAM }}>
          <td style={{ ...TD_LABEL, fontWeight: 500, borderTop: `1px solid ${BORDER}` }}>{label}</td>
          <td style={{ ...TD_VAL, fontWeight: 500, background: CREAM, color, borderTop: `1px solid ${BORDER}` }}>{loading ? "—" : fmtR(numVal)}</td>
          <td style={{ ...TD_VAL, background: CREAM, color: "#B0ADA8", fontSize: 11, borderTop: `1px solid ${BORDER}` }}>{!loading ? pct : ""}</td>
        </tr>
      );
    }
    // default: data row
    return (
      <tr style={{ height: 40, background: "#FFFFFF" }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#F6F3EE"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "#FFFFFF"; }}
      >
        <td style={{ ...TD_LABEL, paddingLeft: indent ? 28 : 12, borderTop: `1px solid ${BORDER}` }}>
          {loading ? <SkeletonBlock width="60%" height={13} /> : label}
        </td>
        <td style={{ ...TD_VAL, color, borderTop: `1px solid ${BORDER}` }}>
          {loading ? <SkeletonBlock width="80px" height={13} /> : fmtR(numVal)}
        </td>
        <td style={{ ...TD_VAL, color: "#B0ADA8", fontSize: 11, borderTop: `1px solid ${BORDER}` }}>{pct}</td>
      </tr>
    );
  }

  const comparison   = pl.monthly_comparison  || [];
  const breakeven    = pl.breakeven_analysis  || null;
  const bePct        = breakeven
    ? Math.min((breakeven.current_revenue / breakeven.breakeven_revenue) * 100, 100)
    : 0;

  return (
    <div style={{ paddingTop: 8 }}>

      {/* Section A — Monthly Comparison Table */}
      <div style={{ background: "#FFFFFF", borderRadius: 8, border: `1px solid #D0C5B2`, marginBottom: 24, overflow: "hidden" }}>
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${BORDER}` }}>
          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8" }}>
            {t("finance.monthly_comparison")}
          </p>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
            <thead>
              <tr style={{ background: CREAM }}>
                <th style={{ ...TH_LABEL, width: 180, minWidth: 180 }}>Item</th>
                {loading
                  ? [0, 1, 2, 3].map((i) => <th key={i} style={TH}><SkeletonBlock width={60} height={11} /></th>)
                  : comparison.map((m) => (
                      <th key={m.month} style={{ ...TH, background: m.month === pl.period ? "#F8F5EE" : CREAM }}>{m.month}</th>
                    ))
                }
              </tr>
            </thead>
            <tbody>
              {loading ? (
                ["Gross Revenue", "Net Revenue", "COGS", "Gross Profit", "OpEx", "EBITDA"].map((row) => (
                  <tr key={row} style={{ height: 44 }}>
                    <td style={{ ...TD_LABEL, borderTop: `1px solid ${BORDER}` }}>{row}</td>
                    {[0, 1, 2, 3].map((i) => (
                      <td key={i} style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}><SkeletonBlock width={70} height={12} /></td>
                    ))}
                  </tr>
                ))
              ) : (
                <>
                  {[
                    { label: "Gross Revenue",  key: "revenue",      type: "data" },
                    { label: "COGS",           key: "cogs",         type: "data", neg: true },
                    { label: "Gross Profit",   key: "gross_profit", type: "subtotal", pctKey: "gross_margin_pct" },
                    { label: "OpEx",           key: "opex",         type: "data", neg: true },
                    { label: "EBITDA",         key: "ebitda",       type: "ebitda" },
                  ].map(({ label, key, type, neg, pctKey }) => {
                    const isEbitda   = type === "ebitda";
                    const isSubtotal = type === "subtotal";
                    const rowBg      = isEbitda ? EBITDA_BG : isSubtotal ? CREAM : "#FFFFFF";
                    return (
                      <tr key={key} style={{ height: 44, background: rowBg }}
                        onMouseEnter={(e) => { if (!isEbitda && !isSubtotal) e.currentTarget.style.background = "#F6F3EE"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = rowBg; }}
                      >
                        <td style={{
                          ...TD_LABEL,
                          borderTop: `1px solid ${BORDER}`,
                          fontWeight: isSubtotal || isEbitda ? 600 : 400,
                          borderLeft: isEbitda ? `2px solid ${GOLD}` : "none",
                        }}>{label}</td>
                        {comparison.map((m) => {
                          const raw = m[key];
                          const val = neg ? -Math.abs(raw ?? 0) : (raw ?? null);
                          const col = typeof val === "number" && val < 0 ? RED : BLACK;
                          const isCurrentCol = m.month === pl.period;
                          return (
                            <td key={m.month} style={{
                              ...TD_VAL,
                              color: col,
                              borderTop: `1px solid ${BORDER}`,
                              background: isCurrentCol
                                ? (isEbitda ? "#F5EDD6" : isSubtotal ? "#F2EEE4" : "#F8F5EE")
                                : rowBg,
                              fontWeight: isSubtotal || isEbitda ? 600 : 400,
                            }}>
                              {fmtR(val)}
                              {pctKey && m[pctKey] != null && (
                                <span style={{ display: "block", fontSize: 10, color: "#B0ADA8", fontWeight: 400 }}>
                                  {fmtPct(m[pctKey])}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section C — Break-even Analysis */}
      {!loading && breakeven && (
        <div style={{ background: "#FFFFFF", borderRadius: 8, border: `1px solid #D0C5B2`, padding: "20px 24px", marginBottom: 24 }}>
          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 16 }}>
            {t("finance.progress_to_breakeven")}
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20, marginBottom: 20 }}>
            {[
              { label: "Current Revenue",          value: fmtCurrency(breakeven.current_revenue) },
              { label: t("finance.revenue_gap"),   value: fmtCurrency(breakeven.revenue_gap), color: RED },
              { label: t("finance.contribution_margin"), value: `${breakeven.contribution_margin_pct}%` },
              { label: "Months to Break-even",     value: breakeven.months_to_breakeven != null ? `~${breakeven.months_to_breakeven} mo` : "N/A" },
            ].map(({ label, value, color }) => (
              <div key={label}>
                <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "#B0ADA8", marginBottom: 4 }}>{label}</p>
                <p style={{ fontFamily: "DM Mono, monospace", fontSize: 16, color: color || BLACK }}>{value}</p>
              </div>
            ))}
          </div>
          <div style={{ marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#6B6868" }}>
                {fmtCurrency(breakeven.current_revenue)} of {fmtCurrency(breakeven.breakeven_revenue)} needed
              </span>
              <span style={{ fontFamily: "DM Mono, monospace", fontSize: 11, color: BLACK }}>{bePct.toFixed(1)}%</span>
            </div>
            <div style={{ height: 4, borderRadius: 2, background: "#E8E5E0", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${bePct}%`, background: GOLD, borderRadius: 2 }} />
            </div>
          </div>
          {breakeven.note && (
            <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8", marginTop: 8 }}>{breakeven.note}</p>
          )}
        </div>
      )}

      {/* Section B — Detailed P&L (current period) */}
      <div style={{ background: "#FFFFFF", borderRadius: 6, border: `1px solid ${BORDER}` }}>
        <div style={{ padding: "16px 20px 12px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 20, fontWeight: 300, color: BLACK }}>
            {t("finance.tab_pl")}{pl.period ? ` — ${pl.period}` : ""}
          </h2>
          {pl.run_at && !loading && (
            <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8" }}>
              {new Date(pl.run_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
            </span>
          )}
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: CREAM }}>
                <th style={TH_LABEL}>{t("finance.item")}</th>
                <th style={{ ...TH, minWidth: 160 }}>{t("finance.value_brl")}</th>
                <th style={{ ...TH, minWidth: 80 }}>%</th>
              </tr>
            </thead>
            <tbody>
              <PLRow label={t("finance.section_revenue")} rowType="section" />
              <PLRow label={`+ ${t("finance.gross_revenue")}`} val={rev.gross} pct={pctOfRev(rev.gross)} indent />
              <PLRow label={`− ${t("finance.returns_discounts")}`} val={asNeg(rev.returns_discounts)} pct={pctOfRev(rev.returns_discounts)} indent />
              <PLRow label={`= ${t("finance.net_revenue")}`} val={rev.net} pct="100%" rowType="subtotal" />

              <PLRow label={t("finance.section_cogs")} rowType="section" />
              <PLRow label={`− ${t("finance.cogs_total")}`} val={asNeg(cogs.total)} pct={pctOfRev(cogs.total)} indent />
              <PLRow label={t("finance.cogs_units_sold")} val={cogs.units_sold} pct="" indent />
              <PLRow label={t("finance.cogs_avg_cost")} val={cogs.avg_cost_per_unit} pct="" indent />
              <PLRow label={`= ${t("finance.gross_profit")}`} val={gp.value} pct={gp.margin_pct != null ? fmtPct(gp.margin_pct) : ""} rowType="subtotal" />

              <PLRow label={t("finance.section_opex")} rowType="section" />
              <PLRow label={`− ${t("finance.opex_marketing")}`} val={asNeg(opex.marketing_advertising)} pct={pctOfRev(opex.marketing_advertising)} indent />
              <PLRow label={`− ${t("finance.opex_salaries")}`} val={asNeg(opex.salaries_benefits)} pct={pctOfRev(opex.salaries_benefits)} indent />
              <PLRow label={`− ${t("finance.opex_logistics")}`} val={asNeg(opex.logistics_fulfillment)} pct={pctOfRev(opex.logistics_fulfillment)} indent />
              <PLRow label={`− ${t("finance.opex_tech")}`} val={asNeg(opex.technology_tools)} pct={pctOfRev(opex.technology_tools)} indent />
              <PLRow label={`− ${t("finance.opex_ga")}`} val={asNeg(opex.general_admin)} pct={pctOfRev(opex.general_admin)} indent />
              <PLRow label={`= ${t("finance.opex_total")}`} val={asNeg(opex.total)} pct={pctOfRev(opex.total)} rowType="subtotal" />

              <PLRow label={`= ${t("finance.ebitda")}`} val={ebitda.value} pct={ebitda.margin_pct != null ? fmtPct(ebitda.margin_pct) : ""} rowType="ebitda" />
              <PLRow label={`= ${t("finance.net_income")}`} val={ni.value} pct={ni.margin_pct != null ? fmtPct(ni.margin_pct) : ""} rowType="net" />
            </tbody>
          </table>
        </div>
      </div>
      {/* end Section B */}
    </div>
  );
}

// ─── COGS Tab (agent data) ────────────────────────────────────────────────────

function COGSTab({ cogsData, loading }) {
  const { t } = useTranslation();

  if (!loading && !cogsData) return <EmptyState label={t("finance.no_data")} />;

  const skus = cogsData?.skus || (loading ? [{}, {}, {}] : []);
  const allFlags = skus.flatMap((sku) =>
    (sku.renegotiation_flags || []).map((f) => ({ ...f, sku_id: sku.sku_id, sku_name: sku.sku_name }))
  );

  function trendBadge(trend) {
    if (trend === "increasing") return { label: `▲ ${t("finance.trend_increasing")}`, color: RED };
    if (trend === "decreasing") return { label: `▼ ${t("finance.trend_decreasing")}`, color: "#27AE60" };
    return { label: `→ ${t("finance.trend_stable")}`, color: "#B0ADA8" };
  }

  return (
    <div style={{ paddingTop: 8 }}>
      <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 16 }}>
        {t("finance.cogs_breakdown")}
      </p>

      {/* SKU Cost Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
        {skus.map((sku, i) => {
          if (loading) return (
            <div key={i} style={{ background: "#FFFFFF", border: `1px solid #D0C5B2`, borderRadius: 8, padding: 16 }}>
              <SkeletonBlock height={18} width="60%" />
              <div style={{ marginTop: 10 }}><SkeletonBlock height={8} /></div>
              <div style={{ marginTop: 10 }}><SkeletonBlock height={56} /></div>
            </div>
          );

          const bd    = sku.cost_breakdown     || {};
          const bdPct = sku.cost_breakdown_pct || {};
          const trend = sku.batch_cost_trend   || {};
          const be    = sku.breakeven          || {};
          const tb    = trendBadge(trend.trend);
          const allOk = sku.margin_d2c_ok && sku.margin_b2b_ok;

          return (
            <div key={sku.sku_id || i} style={{ background: "#FFFFFF", border: `1px solid #D0C5B2`, borderRadius: 8, padding: 16 }}>
              {/* Header */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
                <div>
                  <p style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 14, fontWeight: 400, color: BLACK, marginBottom: 2 }}>{sku.sku_name}</p>
                  <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, color: "#B0ADA8", textTransform: "uppercase", letterSpacing: "0.08em" }}>{sku.sku_id}</span>
                </div>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: allOk ? "#27AE60" : RED, display: "inline-block", marginTop: 4, flexShrink: 0 }} />
              </div>

              {/* Cost breakdown bar */}
              <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "#B0ADA8", marginBottom: 6 }}>
                {t("finance.cogs_breakdown")}
              </p>
              <div style={{ display: "flex", height: 8, borderRadius: 4, overflow: "hidden", marginBottom: 10 }}>
                <div style={{ width: `${bdPct.ingredients_pct || 0}%`, background: GOLD }} />
                <div style={{ width: `${bdPct.packaging_pct || 0}%`, background: "#B0ADA8" }} />
                <div style={{ width: `${bdPct.copacker_pct || 0}%`, background: "#6B8FA3" }} />
                <div style={{ flex: 1, background: "#E8E5E0" }} />
              </div>

              {/* Legend */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3px 8px", marginBottom: 12 }}>
                {[
                  { label: "Ingredients", value: bd.ingredients, pct: bdPct.ingredients_pct, color: GOLD },
                  { label: "Packaging",   value: bd.packaging,   pct: bdPct.packaging_pct,   color: "#B0ADA8" },
                  { label: "Copacker",    value: bd.copacker,    pct: bdPct.copacker_pct,    color: "#6B8FA3" },
                  ...(bd.other > 0 ? [{ label: "Other", value: bd.other, pct: bdPct.other_pct, color: "#E8E5E0" }] : []),
                ].map(({ label, value, pct, color }) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 1, background: color, flexShrink: 0, border: color === "#E8E5E0" ? `1px solid ${BORDER}` : "none" }} />
                    <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, color: "#6B6868" }}>{label}</span>
                    <span style={{ fontFamily: "DM Mono, monospace", fontSize: 10, color: BLACK, marginLeft: "auto", whiteSpace: "nowrap" }}>
                      R${Number(value || 0).toFixed(2)} · {pct || 0}%
                    </span>
                  </div>
                ))}
              </div>

              {/* Renegotiation flags */}
              {(sku.renegotiation_flags || []).map((flag, fi) => (
                <div key={fi} style={{ marginBottom: 8, background: "#FEF3C7", border: `1px solid ${GOLD}`, borderRadius: 4, padding: "6px 10px", fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#92400E" }}>
                  ⚠ {flag.recommendation}
                </div>
              ))}

              {/* Trend + break-even */}
              <div style={{ borderTop: `1px solid ${BORDER}`, paddingTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8" }}>{t("finance.cost_trend")}:</span>
                  <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: tb.color, fontWeight: 500 }}>{tb.label}</span>
                </div>
                {be.units_d2c != null && (
                  <div style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#6B6868" }}>
                    {t("finance.breakeven")}: {be.units_d2c?.toLocaleString("pt-BR")} D2C · {be.units_b2b?.toLocaleString("pt-BR")} B2B units/mo
                  </div>
                )}
              </div>

              {/* Margin pills */}
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                {[
                  { label: "D2C", pct: sku.margin_d2c_pct, ok: sku.margin_d2c_ok },
                  { label: "B2B", pct: sku.margin_b2b_pct, ok: sku.margin_b2b_ok },
                ].map(({ label, pct, ok }) => (
                  <span key={label} style={{
                    fontFamily: "DM Sans, sans-serif", fontSize: 11, fontWeight: 500,
                    padding: "3px 10px", borderRadius: 20,
                    background: ok ? "#ECFDF5" : "#FEF2F2",
                    color: ok ? "#065F46" : RED,
                  }}>
                    {label} {pct != null ? `${Number(pct).toFixed(1)}%` : "—"}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Renegotiation Summary */}
      <div style={{ background: "#FFFFFF", border: `1px solid #D0C5B2`, borderRadius: 8, overflow: "hidden" }}>
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${BORDER}` }}>
          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8" }}>
            {t("finance.renegotiation")}
          </p>
        </div>
        {loading ? (
          <div style={{ padding: 20 }}><SkeletonBlock height={80} /></div>
        ) : allFlags.length === 0 ? (
          <div style={{ padding: "20px", fontFamily: "DM Sans, sans-serif", fontSize: 13, color: "#B0ADA8" }}>
            No renegotiation opportunities identified.
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: CREAM }}>
                {["SKU", "Component", t("finance.value_brl"), "% of COGS", "Recommendation"].map((h) => (
                  <th key={h} style={TH}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allFlags.map((flag, i) => (
                <tr key={i} style={{ height: 44 }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#F6F3EE"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "#FFFFFF"; }}
                >
                  <td style={{ ...TD_LABEL, borderTop: `1px solid ${BORDER}` }}>{flag.sku_id}</td>
                  <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}`, textAlign: "left", paddingLeft: 12, textTransform: "capitalize" }}>{flag.component}</td>
                  <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{fmtCurrency(flag.value)}</td>
                  <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{flag.pct_of_cogs?.toFixed(1)}%</td>
                  <td style={{ ...TD_VAL, textAlign: "left", borderTop: `1px solid ${BORDER}`, paddingLeft: 12, fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#6B6868" }}>{flag.recommendation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ─── Revenue Tab (agent data) ─────────────────────────────────────────────────

const FORMAT_CHANNEL = {
  b2b_direct:    "B2B Direct",
  d2c_ecommerce: "D2C E-commerce",
  d2c_instagram: "Instagram",
  d2c_tiktok:    "TikTok",
  d2c_whatsapp:  "WhatsApp",
};
const formatChannel = (ch) => FORMAT_CHANNEL[ch] || ch;

function RevenueTab({ revenueData, loading }) {
  const { t } = useTranslation();

  if (!loading && !revenueData) return <EmptyState label={t("finance.no_data")} />;

  const skuPerf    = revenueData?.sku_performance   || [];
  const chPerf     = revenueData?.channel_performance || [];
  const growth     = revenueData?.monthly_growth     || [];
  const insights   = revenueData?.insights           || [];
  const currentMo  = revenueData?.current_month      || "";

  return (
    <div style={{ paddingTop: 8 }}>

      {/* Section A — SKU Performance */}
      <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 14 }}>
        {t("finance.sku_performance")}{currentMo ? ` — ${currentMo}` : ""}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
        {loading
          ? [0, 1, 2].map((i) => (
              <div key={i} style={{ background: "#FFFFFF", border: `1px solid #D0C5B2`, borderRadius: 8, padding: 16 }}>
                <SkeletonBlock height={16} width="40%" />
                <div style={{ marginTop: 10 }}><SkeletonBlock height={28} width="60%" /></div>
                <div style={{ marginTop: 8 }}><SkeletonBlock height={6} /></div>
              </div>
            ))
          : skuPerf.map((sku) => {
              const isFirst = sku.rank === 1;
              return (
                <div key={sku.sku_id} style={{ background: "#FFFFFF", border: `1px solid #D0C5B2`, borderRadius: 8, padding: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <span style={{
                      fontFamily: "DM Sans, sans-serif", fontSize: 10, fontWeight: 700,
                      padding: "2px 8px", borderRadius: 20,
                      background: isFirst ? GOLD : "#E8E5E0",
                      color: isFirst ? BLACK : "#6B6868",
                    }}>
                      #{sku.rank}
                    </span>
                    <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: BLACK }}>{sku.sku_name}</span>
                  </div>
                  <p style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 22, fontWeight: 300, color: BLACK, lineHeight: 1, marginBottom: 8 }}>
                    {fmtCurrency(sku.revenue)}
                  </p>
                  {/* Revenue share progress */}
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#6B6868" }}>Revenue share</span>
                      <span style={{ fontFamily: "DM Mono, monospace", fontSize: 11, color: BLACK, fontWeight: 500 }}>{sku.revenue_share_pct}%</span>
                    </div>
                    <div style={{ height: 4, borderRadius: 2, background: "#E8E5E0", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${sku.revenue_share_pct}%`, background: GOLD, borderRadius: 2 }} />
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px" }}>
                    {[
                      { label: "Units sold", value: `${sku.units_sold?.toLocaleString("pt-BR")} (${sku.units_share_pct}%)` },
                      { label: "Avg price",  value: fmtCurrency(sku.avg_selling_price) },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, color: "#B0ADA8", marginBottom: 2 }}>{label}</p>
                        <p style={{ fontFamily: "DM Mono, monospace", fontSize: 12, color: BLACK }}>{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
        }
      </div>

      {/* Section B — Channel Performance */}
      <div style={{ background: "#FFFFFF", border: `1px solid #D0C5B2`, borderRadius: 8, overflow: "hidden", marginBottom: 24 }}>
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${BORDER}` }}>
          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8" }}>
            {t("finance.channel_performance")}
          </p>
        </div>
        <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
          {loading
            ? [0, 1, 2].map((i) => <SkeletonBlock key={i} height={40} />)
            : chPerf.map((ch) => (
                <div key={ch.channel}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: BLACK }}>{formatChannel(ch.channel)}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ fontFamily: "DM Mono, monospace", fontSize: 12, color: "#B0ADA8" }}>{ch.revenue_share_pct}%</span>
                      <span style={{ fontFamily: "DM Mono, monospace", fontSize: 13, color: BLACK, fontWeight: 500 }}>{fmtCurrency(ch.revenue)}</span>
                    </div>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: "#E8E5E0", overflow: "hidden", marginBottom: 4 }}>
                    <div style={{ height: "100%", width: `${ch.revenue_share_pct}%`, background: GOLD, borderRadius: 2 }} />
                  </div>
                  <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8" }}>
                    {ch.orders} orders · avg ticket {fmtCurrency(ch.avg_ticket)}
                  </span>
                </div>
              ))
          }
        </div>
      </div>

      {/* Section C — Monthly Growth Table */}
      <div style={{ background: "#FFFFFF", border: `1px solid #D0C5B2`, borderRadius: 8, overflow: "hidden", marginBottom: 24 }}>
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${BORDER}` }}>
          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8" }}>
            {t("finance.monthly_growth")}
          </p>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: CREAM }}>
              {["Month", t("finance.kpi_revenue"), t("finance.kpi_orders"), "Units", t("finance.kpi_avg_ticket"), "Growth"].map((h) => (
                <th key={h} style={TH}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? [0, 1, 2, 3].map((i) => (
                  <tr key={i} style={{ height: 44 }}>
                    {[0, 1, 2, 3, 4, 5].map((k) => (
                      <td key={k} style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>
                        <SkeletonBlock width="60px" height={12} />
                      </td>
                    ))}
                  </tr>
                ))
              : growth.map((row) => {
                  const isCurrent = row.month === currentMo;
                  const growthColor = row.growth_pct > 0 ? "#27AE60" : row.growth_pct < 0 ? RED : "#B0ADA8";
                  return (
                    <tr key={row.month} style={{ height: 44, background: isCurrent ? "#F8F5EE" : "#FFFFFF", borderLeft: isCurrent ? `3px solid ${GOLD}` : "none" }}
                      onMouseEnter={(e) => { if (!isCurrent) e.currentTarget.style.background = "#F6F3EE"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = isCurrent ? "#F8F5EE" : "#FFFFFF"; }}
                    >
                      <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}`, fontFamily: "DM Sans, sans-serif", fontWeight: isCurrent ? 600 : 400 }}>{row.month}</td>
                      <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{fmtCurrency(row.revenue)}</td>
                      <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{row.orders}</td>
                      <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{row.units?.toLocaleString("pt-BR")}</td>
                      <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{fmtCurrency(row.avg_ticket)}</td>
                      <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}`, color: growthColor, fontWeight: 500 }}>
                        {row.growth_pct !== 0 ? `${row.growth_label} ${Math.abs(row.growth_pct).toFixed(1)}%` : "—"}
                      </td>
                    </tr>
                  );
                })
            }
          </tbody>
        </table>
      </div>

      {/* Section D — Insights */}
      {!loading && insights.length > 0 && (
        <div style={{ background: "#FFFFFF", border: `1px solid #D0C5B2`, borderRadius: 8, padding: "16px 20px" }}>
          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 12 }}>
            {t("finance.insights")}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {insights.map((ins, i) => (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                <span style={{ color: GOLD, fontWeight: 700, fontSize: 13, flexShrink: 0 }}>→</span>
                <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: "#6B6868", lineHeight: 1.5 }}>{ins}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Cash Flow Tab (agent data) ───────────────────────────────────────────────

function CashFlowAgentTab({ cashflowData, loading }) {
  const { t } = useTranslation();

  if (!loading && !cashflowData) return <EmptyState label={t("finance.no_data")} />;

  const projections = cashflowData?.projections || (loading ? [{}, {}, {}] : []);
  const allPositive = projections.every((p) => (p.closing_balance ?? 1) > 0);

  const chartData = projections.map((p) => ({
    horizon: p.horizon || "—",
    balance: p.closing_balance ?? 0,
  }));

  function balColor(val) {
    if (typeof val !== "number") return BLACK;
    if (val < 0)      return RED;
    if (val < 20000)  return "#B08020";
    return "#27AE60";
  }

  return (
    <div style={{ paddingTop: 8 }}>
      {/* Summary KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 24 }}>
        <KpiCard label={t("finance.opening_balance")} value={loading ? null : fmtCurrency(cashflowData?.opening_balance)} loading={loading} />
        <KpiCard label={t("finance.growth_assumed")}  value={loading ? null : cashflowData?.growth_rate_assumed_pct != null ? `${cashflowData.growth_rate_assumed_pct}%` : "—"} loading={loading} />
        <KpiCard label="Status" value={loading ? null : cashflowData?.status === "warning" ? "⚠ Warning" : "✓ OK"} loading={loading} valueColor={cashflowData?.status === "warning" ? RED : "#27AE60"} />
      </div>

      {/* 30 / 60 / 90d balance cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24 }}>
        {[
          { key: "balance_30d", label: t("finance.balance_30d") },
          { key: "balance_60d", label: t("finance.balance_60d") },
          { key: "balance_90d", label: t("finance.balance_90d") },
        ].map(({ key, label }) => {
          const val = cashflowData?.[key];
          const col = balColor(val);
          return (
            <div key={key} style={{ background: "#FFFFFF", border: `1px solid ${BORDER}`, borderTop: `3px solid ${col}`, borderRadius: 6, padding: "18px 20px" }}>
              <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 10 }}>
                {label}
              </p>
              {loading
                ? <SkeletonBlock height={32} width="70%" />
                : <p style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 26, fontWeight: 300, color: col, lineHeight: 1 }}>
                    {fmtCurrency(val)}
                  </p>
              }
            </div>
          );
        })}
      </div>

      {/* Area chart */}
      <div style={{ background: "#FFFFFF", borderRadius: 6, border: `1px solid ${BORDER}`, marginBottom: 24 }}>
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${BORDER}` }}>
          <h3 style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 16, fontWeight: 300, color: BLACK }}>
            {t("finance.cashflow_projections")}
          </h3>
        </div>
        <div style={{ padding: 16 }}>
          {loading ? <SkeletonBlock height={140} /> : (
            <ResponsiveContainer width="100%" height={140}>
              <AreaChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="cfGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={allPositive ? GOLD : RED} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={allPositive ? GOLD : RED} stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="horizon" tick={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, fill: "#B0ADA8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, fill: "#B0ADA8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => [fmtCurrency(v), t("finance.closing_balance")]} contentStyle={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, border: `1px solid ${BORDER}`, borderRadius: 4 }} />
                <Area type="monotone" dataKey="balance" stroke={allPositive ? GOLD : RED} strokeWidth={2} fill="url(#cfGrad)" dot={{ r: 4, fill: allPositive ? GOLD : RED, stroke: "none" }} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Projections table */}
      <div style={{ background: "#FFFFFF", borderRadius: 6, border: `1px solid ${BORDER}` }}>
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${BORDER}` }}>
          <h3 style={{ fontFamily: "Neue Helvetica, Helvetica Neue, Helvetica, Arial, sans-serif", fontSize: 16, fontWeight: 300, color: BLACK }}>
            {t("finance.projection_detail")}
          </h3>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: CREAM }}>
              {[t("finance.period_label"), t("finance.projected_revenue"), t("finance.projected_cogs"), t("finance.projected_opex"), t("finance.net_cashflow"), t("finance.closing_balance")].map((h) => (
                <th key={h} style={TH}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {projections.map((p, i) => {
              const bal    = p.closing_balance;
              const balCol = balColor(bal);
              return (
                <tr key={i} style={{ height: 44 }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#F6F3EE"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "#FFFFFF"; }}
                >
                  {loading
                    ? [0, 1, 2, 3, 4, 5].map((k) => (
                        <td key={k} style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>
                          <SkeletonBlock width="80px" height={13} />
                        </td>
                      ))
                    : <>
                        <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{p.period}</td>
                        <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{fmtCurrency(p.projected_revenue)}</td>
                        <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{fmtCurrency(p.projected_cogs)}</td>
                        <td style={{ ...TD_VAL, borderTop: `1px solid ${BORDER}` }}>{fmtCurrency(p.projected_opex)}</td>
                        <td style={{ ...TD_VAL, color: (p.net_cashflow ?? 0) < 0 ? RED : BLACK, borderTop: `1px solid ${BORDER}` }}>{fmtCurrency(p.net_cashflow)}</td>
                        <td style={{ ...TD_VAL, color: balCol, fontWeight: 500, borderTop: `1px solid ${BORDER}` }}>{fmtCurrency(bal)}</td>
                      </>
                  }
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Placeholder tabs ─────────────────────────────────────────────────────────

function PlaceholderTab({ name }) {
  return (
    <div style={{ padding: "60px 0", textAlign: "center" }}>
      <p style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 22, fontWeight: 300, color: "#B0ADA8" }}>
        {name} — em desenvolvimento
      </p>
    </div>
  );
}

// ─── Finance page ─────────────────────────────────────────────────────────────

// ─── Fixed Costs Tab ──────────────────────────────────────────────────────────

const CONTRIBUTION_MARGIN = 0.535;

const INPUT_S = {
  height: 36, border: "1px solid #D0C5B2", borderRadius: 4, padding: "0 10px",
  fontFamily: "DM Mono, monospace", fontSize: 13, color: "#1A1A1A",
  background: "#FFFFFF", outline: "none", width: "100%", boxSizing: "border-box",
};

function AdjustModal({ group, onClose, onDone }) {
  const { t } = useTranslation();
  const current = group.current;
  const [newAmount, setNewAmount] = useState("");
  const [validFrom, setValidFrom] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const oldAmt = current ? current.amount : 0;
  const newAmt = parseFloat(newAmount) || 0;
  const delta = newAmt - oldAmt;
  const deltaPct = oldAmt > 0 ? (delta / oldAmt) * 100 : 0;
  const isIncrease = delta > 0;

  const submit = async () => {
    if (!newAmount || !validFrom || !current) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/finance/fixed-costs/adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cost_id: current.id, new_amount: newAmt, valid_from: validFrom, notes: reason }),
      });
      if (!res.ok) throw new Error();
      onDone();
    } catch {
      /* noop */
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(17,17,16,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#FFFFFF", borderRadius: 10, width: 420, padding: 32, boxShadow: "0 8px 40px rgba(0,0,0,0.18)" }}>
        <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 8 }}>{t("finance.adjust_cost")}</p>
        <p style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 22, color: "#1A1A1A", marginBottom: 20 }}>{group.description}</p>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#6B6868", display: "block", marginBottom: 4 }}>{t("finance.new_amount")}</label>
          <input type="number" value={newAmount} onChange={(e) => setNewAmount(e.target.value)} style={INPUT_S} placeholder="R$ 0,00" autoFocus />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#6B6868", display: "block", marginBottom: 4 }}>{t("finance.valid_from")}</label>
          <input type="month" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} style={INPUT_S} />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#6B6868", display: "block", marginBottom: 4 }}>{t("finance.adjustment_reason")}</label>
          <input value={reason} onChange={(e) => setReason(e.target.value)} style={INPUT_S} placeholder="Optional" />
        </div>

        {/* Preview */}
        {newAmt > 0 && (
          <div style={{ background: "#F8F6F3", borderRadius: 6, padding: "12px 16px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#B0ADA8", marginBottom: 4 }}>{t("finance.adjustment_preview")}</p>
              <p style={{ fontFamily: "DM Mono, monospace", fontSize: 13 }}>
                <span style={{ color: "#B0ADA8", textDecoration: "line-through" }}>{fmtCurrency(oldAmt)}</span>
                {" → "}
                <span style={{ color: "#1A1A1A", fontWeight: 600 }}>{fmtCurrency(newAmt)}</span>
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{
                fontFamily: "DM Mono, monospace", fontSize: 14, fontWeight: 600,
                color: isIncrease ? "#8A3030" : "#3A7A4A",
              }}>
                {isIncrease ? "↑" : "↓"} {Math.abs(deltaPct).toFixed(1)}%
              </span>
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={submit}
            disabled={saving || !newAmount || !validFrom}
            style={{ flex: 1, height: 44, background: GOLD, color: "#FFF", border: "none", borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", cursor: saving ? "not-allowed" : "pointer", opacity: (!newAmount || !validFrom) ? 0.5 : 1 }}
          >
            {saving ? "…" : t("finance.confirm_adjustment")}
          </button>
          <button onClick={onClose} style={{ height: 44, padding: "0 20px", background: "transparent", color: "#6B6868", border: "1px solid #E8E5E0", borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 12, cursor: "pointer" }}>
            {t("common.cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}

function AddCostModal({ onClose, onDone }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({ category: "", description: "", amount: "", notes: "", valid_from: (() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`; })() });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.description || !form.amount) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/finance/fixed-costs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: parseFloat(form.amount) }),
      });
      if (!res.ok) throw new Error();
      onDone();
    } catch {
      /* noop */
    } finally {
      setSaving(false);
    }
  };

  const field = (label, key, type = "text", placeholder = "") => (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#6B6868", display: "block", marginBottom: 4 }}>{label}</label>
      <input type={type} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} style={INPUT_S} placeholder={placeholder} />
    </div>
  );

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(17,17,16,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#FFFFFF", borderRadius: 10, width: 400, padding: 32, boxShadow: "0 8px 40px rgba(0,0,0,0.18)" }}>
        <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 8 }}>{t("finance.add_cost")}</p>
        {field("Category", "category", "text", "Salaries & Benefits")}
        {field("Description", "description", "text", "e.g. New hire")}
        {field("Amount (R$)", "amount", "number", "0")}
        {field(t("finance.valid_from"), "valid_from", "month")}
        {field("Notes", "notes", "text", "Optional")}
        <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
          <button onClick={submit} disabled={saving || !form.description || !form.amount} style={{ flex: 1, height: 44, background: GOLD, color: "#FFF", border: "none", borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer", opacity: (!form.description || !form.amount) ? 0.5 : 1 }}>
            {saving ? "…" : t("finance.add_cost")}
          </button>
          <button onClick={onClose} style={{ height: 44, padding: "0 20px", background: "transparent", color: "#6B6868", border: "1px solid #E8E5E0", borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 12, cursor: "pointer" }}>
            {t("common.cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}

function CostHistoryDots({ history }) {
  if (!history || history.length === 0) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 6 }}>
      {history.map((h, i) => {
        const isLast = i === history.length - 1;
        const isActive = h.active && !h.valid_until;
        return (
          <div key={h.id} style={{ display: "flex", alignItems: "center" }}>
            {i > 0 && <div style={{ width: 14, height: 1, background: "#E8E5E0" }} />}
            <div title={`${h.valid_from}${h.valid_until ? `–${h.valid_until}` : "+"} R$ ${h.amount.toLocaleString("pt-BR")}`} style={{
              width: isActive ? 10 : 7, height: isActive ? 10 : 7, borderRadius: "50%",
              background: isActive ? GOLD : "#D0C5B2", flexShrink: 0,
              border: isLast && !isActive ? "1.5px solid #B0ADA8" : "none",
            }} />
          </div>
        );
      })}
    </div>
  );
}

function FixedCostsTab() {
  const { t } = useTranslation();
  const [data,        setData]        = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [adjusting,   setAdjusting]   = useState(null);
  const [addingNew,   setAddingNew]   = useState(false);
  const [running,     setRunning]     = useState(false);
  const [toast,       setToast]       = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/finance/fixed-costs`);
      const json = await res.json();
      setData(json);
    } catch { /* keep */ } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const showToast = (type, msg) => { setToast({ type, msg }); setTimeout(() => setToast(null), 3500); };

  const runAgents = async () => {
    setRunning(true);
    try {
      const res = await fetch(`${API_BASE}/api/finance/run-agents`, { method: "POST" });
      if (!res.ok) throw new Error();
      showToast("success", t("finance.cost_adjusted"));
    } catch { showToast("error", t("common.error")); } finally { setRunning(false); }
  };

  const toggleActive = async (id, current) => {
    await fetch(`${API_BASE}/api/finance/fixed-costs/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !current }),
    });
    load();
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "#B0ADA8", fontFamily: "DM Sans, sans-serif", fontSize: 13 }}>{t("common.loading")}</div>;

  const groups = data?.costs ?? [];
  const total = data?.total_monthly ?? 0;
  const byCategory = data?.by_category ?? {};
  const byPeriod = data?.by_period ?? {};
  const breakeven = total > 0 ? total / CONTRIBUTION_MARGIN : 0;

  // Build category→groups map
  const catMap = {};
  for (const g of groups) {
    const cat = g.category || "Other";
    if (!catMap[cat]) catMap[cat] = [];
    catMap[cat].push(g);
  }

  // Chart data from by_period
  const chartData = Object.entries(byPeriod)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, total_val]) => ({ period, total: total_val }));

  return (
    <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
      {toast && (
        <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 99, background: toast.type === "success" ? "#F5EDD6" : "#F5E8E8", color: toast.type === "success" ? "#8A6820" : "#8A3030", border: `1px solid ${toast.type === "success" ? "#E8D5A0" : "#DDB0B0"}`, borderRadius: 6, padding: "12px 20px", fontFamily: "DM Sans, sans-serif", fontSize: 13 }}>
          {toast.msg}
        </div>
      )}

      {adjusting && <AdjustModal group={adjusting} onClose={() => setAdjusting(null)} onDone={() => { setAdjusting(null); load(); showToast("success", t("finance.cost_adjusted")); }} />}
      {addingNew  && <AddCostModal onClose={() => setAddingNew(false)} onDone={() => { setAddingNew(false); load(); showToast("success", t("finance.cost_adjusted")); }} />}

      {/* LEFT — 60% cost list */}
      <div style={{ flex: "0 0 60%" }}>
        <div style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, overflow: "hidden" }}>
          <div style={{ padding: "18px 24px", borderBottom: "1px solid #E8E5E0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, fontWeight: 500, color: "#1A1A1A", marginBottom: 2 }}>{t("finance.monthly_fixed_costs")}</p>
              <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8" }}>{t("finance.fixed_costs_subtitle")}</p>
            </div>
            <button onClick={() => setAddingNew(true)} style={{ height: 36, padding: "0 14px", background: GOLD, color: "#FFF", border: "none", borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer" }}>
              + {t("finance.add_cost")}
            </button>
          </div>

          {Object.entries(catMap).map(([cat, catGroups]) => {
            const catTotal = catGroups.reduce((s, g) => s + (g.current ? g.current.amount : 0), 0);
            return (
              <div key={cat}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 24px", background: "#F8F6F3", borderTop: "1px solid #E8E5E0" }}>
                  <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "#3A3838" }}>{cat}</span>
                  <span style={{ fontFamily: "DM Mono, monospace", fontSize: 11, color: "#8A6820" }}>{fmtCurrency(catTotal)}</span>
                </div>

                {catGroups.map((g) => {
                  const cur = g.current;
                  if (!cur) return null;
                  const prevEntry = g.history.length > 1 ? g.history[g.history.length - 2] : null;
                  const hasTrend = prevEntry && prevEntry.amount !== cur.amount;
                  const trendUp = hasTrend && cur.amount > prevEntry.amount;

                  return (
                    <div key={g.description} style={{ padding: "10px 24px", borderTop: "1px solid #F0EDE8", background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: "#1A1A1A", marginBottom: 2 }}>{g.description}</p>
                          <CostHistoryDots history={g.history} />
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {hasTrend && (
                            <span style={{ fontFamily: "DM Mono, monospace", fontSize: 11, color: trendUp ? "#8A3030" : "#3A7A4A" }}>
                              {trendUp ? "↑" : "↓"} {Math.abs(((cur.amount - prevEntry.amount) / prevEntry.amount) * 100).toFixed(0)}%
                            </span>
                          )}
                          <span style={{ fontFamily: "DM Mono, monospace", fontSize: 13, color: "#1A1A1A", minWidth: 100, textAlign: "right" }}>{fmtCurrency(cur.amount)}</span>

                          {/* Toggle */}
                          <button
                            onClick={() => toggleActive(cur.id, cur.active)}
                            style={{ width: 36, height: 20, borderRadius: 10, border: "none", cursor: "pointer", background: cur.active ? GOLD : "#D0C5B2", position: "relative", flexShrink: 0 }}
                          >
                            <span style={{ position: "absolute", top: 2, left: cur.active ? 17 : 3, width: 16, height: 16, borderRadius: "50%", background: "#FFF" }} />
                          </button>

                          {/* Adjust */}
                          <button
                            onClick={() => setAdjusting(g)}
                            style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#8A6820", background: "transparent", border: "1px solid #D0C5B2", borderRadius: 4, padding: "4px 10px", cursor: "pointer" }}
                          >
                            {t("finance.adjust_cost")}
                          </button>
                        </div>
                      </div>

                      {/* History pills */}
                      {g.history.length > 1 && (
                        <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                          {g.history.map((h) => (
                            <span key={h.id} style={{
                              fontFamily: "DM Mono, monospace", fontSize: 10, padding: "2px 8px", borderRadius: 10,
                              background: h.active && !h.valid_until ? "#F5EDD6" : "#F0EDE8",
                              color: h.active && !h.valid_until ? "#8A6820" : "#B0ADA8",
                              border: `1px solid ${h.active && !h.valid_until ? "#E8D5A0" : "#E8E5E0"}`,
                            }}>
                              {h.valid_from}{h.valid_until ? `–${h.valid_until}` : "+"} · {fmtCurrency(h.amount)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT — 40% summary */}
      <div style={{ flex: 1, position: "sticky", top: 24, display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Total card */}
        <div style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, padding: 24 }}>
          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 8 }}>{t("finance.total_fixed_costs")}</p>
          <p style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 36, fontWeight: 300, color: BLACK, marginBottom: 20 }}>{fmtCurrency(total)}</p>

          {Object.entries(byCategory).map(([cat, val]) => {
            const pct = total > 0 ? (val / total) * 100 : 0;
            return (
              <div key={cat} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#6B6868" }}>{cat}</span>
                  <span style={{ fontFamily: "DM Mono, monospace", fontSize: 11, color: "#3A3838" }}>{fmtCurrency(val)} <span style={{ color: "#B0ADA8" }}>({pct.toFixed(1)}%)</span></span>
                </div>
                <div style={{ height: 4, background: "#F0EDE8", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: GOLD, borderRadius: 2 }} />
                </div>
              </div>
            );
          })}

          <div style={{ background: SOFT, border: "1px solid #E8E5E0", borderRadius: 6, padding: "14px 16px", marginTop: 16, marginBottom: 20 }}>
            <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#B0ADA8", marginBottom: 6 }}>{t("finance.implied_breakeven")}</p>
            <p style={{ fontFamily: "DM Mono, monospace", fontSize: 20, fontWeight: 600, color: BLACK }}>{fmtCurrency(breakeven)}</p>
            <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8", marginTop: 4 }}>@ 53.5% contribution margin</p>
          </div>

          <button onClick={runAgents} disabled={running} style={{ width: "100%", height: 44, background: running ? "#E8E5E0" : GOLD, color: running ? "#B0ADA8" : "#FFFFFF", border: "none", borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 12, letterSpacing: "0.12em", textTransform: "uppercase", cursor: running ? "not-allowed" : "pointer" }}>
            {running ? t("finance.running") : t("finance.recalculate_pl")}
          </button>
        </div>

        {/* Cost Evolution chart */}
        {chartData.length > 1 && (
          <div style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, padding: 24 }}>
            <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 16 }}>{t("finance.cost_evolution")}</p>
            <ResponsiveContainer width="100%" height={120}>
              <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="fcGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={GOLD} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={GOLD} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="period" tick={{ fontFamily: "DM Mono, monospace", fontSize: 9, fill: "#B0ADA8" }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  contentStyle={{ fontFamily: "DM Mono, monospace", fontSize: 11, border: "1px solid #E8E5E0", borderRadius: 4 }}
                  formatter={(v) => [fmtCurrency(v), t("finance.total_fixed_costs")]}
                />
                <Area type="monotone" dataKey="total" stroke={GOLD} strokeWidth={2} fill="url(#fcGrad)" dot={{ fill: GOLD, r: 3, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}


export default function Finance() {
  const { t } = useTranslation();
  const { tab: tabSlug = "pl" } = useParams();
  const navigate = useNavigate();
  const activeTab = SLUG_TO_ID[tabSlug] ?? "P&L";
  const [toast, setToast] = useState(null); // { type: "success"|"error", msg: string }

  // Agent data state
  const [cogsData,     setCogsData]     = useState(null);
  const [revenueData,  setRevenueData]  = useState(null);
  const [plData,       setPlData]       = useState(null);
  const [cashflowData, setCashflowData] = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [running,  setRunning]  = useState(false);
  const [alertsDismissed, setAlertsDismissed] = useState(false);

  const fetchAllFinanceData = useCallback(async () => {
    setLoading(true);
    setAlertsDismissed(false);
    try {
      const [cogsRes, revRes, plRes, cfRes] = await Promise.all([
        fetch(`${API_BASE}/api/finance/cogs`,     { cache: "no-store" }).then((r) => r.json()),
        fetch(`${API_BASE}/api/finance/revenue`,  { cache: "no-store" }).then((r) => r.json()),
        fetch(`${API_BASE}/api/finance/pl`,       { cache: "no-store" }).then((r) => r.json()),
        fetch(`${API_BASE}/api/finance/cashflow`, { cache: "no-store" }).then((r) => r.json()),
      ]);
      if (cogsRes.data)    setCogsData(cogsRes.data);
      if (revRes.data)     setRevenueData(revRes.data);
      if (plRes.data)      setPlData(plRes.data);
      if (cfRes.data)      setCashflowData(cfRes.data);
    } catch (err) {
      console.error("Finance data fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const runFinanceAgents = async () => {
    setRunning(true);
    try {
      const res  = await fetch(`${API_BASE}/api/finance/run-agents`, { method: "POST" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.status === "ok" || data.status === "warning") {
        await fetchAllFinanceData();
        navigate("/finance/pl");
        showToast(data.status === "warning" ? "warning" : "success", "Agents ran successfully — data updated");
      } else {
        showToast("error", data.reason || "Agent run failed");
      }
    } catch (err) {
      console.error("Run agents error:", err);
      showToast("error", `Could not reach API: ${err.message}`);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => { fetchAllFinanceData(); }, [fetchAllFinanceData]);

  const allAlerts = [
    ...(cogsData?.alerts     || []),
    ...(revenueData?.alerts  || []),
    ...(plData?.alerts       || []),
    ...(cashflowData?.alerts || []),
  ];

  const tabStyle = (tab) => ({
    fontFamily: "DM Sans, sans-serif",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: "0.10em",
    padding: "10px 20px",
    background: "transparent",
    border: "none",
    borderBottom: activeTab === tab ? `2px solid ${GOLD}` : "2px solid transparent",
    color: activeTab === tab ? BLACK : "#B0ADA8",
    fontWeight: activeTab === tab ? 500 : 400,
    cursor: "pointer",
    transition: "color 0.15s",
    whiteSpace: "nowrap",
  });

  return (
    <div>
      {/* Toast notification */}
      {toast && (
        <div style={{
          position: "fixed", bottom: 24, right: 24, zIndex: 9999,
          background: toast.type === "error" ? "#FEE2E2" : toast.type === "warning" ? "#FEF3C7" : "#D1FAE5",
          border: `1px solid ${toast.type === "error" ? "#F87171" : toast.type === "warning" ? GOLD : "#6EE7B7"}`,
          borderRadius: 6, padding: "12px 20px",
          fontFamily: "DM Sans, sans-serif", fontSize: 13, color: BLACK,
          boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
          display: "flex", alignItems: "center", gap: 8,
        }}>
          {toast.type === "error" ? "✕" : toast.type === "warning" ? "⚠" : "✓"} {toast.msg}
        </div>
      )}
      {/* Page header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "Cormorant Garamond, serif", fontWeight: 300, fontSize: 30, letterSpacing: "0.12em", color: BLACK }}>
            {t("finance.title")}
          </h1>
          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: "#B0ADA8", marginTop: 4, letterSpacing: "0.04em" }}>
            {t("finance.subtitle")}
          </p>
        </div>
        <button
          onClick={runFinanceAgents}
          disabled={running}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            height: 38, padding: "0 18px",
            background: "transparent",
            color: running ? "#B0ADA8" : BLACK,
            fontFamily: "DM Sans, sans-serif", fontSize: 12,
            textTransform: "uppercase", letterSpacing: "0.08em",
            border: `1px solid ${BORDER}`, borderRadius: 4,
            cursor: running ? "not-allowed" : "pointer",
            marginTop: 4,
          }}
        >
          {running
            ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> {t("finance.running")}</>
            : `▷ ${t("finance.run_agents")}`
          }
        </button>
      </div>

      {/* Alerts banner */}
      {!alertsDismissed && allAlerts.length > 0 && (
        <div style={{
          background: "#F5F0E8", border: `1px solid ${GOLD}`, borderRadius: 4,
          padding: "10px 16px", marginBottom: 16,
          display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12,
        }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {allAlerts.map((a, i) => (
              <span key={i} style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#8A6820" }}>
                ⚠ {a.message}
              </span>
            ))}
          </div>
          <button
            onClick={() => setAlertsDismissed(true)}
            style={{ background: "transparent", border: "none", cursor: "pointer", color: "#B0ADA8", fontSize: 18, lineHeight: 1, padding: 0, flexShrink: 0 }}
          >
            ×
          </button>
        </div>
      )}

      {/* KPI overview row */}
      {(() => {
        const rev      = revenueData?.monthly_summary?.total_revenue;
        const momPct   = revenueData?.mom_change_pct;
        const momColor = momPct > 0 ? "#27AE60" : momPct < 0 ? RED : BLACK;
        const gm       = plData?.gross_profit?.margin_pct;
        const ebitdaV  = plData?.ebitda?.value;
        const ebitdaM  = plData?.ebitda?.margin_pct;
        const b2bCh    = revenueData?.channel_performance?.find((c) => c.channel === "b2b_direct");
        return (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12, marginBottom: 28 }}>
            <KpiCard
              label={t("finance.kpi_revenue")}
              loading={loading}
              value={rev != null ? fmtCurrency(rev) : null}
              sub={momPct != null ? <span style={{ color: momColor }}>{momPct > 0 ? "▲" : "▼"} {Math.abs(momPct).toFixed(1)}% MoM</span> : null}
            />
            <KpiCard
              label="Gross Margin"
              loading={loading}
              value={gm != null ? `${gm}%` : null}
              sub={<span style={{ color: "#B0ADA8" }}>Target: 55%</span>}
            />
            <KpiCard
              label={t("finance.ebitda")}
              loading={loading}
              value={ebitdaV != null ? fmtCurrency(ebitdaV) : null}
              valueColor={ebitdaV != null && ebitdaV < 0 ? RED : BLACK}
              sub={ebitdaM != null ? <span style={{ color: "#B0ADA8" }}>{ebitdaM}%</span> : null}
            />
            <KpiCard
              label="Top SKU"
              loading={loading}
              value={revenueData?.best_sku?.sku_name ?? null}
              sub={revenueData?.best_sku?.revenue_share_pct != null
                ? <span style={{ color: "#B0ADA8" }}>{revenueData.best_sku.revenue_share_pct}% of revenue</span>
                : null}
            />
            <KpiCard
              label={t("finance.kpi_inventory_value")}
              loading={loading}
              value={cogsData?.total_inventory_value != null ? fmtCurrency(cogsData.total_inventory_value) : null}
              sub={cogsData?.skus?.length != null ? <span style={{ color: "#B0ADA8" }}>{cogsData.skus.length} SKUs</span> : null}
            />
            <KpiCard
              label="B2B Revenue Share"
              loading={loading}
              value={b2bCh != null ? `${b2bCh.revenue_share_pct}%` : null}
              sub={<span style={{ color: "#B0ADA8" }}>of total revenue</span>}
            />
          </div>
        );
      })()}

      {/* Sub-navigation */}
      <div style={{ display: "flex", gap: 0, borderBottom: `1px solid ${BORDER}`, marginBottom: 28 }}>
        {TABS.map(({ id, slug, key }) => (
          <button key={id} style={tabStyle(id)} onClick={() => navigate(`/finance/${slug}`)}>
            {t(key)}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "P&L"          && <PLTab            plData={plData}               loading={loading} />}
      {activeTab === "COGS"         && <COGSTab          cogsData={cogsData}           loading={loading} />}
      {activeTab === "Revenue"      && <RevenueTab       revenueData={revenueData}     loading={loading} />}
      {activeTab === "Cash Flow"    && <CashFlowAgentTab cashflowData={cashflowData}   loading={loading} />}
      {activeTab === "Fixed Costs"  && <FixedCostsTab />}
      {activeTab === "Projections"  && <ProjectionsTab />}
    </div>
  );
}

// ─── Print styles ─────────────────────────────────────────────────────────────
// Injected via a style tag; keeps colored backgrounds out of print output
if (typeof document !== "undefined") {
  const style = document.createElement("style");
  style.innerHTML = `
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes skeleton-shimmer {
      0%   { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
    @media print {
      tr { background: white !important; }
      td, th { background: white !important; color: black !important; }
    }
  `;
  document.head.appendChild(style);
}
