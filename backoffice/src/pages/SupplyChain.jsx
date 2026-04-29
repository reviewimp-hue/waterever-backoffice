import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Download, Filter, ChevronDown, X, Edit2, Trash2 } from "lucide-react";
import Badge from "../components/ui/Badge";
import AgentLogTable from "../components/AgentLogTable";
import { formatCurrency } from "../utils/format";

const API = "http://localhost:5002/api";

// ─── Shared input style ───────────────────────────────────────────────────────

const INPUT_STYLE = {
  height: 44,
  border: "1px solid #D0C5B2",
  borderRadius: 4,
  padding: "0 12px",
  fontFamily: "inherit",
  fontSize: 13,
  color: "#1A1A1A",
  background: "#FFFFFF",
  width: "100%",
  outline: "none",
  boxSizing: "border-box",
};

const TEXTAREA_STYLE = {
  ...INPUT_STYLE,
  height: "auto",
  padding: "10px 12px",
  resize: "vertical",
};

function InputField({ label, value, onChange, type = "text", readOnly = false, placeholder = "" }) {
  return (
    <div>
      <label className="block font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1.5">{label}</label>
      <input
        type={type}
        value={value ?? ""}
        onChange={onChange}
        readOnly={readOnly}
        placeholder={placeholder}
        style={{
          ...INPUT_STYLE,
          background: readOnly ? "#F8F6F3" : "#FFFFFF",
          color: readOnly ? "#8A8A8A" : "#1A1A1A",
        }}
        onFocus={(e) => { if (!readOnly) e.target.style.borderColor = "#C9A84C"; }}
        onBlur={(e) => { e.target.style.borderColor = "#D0C5B2"; }}
      />
    </div>
  );
}

function SelectField({ label, value, onChange, children }) {
  return (
    <div>
      <label className="block font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1.5">{label}</label>
      <select
        value={value ?? ""}
        onChange={onChange}
        style={{ ...INPUT_STYLE, cursor: "pointer" }}
        onFocus={(e) => { e.target.style.borderColor = "#C9A84C"; }}
        onBlur={(e) => { e.target.style.borderColor = "#D0C5B2"; }}
      >
        {children}
      </select>
    </div>
  );
}

function TextareaField({ label, value, onChange, rows = 3, placeholder = "" }) {
  return (
    <div>
      <label className="block font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1.5">{label}</label>
      <textarea
        value={value ?? ""}
        onChange={onChange}
        rows={rows}
        placeholder={placeholder}
        style={TEXTAREA_STYLE}
        onFocus={(e) => { e.target.style.borderColor = "#C9A84C"; }}
        onBlur={(e) => { e.target.style.borderColor = "#D0C5B2"; }}
      />
    </div>
  );
}

function GoldButton({ children, onClick, disabled = false, type = "button" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        height: 44,
        background: disabled ? "#E8E5E0" : "#C9A84C",
        color: disabled ? "#B0ADA8" : "#FFFFFF",
        border: "none",
        borderRadius: 4,
        padding: "0 24px",
        fontFamily: "inherit",
        fontSize: 12,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        cursor: disabled ? "not-allowed" : "pointer",
        fontWeight: 500,
      }}
    >
      {children}
    </button>
  );
}

function SecondaryButton({ children, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        height: 44,
        background: "transparent",
        color: "#3A3838",
        border: "1px solid #E8E5E0",
        borderRadius: 4,
        padding: "0 20px",
        fontFamily: "inherit",
        fontSize: 12,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

// ─── Modal shell ──────────────────────────────────────────────────────────────

function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.4)" }}>
      <div
        className="bg-we-pure-white rounded-md overflow-y-auto"
        style={{
          border: "1px solid #E8E5E0",
          width: wide ? 720 : 520,
          maxWidth: "calc(100vw - 32px)",
          maxHeight: "calc(100vh - 48px)",
        }}
      >
        <div className="flex items-center justify-between px-8 py-5" style={{ borderBottom: "1px solid #E8E5E0" }}>
          <p className="font-sans font-medium text-we-black tracking-wide" style={{ fontSize: 14 }}>{title}</p>
          <button onClick={onClose} className="text-we-mid-gray hover:text-we-black transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="px-8 py-6">{children}</div>
      </div>
    </div>
  );
}

// ─── Step progress indicator ──────────────────────────────────────────────────

function StepDots({ steps, current }) {
  return (
    <div className="flex items-center gap-2 mb-6">
      {steps.map((label, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: i === current ? "#C9A84C" : i < current ? "#3A3838" : "#D0C5B2",
                transition: "background 0.2s",
              }}
            />
            <span className="font-sans text-2xs uppercase tracking-widest" style={{ color: i === current ? "#C9A84C" : "#B0ADA8" }}>
              {label}
            </span>
          </div>
          {i < steps.length - 1 && <div style={{ width: 24, height: 1, background: "#E8E5E0" }} />}
        </div>
      ))}
    </div>
  );
}

// ─── Margin pill ──────────────────────────────────────────────────────────────

function MarginPill({ pct, target = 55 }) {
  const ok = pct >= target;
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        fontFamily: "monospace",
        background: ok ? "#E8F5EE" : "#F5E8E8",
        color: ok ? "#4A9E6B" : "#8A3030",
      }}
    >
      {pct.toFixed(1)}%
    </span>
  );
}

// ─── Static data (kept from original) ────────────────────────────────────────

const METRICS = [
  { label: "Velocidade de Embalagem", value: "2.4 dias", sub: "média por lote" },
  { label: "Índice de Pureza", value: "99.8%", sub: "controle de qualidade" },
  { label: "Parceiros Logísticos", value: "14", sub: "ativos no Brasil" },
];

const CRITICAL_SKU = {
  name: "Noir Citrus — 269ml",
  sku: "WE-001",
  stock: 240,
  capacity: 12000,
  status: "Estoque Crítico",
  nextBatch: "12 Mai",
  leadTime: "14 dias",
};

const MOVEMENT_HISTORY = [
  { date: "14 Abr 2026", sku: "WE-001", type: "OUT", qty: 120, reason: "B2B order — Studio Move Pilates", actor: "order_tracker" },
  { date: "13 Abr 2026", sku: "WE-002", type: "IN", qty: 2000, reason: "Batch WE-002-091 received", actor: "copacker_log" },
  { date: "12 Abr 2026", sku: "WE-003", type: "OUT", qty: 60, reason: "B2B order — Wellness Club SP", actor: "order_tracker" },
  { date: "11 Abr 2026", sku: "WE-001", type: "ADJUSTMENT", qty: -18, reason: "Damaged units removed on QC", actor: "Egídio M." },
  { date: "10 Abr 2026", sku: "WE-002", type: "OUT", qty: 240, reason: "D2C dispatch — April cohort", actor: "order_tracker" },
  { date: "08 Abr 2026", sku: "WE-003", type: "IN", qty: 5000, reason: "Batch WE-003-090 received", actor: "copacker_log" },
];

const MOVEMENT_TYPE_STYLE = {
  IN: { bg: "#F5EDD6", color: "#8A6820" },
  OUT: { bg: "#F0EDE8", color: "#3A3838" },
  ADJUSTMENT: { bg: "#F8F6F3", color: "#B0ADA8" },
};

const ALERT_HISTORY = [
  { type: "Low stock", sku: "WE-001", triggered: "14 Abr 08:00", resolved: true, action: "Draft PO created" },
  { type: "Critical stock", sku: "WE-001", triggered: "13 Abr 23:50", resolved: false, action: "Alert sent — no WhatsApp session" },
  { type: "Low stock", sku: "WE-003", triggered: "10 Abr 08:00", resolved: true, action: "Batch WE-003-090 ordered" },
  { type: "Expiry risk", sku: "WE-002", triggered: "05 Abr 08:00", resolved: true, action: "Discounted batch allocated to D2C" },
  { type: "Low stock", sku: "WE-002", triggered: "01 Abr 08:00", resolved: true, action: "Reorder placed via copacker" },
];

const PRODUCTION_STATUS_LABEL = { scheduled: "Agendado", inprogress: "Em Progresso", completed: "Concluído", cancelled: "Cancelado" };
const PRODUCTION_STATUS_BADGE = { scheduled: "inactive", inprogress: "warning", completed: "active", cancelled: "error" };
const PRODUCTION = [
  { batch: "WE-001-092", sku: "WE-001", desc: "Noir Citrus", qty: 12000, date: "12 Mai 2026", prodStatus: "scheduled", plannedUnits: 12000, actualUnits: null, rejections: null },
  { batch: "WE-002-091", sku: "WE-002", desc: "Pure Mineral", qty: 8000, date: "28 Abr 2026", prodStatus: "inprogress", plannedUnits: 8000, actualUnits: null, rejections: null },
  { batch: "WE-003-090", sku: "WE-003", desc: "Soft Bergamot", qty: 10000, date: "30 Mar 2026", prodStatus: "completed", plannedUnits: 10000, actualUnits: 9840, rejections: 160 },
  { batch: "WE-001-089", sku: "WE-001", desc: "Noir Citrus", qty: 12000, date: "15 Mar 2026", prodStatus: "completed", plannedUnits: 12000, actualUnits: 11960, rejections: 40 },
];

const SC_AGENT_LOGS = [
  { id: "sc1", agent: "inventory_tracker", status: "warning", input_summary: "Daily stock scan — all SKUs", output_summary: "WE-001 below threshold; draft PO created", duration: "4.2s", timestamp: "14 Abr 09:14" },
  { id: "sc2", agent: "low_stock_alert", status: "failed", input_summary: "WE-001 stock = 240 un", output_summary: "WhatsApp dispatch failed — no active session", duration: "1.1s", timestamp: "13 Abr 23:50" },
  { id: "sc3", agent: "inventory_tracker", status: "success", input_summary: "Daily stock scan — all SKUs", output_summary: "All SKUs within normal range", duration: "3.8s", timestamp: "13 Abr 09:00" },
  { id: "sc4", agent: "copacker_log", status: "success", input_summary: "Batch WE-002-091 status check", output_summary: "Batch in production — 62% complete", duration: "2.1s", timestamp: "12 Abr 14:30" },
  { id: "sc5", agent: "expiry_monitor", status: "warning", input_summary: "Expiry scan — WE-002 batches", output_summary: "Batch 002-089 expires in 18 days — flagged", duration: "5.3s", timestamp: "12 Abr 09:00" },
  { id: "sc6", agent: "production_scheduler", status: "success", input_summary: "WE-001 reorder triggered", output_summary: "WE-001-092 batch scheduled for 12 May", duration: "6.7s", timestamp: "11 Abr 10:05" },
  { id: "sc7", agent: "supplier_tracker", status: "success", input_summary: "Weekly supplier check", output_summary: "All 3 active suppliers — on schedule", duration: "3.2s", timestamp: "11 Abr 08:00" },
  { id: "sc8", agent: "inventory_tracker", status: "success", input_summary: "Daily stock scan — all SKUs", output_summary: "All SKUs within normal range", duration: "3.9s", timestamp: "11 Abr 09:00" },
  { id: "sc9", agent: "copacker_log", status: "success", input_summary: "Batch WE-003-090 completion check", output_summary: "9,840 units received; 160 rejected on QC", duration: "2.4s", timestamp: "30 Mar 16:00" },
  { id: "sc10", agent: "low_stock_alert", status: "success", input_summary: "WE-003 stock = 480 un", output_summary: "Alert sent — reorder initiated", duration: "0.9s", timestamp: "28 Mar 08:30" },
];

const SC_AGENT_FILTERS = ["inventory_tracker", "low_stock_alert", "expiry_monitor", "production_scheduler", "copacker_log", "supplier_tracker"];
const SC_AGENTS_FOR_RUN = ["inventory_tracker", "low_stock_alert", "expiry_monitor", "production_scheduler", "copacker_log", "supplier_tracker"];

const SKU_OPTIONS = [
  { id: "WE-001", name: "Noir Citrus 269ml" },
  { id: "WE-002", name: "Pure Mineral 269ml" },
  { id: "WE-003", name: "Soft Bergamot 269ml" },
];

// ─── MODULE 1 — Products & Costs ──────────────────────────────────────────────

function ProductEditModal({ product, onClose, onSaved }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    cogs_ingredients: product.cogs_ingredients,
    cogs_packaging: product.cogs_packaging,
    cogs_copacker: product.cogs_copacker,
    unit_price_d2c: product.unit_price_d2c,
    unit_price_b2b: product.unit_price_b2b,
    notes: product.notes || "",
  });
  const [saving, setSaving] = useState(false);

  const ingredients = parseFloat(form.cogs_ingredients) || 0;
  const packaging = parseFloat(form.cogs_packaging) || 0;
  const copacker = parseFloat(form.cogs_copacker) || 0;
  const unitCost = ingredients + packaging + copacker;
  const priceD2C = parseFloat(form.unit_price_d2c) || 0;
  const priceB2B = parseFloat(form.unit_price_b2b) || 0;
  const marginD2C = priceD2C ? ((priceD2C - unitCost) / priceD2C * 100) : 0;
  const marginB2B = priceB2B ? ((priceB2B - unitCost) / priceB2B * 100) : 0;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/supply-chain/products/${product.sku_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cogs_ingredients: parseFloat(form.cogs_ingredients),
          cogs_packaging: parseFloat(form.cogs_packaging),
          cogs_copacker: parseFloat(form.cogs_copacker),
          unit_price_d2c: parseFloat(form.unit_price_d2c),
          unit_price_b2b: parseFloat(form.unit_price_b2b),
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      onSaved();
    } catch {
      alert(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={product.name} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <InputField label="SKU ID" value={product.sku_id} readOnly />
          <InputField label={t("common.status")} value={product.flavor} readOnly />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <InputField label={`${t("supply_chain.cogs_ingredients")} (R$)`} type="number" value={form.cogs_ingredients} onChange={set("cogs_ingredients")} />
          <InputField label={`${t("supply_chain.cogs_packaging")} (R$)`} type="number" value={form.cogs_packaging} onChange={set("cogs_packaging")} />
          <InputField label={`${t("supply_chain.cogs_copacker")} (R$)`} type="number" value={form.cogs_copacker} onChange={set("cogs_copacker")} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <InputField label={`${t("supply_chain.price_d2c")} (R$)`} type="number" value={form.unit_price_d2c} onChange={set("unit_price_d2c")} />
          <InputField label={`${t("supply_chain.price_b2b")} (R$)`} type="number" value={form.unit_price_b2b} onChange={set("unit_price_b2b")} />
        </div>
        <TextareaField label={t("common.notes_placeholder")} value={form.notes} onChange={set("notes")} rows={2} />

        {/* Live margin preview */}
        <div className="rounded-md p-4 space-y-3" style={{ background: "#F8F6F3", border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{t("supply_chain.live_preview")}</p>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="font-sans text-xs text-we-gray mb-1">{t("supply_chain.unit_cost")}</p>
              <p className="font-mono text-sm font-medium text-we-black">{formatCurrency(unitCost)}</p>
            </div>
            <div>
              <p className="font-sans text-xs text-we-gray mb-1">{t("supply_chain.margin_d2c")}</p>
              <MarginPill pct={marginD2C} />
            </div>
            <div>
              <p className="font-sans text-xs text-we-gray mb-1">{t("supply_chain.margin_b2b")}</p>
              <MarginPill pct={marginB2B} target={40} />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <SecondaryButton onClick={onClose}>{t("common.cancel")}</SecondaryButton>
          <GoldButton onClick={handleSave} disabled={saving}>
            {saving ? t("common.loading") : t("common.save")}
          </GoldButton>
        </div>
      </div>
    </Modal>
  );
}

function ProductsCosts() {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/supply-chain/products`);
      setProducts(await res.json());
    } catch {
      /* keep existing */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <p className="font-sans text-sm text-we-gray py-8 text-center">{t("common.loading")}</p>;

  return (
    <div className="space-y-6">
      {editing && (
        <ProductEditModal
          product={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}

      <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
        <table className="w-full">
          <thead>
            <tr className="bg-we-soft-white">
              {["SKU ID", t("supply_chain.col_name"), t("supply_chain.unit_cost"), t("supply_chain.cogs_ingredients"), t("supply_chain.cogs_packaging"), t("supply_chain.cogs_copacker"), t("supply_chain.price_d2c"), t("supply_chain.price_b2b"), t("supply_chain.margin_d2c"), t("common.actions")].map((h) => (
                <th key={h} className="px-5 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((p, i) => (
              <tr key={p.sku_id} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
                <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{p.sku_id}</td>
                <td className="px-5 py-4 font-sans text-sm text-we-black">{p.name}</td>
                <td className="px-5 py-4 font-mono text-sm text-we-black">{formatCurrency(p.unit_cost)}</td>
                <td className="px-5 py-4 font-mono text-xs text-we-gray">{formatCurrency(p.cogs_ingredients)}</td>
                <td className="px-5 py-4 font-mono text-xs text-we-gray">{formatCurrency(p.cogs_packaging)}</td>
                <td className="px-5 py-4 font-mono text-xs text-we-gray">{formatCurrency(p.cogs_copacker)}</td>
                <td className="px-5 py-4 font-mono text-sm text-we-black">{formatCurrency(p.unit_price_d2c)}</td>
                <td className="px-5 py-4 font-mono text-sm text-we-black">{formatCurrency(p.unit_price_b2b)}</td>
                <td className="px-5 py-4"><MarginPill pct={p.margin_d2c} /></td>
                <td className="px-5 py-4">
                  <button
                    onClick={() => setEditing(p)}
                    className="inline-flex items-center gap-1.5 font-sans text-xs text-we-charcoal hover:text-we-gold transition-colors px-3 py-1.5 rounded"
                    style={{ border: "1px solid #E8E5E0" }}
                  >
                    <Edit2 size={11} /> {t("common.edit")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── MODULE 2 — Inventory (enhanced) ─────────────────────────────────────────

function AddBatchModal({ onClose, onSaved, products }) {
  const { t } = useTranslation();
  const today = new Date().toISOString().split("T")[0];
  const sixMonths = new Date(Date.now() + 180 * 86400000).toISOString().split("T")[0];
  const [form, setForm] = useState({
    sku_id: "WE-001",
    batch_id: "",
    quantity: "",
    unit_cost: "",
    production_date: today,
    expiry_date: sixMonths,
    copacker: "Fábrica Premium SP",
    location: "Galpão SP - Zona Sul",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => {
    const val = e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: val };
      if (key === "sku_id") {
        const p = products.find((x) => x.sku_id === val);
        if (p) next.unit_cost = p.unit_cost;
      }
      if (key === "production_date" && val) {
        const d = new Date(val);
        d.setDate(d.getDate() + 180);
        next.expiry_date = d.toISOString().split("T")[0];
      }
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/supply-chain/inventory/batches`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, quantity: parseInt(form.quantity), unit_cost: parseFloat(form.unit_cost) }),
      });
      if (!res.ok) throw new Error();
      onSaved();
    } catch {
      alert(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={t("supply_chain.add_batch")} onClose={onClose}>
      <div className="space-y-4">
        <SelectField label="SKU" value={form.sku_id} onChange={set("sku_id")}>
          {SKU_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.id} — {s.name}</option>)}
        </SelectField>
        <div className="grid grid-cols-2 gap-4">
          <InputField label={t("supply_chain.batch_id")} value={form.batch_id} onChange={set("batch_id")} placeholder="Auto-generated if empty" />
          <InputField label={`${t("supply_chain.unit_cost")} (R$)`} type="number" value={form.unit_cost} onChange={set("unit_cost")} />
        </div>
        <InputField label={t("supply_chain.quantity")} type="number" value={form.quantity} onChange={set("quantity")} />
        <div className="grid grid-cols-2 gap-4">
          <InputField label={t("supply_chain.production_date")} type="date" value={form.production_date} onChange={set("production_date")} />
          <InputField label={t("supply_chain.expiry_date")} type="date" value={form.expiry_date} onChange={set("expiry_date")} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <InputField label="Copacker" value={form.copacker} onChange={set("copacker")} />
          <InputField label="Location" value={form.location} onChange={set("location")} />
        </div>
        <TextareaField label="Notes" value={form.notes} onChange={set("notes")} rows={2} />
        <div className="flex justify-end gap-3 pt-2">
          <SecondaryButton onClick={onClose}>{t("common.cancel")}</SecondaryButton>
          <GoldButton onClick={handleSave} disabled={saving || !form.quantity}>
            {saving ? t("common.loading") : t("common.save")}
          </GoldButton>
        </div>
      </div>
    </Modal>
  );
}

function AdjustModal({ batch, onClose, onSaved }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState("Sales adjustment");
  const [delta, setDelta] = useState(0);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    const newQty = Math.max(0, batch.quantity_available + parseInt(delta));
    try {
      const res = await fetch(`${API}/supply-chain/inventory/batches/${batch.batch_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity_available: newQty }),
      });
      if (!res.ok) throw new Error();
      onSaved();
    } catch {
      alert(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Adjust — ${batch.batch_id}`} onClose={onClose}>
      <div className="space-y-4">
        <InputField label="Current available" value={batch.quantity_available.toLocaleString("pt-BR") + " un"} readOnly />
        <InputField label="Adjustment (+/-)" type="number" value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="-18 or +500" />
        <SelectField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
          <option>Sales adjustment</option>
          <option>QC rejection</option>
          <option>Manual count</option>
        </SelectField>
        <div className="rounded-md p-4" style={{ background: "#F8F6F3", border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-xs text-we-gray">New available: <span className="font-mono font-medium text-we-black">{Math.max(0, batch.quantity_available + parseInt(delta || 0)).toLocaleString("pt-BR")} un</span></p>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <SecondaryButton onClick={onClose}>{t("common.cancel")}</SecondaryButton>
          <GoldButton onClick={handleSave} disabled={saving}>{saving ? t("common.loading") : t("common.save")}</GoldButton>
        </div>
      </div>
    </Modal>
  );
}

function BatchEditModal({ batch, onClose, onSaved }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState(batch.status);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch(`${API}/supply-chain/inventory/batches/${batch.batch_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      onSaved();
    } catch {
      alert(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Edit — ${batch.batch_id}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <InputField label="SKU" value={batch.sku_id} readOnly />
          <InputField label={t("supply_chain.batch_id")} value={batch.batch_id} readOnly />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <InputField label={t("supply_chain.production_date")} value={batch.production_date} readOnly />
          <InputField label={t("supply_chain.expiry_date")} value={batch.expiry_date} readOnly />
        </div>
        <SelectField label={t("common.status")} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="active">Active</option>
          <option value="warning">Warning</option>
          <option value="quarantine">Quarantine</option>
          <option value="depleted">Depleted</option>
        </SelectField>
        <div className="flex justify-end gap-3 pt-2">
          <SecondaryButton onClick={onClose}>{t("common.cancel")}</SecondaryButton>
          <GoldButton onClick={handleSave} disabled={saving}>{saving ? t("common.loading") : t("common.save")}</GoldButton>
        </div>
      </div>
    </Modal>
  );
}

function Inventory({ inventoryReport }) {
  const { t } = useTranslation();
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [adjusting, setAdjusting] = useState(null);
  const [editing, setEditing] = useState(null);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, pRes] = await Promise.all([
        fetch(`${API}/supply-chain/inventory`),
        fetch(`${API}/supply-chain/products`),
      ]);
      setBatches(await bRes.json());
      setProducts(await pRes.json());
    } catch {
      /* keep */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadBatches(); }, [loadBatches]);

  const STATUS_BADGE = { active: "active", warning: "warning", depleted: "inactive", quarantine: "error" };
  const STATUS_LABEL = { active: "Active", warning: "Warning", depleted: "Depleted", quarantine: "Quarantine" };

  return (
    <div className="space-y-8">
      {showAdd && <AddBatchModal onClose={() => setShowAdd(false)} onSaved={() => { setShowAdd(false); loadBatches(); }} products={products} />}
      {adjusting && <AdjustModal batch={adjusting} onClose={() => setAdjusting(null)} onSaved={() => { setAdjusting(null); loadBatches(); }} />}
      {editing && <BatchEditModal batch={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); loadBatches(); }} />}

      {/* Agent summary cards */}
      {inventoryReport ? (
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: t("supply_chain.total_units"), value: (inventoryReport.total_units ?? 0).toLocaleString("pt-BR"), sub: t("supply_chain.across_skus", { n: inventoryReport.skus?.length ?? 0 }) },
            { label: t("supply_chain.total_value"), value: formatCurrency(inventoryReport.total_value ?? 0), sub: t("supply_chain.at_cost") },
            { label: t("supply_chain.skus_normal"), value: inventoryReport.skus?.filter((s) => s.status === "normal").length ?? 0, color: "#4A9E6B" },
            { label: t("supply_chain.skus_alerting"), value: inventoryReport.skus?.filter((s) => s.status !== "normal").length ?? 0, color: "#8A3030" },
          ].map((m) => (
            <div key={m.label} className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
              <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{m.label}</p>
              <p className="font-display font-light text-3xl" style={{ color: m.color ?? "#1A1A1A" }}>{m.value}</p>
              {m.sub && <p className="font-sans text-xs text-we-mid-gray mt-2">{m.sub}</p>}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {METRICS.map((m) => (
            <div key={m.label} className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
              <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{m.label}</p>
              <p className="font-display font-light text-3xl text-we-black">{m.value}</p>
              <p className="font-sans text-xs text-we-mid-gray mt-2">{m.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* Agent SKU status table */}
      {inventoryReport?.skus?.length > 0 && (
        <section>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("supply_chain.agent_sku_status")}</p>
          <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
            <table className="w-full">
              <thead>
                <tr className="bg-we-soft-white">
                  {["SKU", t("supply_chain.quantity"), t("supply_chain.total_value_col"), t("common.status"), t("supply_chain.recommendation")].map((h) => (
                    <th key={h} className="px-5 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {inventoryReport.skus.map((s, i) => {
                  const statusColor = s.status === "normal" ? "#4A9E6B" : s.status === "low" ? "#8A6820" : "#8A3030";
                  const statusBg   = s.status === "normal" ? "#E8F5EE" : s.status === "low" ? "#F5EDD6" : "#F5E8E8";
                  return (
                    <tr key={s.sku_id} style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
                      <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{s.sku_id}</td>
                      <td className="px-5 py-4 font-mono text-sm text-we-black">{(s.quantity ?? 0).toLocaleString("pt-BR")} un</td>
                      <td className="px-5 py-4 font-mono text-xs text-we-gray">{formatCurrency(s.total_value ?? 0)}</td>
                      <td className="px-5 py-4">
                        <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: statusBg, color: statusColor, textTransform: "capitalize" }}>
                          {s.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-sans text-xs text-we-gray">{s.recommendation ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Batches table */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Inventory Batches</p>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-4 py-2.5 rounded"
          >
            <Plus size={12} /> {t("supply_chain.add_batch")}
          </button>
        </div>
        {loading ? (
          <p className="font-sans text-sm text-we-gray py-8 text-center">{t("common.loading")}</p>
        ) : (
          <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
            <table className="w-full">
              <thead>
                <tr className="bg-we-soft-white">
                  {["Batch ID", "SKU", t("supply_chain.production_date"), t("supply_chain.expiry_date"), "Available", t("supply_chain.unit_cost"), t("common.status"), t("common.actions")].map((h) => (
                    <th key={h} className="px-5 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {batches.map((b, i) => (
                  <tr key={b.id} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
                    <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{b.batch_id}</td>
                    <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{b.sku_id}</td>
                    <td className="px-5 py-4 font-sans text-xs text-we-gray">{b.production_date}</td>
                    <td className="px-5 py-4 font-sans text-xs text-we-gray">{b.expiry_date}</td>
                    <td className="px-5 py-4 font-mono text-sm text-we-black">{b.quantity_available.toLocaleString("pt-BR")} un</td>
                    <td className="px-5 py-4 font-mono text-xs text-we-gray">{formatCurrency(b.unit_cost)}</td>
                    <td className="px-5 py-4"><Badge status={STATUS_BADGE[b.status] ?? "inactive"} label={STATUS_LABEL[b.status] ?? b.status} /></td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => setEditing(b)} className="font-sans text-xs text-we-charcoal hover:text-we-gold px-2 py-1 rounded" style={{ border: "1px solid #E8E5E0" }}>
                          <Edit2 size={11} />
                        </button>
                        <button onClick={() => setAdjusting(b)} className="font-sans text-xs text-we-charcoal hover:text-we-gold px-2 py-1 rounded" style={{ border: "1px solid #E8E5E0" }}>
                          +/-
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Movement History */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">Movement History</p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Date", "SKU", "Type", "Quantity", "Reason", "Agent / User"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MOVEMENT_HISTORY.map((m, i) => {
                const ts = MOVEMENT_TYPE_STYLE[m.type] ?? {};
                return (
                  <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0", height: 52 }}>
                    <td className="px-6 py-3 font-sans text-xs text-we-gray whitespace-nowrap">{m.date}</td>
                    <td className="px-6 py-3 font-mono text-xs text-we-charcoal">{m.sku}</td>
                    <td className="px-6 py-3">
                      <span className="font-sans font-medium uppercase rounded" style={{ fontSize: 9, padding: "2px 8px", letterSpacing: "0.08em", background: ts.bg, color: ts.color }}>
                        {m.type}
                      </span>
                    </td>
                    <td className="px-6 py-3 font-mono text-sm text-we-black">{m.qty > 0 ? `+${m.qty}` : m.qty}</td>
                    <td className="px-6 py-3 font-sans text-xs text-we-gray">{m.reason}</td>
                    <td className="px-6 py-3 font-mono text-xs text-we-mid-gray">{m.actor}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Alert History */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">Alert History</p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Alert type", "SKU", "Triggered at", "Resolved", "Action taken"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ALERT_HISTORY.map((a, i) => (
                <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0", height: 52 }}>
                  <td className="px-6 py-3 font-sans text-sm text-we-charcoal">{a.type}</td>
                  <td className="px-6 py-3 font-mono text-xs text-we-charcoal">{a.sku}</td>
                  <td className="px-6 py-3 font-sans text-xs text-we-gray whitespace-nowrap">{a.triggered}</td>
                  <td className="px-6 py-3"><Badge status={a.resolved ? "active" : "error"} label={a.resolved ? "Yes" : "No"} /></td>
                  <td className="px-6 py-3 font-sans text-xs text-we-gray">{a.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ─── MODULE 3 — Suppliers ─────────────────────────────────────────────────────

function SupplierModal({ supplier, onClose, onSaved }) {
  const { t } = useTranslation();
  const isEdit = Boolean(supplier?.id);
  const [form, setForm] = useState({
    name: supplier?.name || "",
    type: supplier?.type || "ingredients",
    contact_name: supplier?.contact_name || "",
    email: supplier?.email || "",
    phone: supplier?.phone || "",
    whatsapp: supplier?.whatsapp || "",
    address: supplier?.address || "",
    city: supplier?.city || "",
    state: supplier?.state || "",
    category: supplier?.category || "",
    lead_time_days: supplier?.lead_time_days || "",
    moq: supplier?.moq || "",
    payment_terms: supplier?.payment_terms || "",
    price_per_unit: supplier?.price_per_unit || "",
    currency: supplier?.currency || "BRL",
    rating: supplier?.rating || "",
    notes: supplier?.notes || "",
  });
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const url = isEdit ? `${API}/supply-chain/suppliers/${supplier.id}` : `${API}/supply-chain/suppliers`;
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      onSaved();
    } catch {
      alert(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={isEdit ? supplier.name : t("supply_chain.add_supplier")} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <InputField label="Name" value={form.name} onChange={set("name")} />
          <SelectField label="Type" value={form.type} onChange={set("type")}>
            <option value="ingredients">Ingredients</option>
            <option value="packaging">Packaging</option>
            <option value="copacker">Copacker</option>
            <option value="logistics">Logistics</option>
          </SelectField>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <InputField label="Contact name" value={form.contact_name} onChange={set("contact_name")} />
          <InputField label="Email" type="email" value={form.email} onChange={set("email")} />
          <InputField label="Phone" value={form.phone} onChange={set("phone")} />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <InputField label="WhatsApp" value={form.whatsapp} onChange={set("whatsapp")} />
          <InputField label="City" value={form.city} onChange={set("city")} />
          <InputField label="State" value={form.state} onChange={set("state")} />
        </div>
        <InputField label="Address" value={form.address} onChange={set("address")} />
        <InputField label="Category" value={form.category} onChange={set("category")} />
        <div className="grid grid-cols-3 gap-4">
          <InputField label={`${t("supply_chain.lead_time")} (${t("supply_chain.lead_time_days")})`} type="number" value={form.lead_time_days} onChange={set("lead_time_days")} />
          <InputField label={t("supply_chain.moq")} value={form.moq} onChange={set("moq")} />
          <InputField label={t("supply_chain.payment_terms")} value={form.payment_terms} onChange={set("payment_terms")} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <InputField label="Price per unit" type="number" value={form.price_per_unit} onChange={set("price_per_unit")} />
          <InputField label="Rating (0–5)" type="number" value={form.rating} onChange={set("rating")} />
        </div>
        <TextareaField label="Notes" value={form.notes} onChange={set("notes")} rows={2} />
        <div className="flex justify-end gap-3 pt-2">
          <SecondaryButton onClick={onClose}>{t("common.cancel")}</SecondaryButton>
          <GoldButton onClick={handleSave} disabled={saving || !form.name}>
            {saving ? t("common.loading") : t("common.save")}
          </GoldButton>
        </div>
      </div>
    </Modal>
  );
}

function Suppliers({ supplierReport }) {
  const { t } = useTranslation();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | "new" | supplier object

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/supply-chain/suppliers`);
      setSuppliers(await res.json());
    } catch {
      /* keep */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (s) => {
    if (!window.confirm(`Deactivate "${s.name}"?`)) return;
    await fetch(`${API}/supply-chain/suppliers/${s.id}`, { method: "DELETE" });
    load();
  };

  const TYPE_LABEL = { ingredients: "Ingredients", packaging: "Packaging", copacker: "Copacker", logistics: "Logistics" };

  return (
    <div className="space-y-6">
      {modal && (
        <SupplierModal
          supplier={modal === "new" ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); }}
        />
      )}

      <div className="flex justify-end">
        <button
          onClick={() => setModal("new")}
          className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-4 py-2.5 rounded"
        >
          <Plus size={12} /> {t("supply_chain.add_supplier")}
        </button>
      </div>

      {loading ? (
        <p className="font-sans text-sm text-we-gray py-8 text-center">{t("common.loading")}</p>
      ) : (
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Supplier", "Type", "Contact", "Phone", t("supply_chain.lead_time"), t("supply_chain.moq"), t("supply_chain.payment_terms"), "Rating", t("common.status"), t("common.actions")].map((h) => (
                  <th key={h} className="px-5 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s, i) => (
                <tr key={s.id} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
                  <td className="px-5 py-4">
                    <p className="font-sans text-sm font-medium text-we-black">{s.name}</p>
                    <p className="font-sans text-xs text-we-gray">{s.city}, {s.state}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className="font-sans text-xs px-2 py-1 rounded" style={{ background: "#F8F6F3", color: "#3A3838", border: "1px solid #E8E5E0" }}>
                      {TYPE_LABEL[s.type] ?? s.type}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-sans text-sm text-we-charcoal">{s.contact_name}</td>
                  <td className="px-5 py-4 font-mono text-xs text-we-gray">{s.phone}</td>
                  <td className="px-5 py-4 font-mono text-xs text-we-black">{s.lead_time_days} {t("supply_chain.lead_time_days")}</td>
                  <td className="px-5 py-4 font-sans text-xs text-we-gray">{s.moq}</td>
                  <td className="px-5 py-4 font-sans text-xs text-we-gray">{s.payment_terms}</td>
                  <td className="px-5 py-4">
                    <span className="font-mono text-xs font-medium" style={{ color: s.rating >= 4.5 ? "#4A9E6B" : "#8A6820" }}>★ {parseFloat(s.rating).toFixed(1)}</span>
                  </td>
                  <td className="px-5 py-4"><Badge status="active" label="Active" /></td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => setModal(s)} className="font-sans text-xs text-we-charcoal hover:text-we-gold px-2 py-1 rounded" style={{ border: "1px solid #E8E5E0" }}>
                        <Edit2 size={11} />
                      </button>
                      <button onClick={() => handleDelete(s)} className="font-sans text-xs text-we-charcoal hover:text-red-600 px-2 py-1 rounded" style={{ border: "1px solid #E8E5E0" }}>
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Supplier scorecard from agent */}
      {supplierReport?.scorecards?.length > 0 && (
        <section>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("supply_chain.supplier_scorecard")}</p>
          <div className="grid grid-cols-2 gap-4">
            {supplierReport.scorecards.map((sc) => {
              const gradeColor = sc.grade === "A" ? "#4A9E6B" : sc.grade === "B" ? "#8A6820" : "#8A3030";
              return (
                <div key={sc.supplier_name} className="bg-we-pure-white rounded-md px-6 py-5 space-y-4" style={{ border: sc.flag ? "1.5px solid #F5C8C8" : "1px solid #E8E5E0" }}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-sans font-medium text-we-black" style={{ fontSize: 14 }}>{sc.supplier_name}</p>
                      <p className="font-sans text-xs text-we-gray mt-0.5">{sc.supplier_type}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display font-light text-2xl" style={{ color: gradeColor }}>{sc.grade}</p>
                      <p className="font-mono text-xs text-we-mid-gray">{sc.total_score}/100</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: t("supply_chain.delivery_rate"), pct: sc.delivery_rate_pct ?? 0 },
                      { label: t("supply_chain.lead_time_accuracy"), pct: sc.avg_lead_time_score ?? 0 },
                      { label: t("supply_chain.price_stability"), pct: sc.price_stability_score ?? 0 },
                    ].map((bar) => (
                      <div key={bar.label}>
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{bar.label}</p>
                          <span className="font-mono text-xs text-we-charcoal">{bar.pct.toFixed(0)}%</span>
                        </div>
                        <div className="h-1 bg-we-light-gray rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${bar.pct}%`, background: bar.pct >= 80 ? "#C9A84C" : bar.pct >= 60 ? "#E8B84C" : "#8A3030" }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="font-sans text-xs" style={{ color: sc.flag ? "#8A3030" : "#4A9E6B" }}>
                    {sc.flag && "⚠ "}{sc.recommendation}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

// ─── MODULE 4 — Purchase Orders ───────────────────────────────────────────────

const PO_STATUS_COLORS = {
  draft: { bg: "#F0EDE8", color: "#B0ADA8" },
  sent: { bg: "#EBF0F8", color: "#3A5A8A" },
  confirmed: { bg: "#F5EDD6", color: "#8A6820" },
  delivered: { bg: "#E8F5EE", color: "#4A9E6B" },
  cancelled: { bg: "#F5E8E8", color: "#8A3030" },
  pending: { bg: "#F5EDD6", color: "#8A6820" },
};

function POStatusBadge({ status }) {
  const s = PO_STATUS_COLORS[status] ?? PO_STATUS_COLORS.draft;
  return (
    <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: s.bg, color: s.color, textTransform: "capitalize" }}>
      {status}
    </span>
  );
}

function NewPOModal({ onClose, onSaved, suppliers }) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    supplier_id: "",
    supplier_name: "",
    sku_id: "",
    item_description: "",
    quantity: "",
    unit: "unidades",
    unit_price: "",
    payment_terms: "",
    expected_delivery: "",
    notes: "",
    status: "draft",
  });
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => {
    const val = e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: val };
      if (key === "supplier_id") {
        const s = suppliers.find((x) => x.id === val);
        if (s) {
          next.supplier_name = s.name;
          next.payment_terms = s.payment_terms;
        }
      }
      return next;
    });
  };

  const total = (parseFloat(form.quantity) || 0) * (parseFloat(form.unit_price) || 0);

  const handleCreate = async (sendNow) => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/supply-chain/purchase-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          quantity: parseFloat(form.quantity),
          unit_price: parseFloat(form.unit_price),
          status: sendNow ? "sent" : "draft",
        }),
      });
      if (!res.ok) throw new Error();
      onSaved();
    } catch {
      alert(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  const STEPS = [t("supply_chain.po_step_supplier"), t("supply_chain.po_step_pricing"), t("supply_chain.po_step_review")];

  return (
    <Modal title={t("supply_chain.new_po")} onClose={onClose} wide>
      <StepDots steps={STEPS} current={step} />
      {step === 0 && (
        <div className="space-y-4">
          <SelectField label="Supplier" value={form.supplier_id} onChange={set("supplier_id")}>
            <option value="">— select supplier —</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </SelectField>
          <InputField label="Item description" value={form.item_description} onChange={set("item_description")} />
          <SelectField label="SKU (optional)" value={form.sku_id} onChange={set("sku_id")}>
            <option value="">— none —</option>
            {SKU_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.id} — {s.name}</option>)}
          </SelectField>
          <div className="flex justify-end pt-2">
            <GoldButton onClick={() => setStep(1)} disabled={!form.supplier_id || !form.item_description}>
              Next →
            </GoldButton>
          </div>
        </div>
      )}
      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Quantity" type="number" value={form.quantity} onChange={set("quantity")} />
            <InputField label="Unit" value={form.unit} onChange={set("unit")} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Unit price (R$)" type="number" value={form.unit_price} onChange={set("unit_price")} />
            <div>
              <label className="block font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1.5">Total</label>
              <div style={{ height: 44, border: "1px solid #E8E5E0", borderRadius: 4, background: "#F8F6F3", display: "flex", alignItems: "center", padding: "0 12px" }}>
                <span className="font-mono text-sm font-medium text-we-black">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <InputField label={t("supply_chain.payment_terms")} value={form.payment_terms} onChange={set("payment_terms")} />
            <InputField label={t("supply_chain.expected_delivery")} type="date" value={form.expected_delivery} onChange={set("expected_delivery")} />
          </div>
          <div className="flex justify-between pt-2">
            <SecondaryButton onClick={() => setStep(0)}>← Back</SecondaryButton>
            <GoldButton onClick={() => setStep(2)} disabled={!form.quantity || !form.unit_price}>Next →</GoldButton>
          </div>
        </div>
      )}
      {step === 2 && (
        <div className="space-y-4">
          <div className="rounded-md p-5 space-y-3" style={{ background: "#F8F6F3", border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">Summary</p>
            {[
              ["Supplier", form.supplier_name],
              ["Item", form.item_description],
              ["SKU", form.sku_id || "—"],
              ["Quantity", `${parseFloat(form.quantity).toLocaleString("pt-BR")} ${form.unit}`],
              ["Unit price", formatCurrency(parseFloat(form.unit_price))],
              ["Total", formatCurrency(total)],
              [t("supply_chain.payment_terms"), form.payment_terms],
              [t("supply_chain.expected_delivery"), form.expected_delivery || "—"],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between">
                <span className="font-sans text-xs text-we-gray">{label}</span>
                <span className="font-mono text-xs font-medium text-we-black">{val}</span>
              </div>
            ))}
          </div>
          <TextareaField label="Notes" value={form.notes} onChange={set("notes")} rows={2} />
          <div className="flex justify-between pt-2">
            <SecondaryButton onClick={() => setStep(1)}>← Back</SecondaryButton>
            <div className="flex gap-2">
              <SecondaryButton onClick={() => handleCreate(false)} disabled={saving}>{t("supply_chain.create_draft")}</SecondaryButton>
              <GoldButton onClick={() => handleCreate(true)} disabled={saving}>{saving ? t("common.loading") : t("supply_chain.create_send")}</GoldButton>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function PurchaseOrders() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [oRes, sRes] = await Promise.all([
        fetch(`${API}/supply-chain/purchase-orders`),
        fetch(`${API}/supply-chain/suppliers`),
      ]);
      setOrders(await oRes.json());
      setSuppliers(await sRes.json());
    } catch {
      /* keep */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleStatusChange = async (po, status) => {
    await fetch(`${API}/supply-chain/purchase-orders/${po.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  };

  const handleDelete = async (po) => {
    if (!window.confirm(`Delete PO ${po.po_number}?`)) return;
    await fetch(`${API}/supply-chain/purchase-orders/${po.id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-6">
      {showNew && (
        <NewPOModal suppliers={suppliers} onClose={() => setShowNew(false)} onSaved={() => { setShowNew(false); load(); }} />
      )}

      <div className="flex justify-end">
        <button
          onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-4 py-2.5 rounded"
        >
          <Plus size={12} /> {t("supply_chain.new_po")}
        </button>
      </div>

      {loading ? (
        <p className="font-sans text-sm text-we-gray py-8 text-center">{t("common.loading")}</p>
      ) : (
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {[t("supply_chain.po_number"), "Supplier", "Item", "Qty", "Total", t("common.status"), t("supply_chain.expected_delivery"), t("common.actions")].map((h) => (
                  <th key={h} className="px-5 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((po, i) => (
                <tr key={po.id} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
                  <td className="px-5 py-4 font-mono text-xs font-medium text-we-black">{po.po_number}</td>
                  <td className="px-5 py-4 font-sans text-sm text-we-charcoal">{po.supplier_name}</td>
                  <td className="px-5 py-4 font-sans text-xs text-we-gray max-w-xs truncate">{po.item_description}</td>
                  <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{parseFloat(po.quantity).toLocaleString("pt-BR")}</td>
                  <td className="px-5 py-4 font-mono text-sm text-we-black">{formatCurrency(parseFloat(po.total))}</td>
                  <td className="px-5 py-4"><POStatusBadge status={po.status} /></td>
                  <td className="px-5 py-4 font-sans text-xs text-we-gray">{po.expected_delivery || "—"}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1">
                      <select
                        value={po.status}
                        onChange={(e) => handleStatusChange(po, e.target.value)}
                        style={{ height: 32, border: "1px solid #E8E5E0", borderRadius: 4, fontSize: 11, padding: "0 6px", fontFamily: "inherit", cursor: "pointer" }}
                      >
                        <option value="draft">Draft</option>
                        <option value="sent">Sent</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button onClick={() => handleDelete(po)} className="px-2 py-1 rounded hover:text-red-600" style={{ border: "1px solid #E8E5E0", color: "#B0ADA8" }}>
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Production ───────────────────────────────────────────────────────────────

function Production({ productionReport }) {
  const { t } = useTranslation();

  if (!productionReport) {
    return <p className="font-sans text-sm text-we-gray py-12 text-center">{t("supply_chain.run_agents_hint")}</p>;
  }

  const skus = productionReport.skus ?? [];
  const urgent = skus.filter((s) => s.urgency === "immediate" || s.urgency === "soon");

  const URGENCY_STYLE = {
    immediate: { bg: "#F5E8E8", color: "#8A3030", label: t("supply_chain.urgency_immediate") },
    soon:      { bg: "#F5EDD6", color: "#8A6820", label: t("supply_chain.urgency_soon") },
    planned:   { bg: "#E8F5EE", color: "#4A9E6B", label: t("supply_chain.urgency_planned") },
  };

  return (
    <div className="space-y-8">
      {urgent.length > 0 && (
        <div className="rounded-md px-5 py-3 flex items-center gap-3" style={{ background: "#FEF3E2", border: "1px solid #F5C87A" }}>
          <span className="font-sans text-sm font-medium" style={{ color: "#8A6820" }}>
            ⚠ {urgent.length} SKU{urgent.length > 1 ? "s" : ""} {t("supply_chain.need_production_soon")}:
          </span>
          <span className="font-mono text-xs" style={{ color: "#8A6820" }}>{urgent.map((s) => s.sku_id).join(", ")}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {skus.map((s) => {
          const us = URGENCY_STYLE[s.urgency] ?? URGENCY_STYLE.planned;
          return (
            <div key={s.sku_id} className="bg-we-pure-white rounded-md px-6 py-5 space-y-4" style={{ border: "1px solid #E8E5E0" }}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-xs text-we-mid-gray">{s.sku_id}</p>
                  <p className="font-sans font-medium text-we-black mt-0.5" style={{ fontSize: 14 }}>{s.product_name ?? s.sku_id}</p>
                </div>
                <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: us.bg, color: us.color }}>{us.label}</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1">{t("supply_chain.daily_velocity")}</p>
                  <p className="font-display font-light text-xl text-we-black">{(s.daily_velocity ?? 0).toFixed(0)} <span className="font-sans text-xs text-we-gray">un/d</span></p>
                </div>
                <div>
                  <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1">{t("supply_chain.days_of_stock")}</p>
                  <p className="font-display font-light text-xl" style={{ color: (s.days_of_stock ?? 99) < 14 ? "#8A3030" : "#1A1A1A" }}>{s.days_of_stock ?? "—"} d</p>
                </div>
                <div>
                  <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1">{t("supply_chain.batch_size")}</p>
                  <p className="font-display font-light text-xl text-we-black">{(s.suggested_batch_size ?? 0).toLocaleString("pt-BR")}</p>
                </div>
              </div>
              {s.suggested_start_date && (
                <p className="font-sans text-xs text-we-gray">
                  {t("supply_chain.suggested_start")}: <span className="font-medium text-we-charcoal">{s.suggested_start_date}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Copacker tab ─────────────────────────────────────────────────────────────

function Copacker({ copackerReport }) {
  const { t } = useTranslation();

  if (!copackerReport) {
    return <p className="font-sans text-sm text-we-gray py-12 text-center">{t("supply_chain.run_agents_hint")}</p>;
  }

  const batches = copackerReport.batch_reports ?? [];
  const alerts = copackerReport.alerts ?? [];

  return (
    <div className="space-y-8">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: t("supply_chain.batches_analyzed"), value: copackerReport.batches_analyzed ?? 0 },
          { label: t("supply_chain.avg_yield"), value: `${copackerReport.avg_yield_pct ?? 0}%`, color: (copackerReport.avg_yield_pct ?? 100) >= 95 ? "#4A9E6B" : "#8A3030" },
          { label: t("supply_chain.copacker_alerts"), value: alerts.length, color: alerts.length > 0 ? "#8A3030" : "#4A9E6B" },
        ].map((c) => (
          <div key={c.label} className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{c.label}</p>
            <p className="font-display font-light text-3xl" style={{ color: c.color ?? "#1A1A1A" }}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => (
            <div key={i} className="flex items-center gap-3 rounded-md px-4 py-3" style={{ background: a.type === "low_yield" ? "#F5E8E8" : "#FEF3E2", border: `1px solid ${a.type === "low_yield" ? "#F5C8C8" : "#F5C87A"}` }}>
              <span className="font-sans text-xs" style={{ color: a.type === "low_yield" ? "#8A3030" : "#8A6820" }}>{a.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Batch table */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("supply_chain.batch_reports")}</p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["PO", "SKU", t("supply_chain.ordered"), t("supply_chain.received"), t("supply_chain.rejected"), t("supply_chain.yield_rate"), t("supply_chain.cost_variance"), "Status"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {batches.map((b, i) => {
                const yieldOk = b.yield_ok;
                const costOk  = b.cost_variance_ok;
                return (
                  <tr key={b.po_number ?? i} style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
                    <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{b.po_number}</td>
                    <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{b.sku_id}</td>
                    <td className="px-5 py-4 font-mono text-xs text-we-gray">{(b.ordered_qty ?? 0).toLocaleString("pt-BR")}</td>
                    <td className="px-5 py-4 font-mono text-xs text-we-gray">{(b.received_qty ?? 0).toLocaleString("pt-BR")}</td>
                    <td className="px-5 py-4 font-mono text-xs" style={{ color: b.rejected_qty > 0 ? "#8A3030" : "#8A8A8A" }}>{b.rejected_qty ?? 0}</td>
                    <td className="px-5 py-4">
                      <span style={{ fontFamily: "DM Mono, monospace", fontSize: 12, color: yieldOk ? "#4A9E6B" : "#8A3030", fontWeight: 600 }}>{b.yield_rate_pct}%</span>
                    </td>
                    <td className="px-5 py-4">
                      <span style={{ fontFamily: "DM Mono, monospace", fontSize: 12, color: costOk ? "#4A9E6B" : "#8A3030", fontWeight: 600 }}>
                        {b.cost_variance_pct > 0 ? "+" : ""}{b.cost_variance_pct}%
                      </span>
                    </td>
                    <td className="px-5 py-4 font-sans text-xs text-we-gray capitalize">{b.status}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ─── Agent Log tab ────────────────────────────────────────────────────────────

function AgentLogTab() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState([]);
  const [logLoading, setLogLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLogLoading(true);
    try {
      const res = await fetch(`${API}/supply-chain/agents/log`);
      const data = await res.json();
      setLogs(data.logs ?? []);
    } catch { /* keep */ } finally {
      setLogLoading(false);
    }
  }, []);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <p className="font-sans text-sm text-we-gray">
          <span className="font-medium text-we-black">{logs.length}</span> {t("supply_chain.executions_logged")}
        </p>
        <button onClick={fetchLogs} className="font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded" style={{ border: "1px solid #E8E5E0" }}>
          ↻ {t("common.refresh")}
        </button>
      </div>
      {logLoading ? (
        <p className="font-sans text-sm text-we-gray py-8 text-center">{t("common.loading")}</p>
      ) : logs.length === 0 ? (
        <p className="font-sans text-sm text-we-gray py-8 text-center">{t("supply_chain.run_agents_hint")}</p>
      ) : (
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {[t("common.timestamp"), "Agent", t("common.department"), t("common.status"), t("common.summary")].map((h) => (
                  <th key={h} className="px-5 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((l, i) => {
                const statusColor = l.status === "ok" ? "#4A9E6B" : l.status === "warning" ? "#8A6820" : "#8A3030";
                const statusBg    = l.status === "ok" ? "#E8F5EE" : l.status === "warning" ? "#F5EDD6" : "#F5E8E8";
                return (
                  <tr key={i} style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
                    <td className="px-5 py-4 font-mono text-xs text-we-gray whitespace-nowrap">{l.timestamp?.replace("T", " ").slice(0, 19)}</td>
                    <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{l.agent}</td>
                    <td className="px-5 py-4 font-sans text-xs text-we-gray">{l.department}</td>
                    <td className="px-5 py-4">
                      <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: statusBg, color: statusColor, textTransform: "capitalize" }}>{l.status}</span>
                    </td>
                    <td className="px-5 py-4 font-sans text-xs text-we-gray">{l.summary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Tab definitions ──────────────────────────────────────────────────────────

const TABS = [
  { id: "products_costs",  key: "supply_chain.tab_products_costs" },
  { id: "inventory",       key: "supply_chain.tab_inventory" },
  { id: "suppliers",       key: "supply_chain.tab_suppliers" },
  { id: "purchase_orders", key: "supply_chain.tab_purchase_orders" },
  { id: "production",      key: "supply_chain.tab_production" },
  { id: "copacker",        key: "supply_chain.tab_copacker" },
  { id: "agent_log",       key: "supply_chain.tab_agent_log" },
];

// ─── Main component ───────────────────────────────────────────────────────────

export default function SupplyChain() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("products_costs");
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [inventoryReport, setInventoryReport] = useState(null);
  const [expiryReport, setExpiryReport] = useState(null);
  const [productionReport, setProductionReport] = useState(null);
  const [copackerReport, setCopackerReport] = useState(null);
  const [supplierReport, setSupplierReport] = useState(null);
  const [expiryDismissed, setExpiryDismissed] = useState(false);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const fetchSCAgentData = useCallback(async () => {
    try {
      const res = await fetch(`${API}/supply-chain/agents/run-all`);
      const data = await res.json();
      if (data.inventory)          setInventoryReport(data.inventory);
      if (data.expiry)             setExpiryReport(data.expiry);
      if (data.production_schedule) setProductionReport(data.production_schedule);
      if (data.copacker)           setCopackerReport(data.copacker);
      if (data.supplier_scorecard) setSupplierReport(data.supplier_scorecard);
    } catch { /* keep */ }
  }, []);

  useEffect(() => { fetchSCAgentData(); }, [fetchSCAgentData]);

  const runSCAgents = async () => {
    setAgentsLoading(true);
    try {
      const res = await fetch(`${API}/supply-chain/agents/run-all`, { method: "POST" });
      const data = await res.json();
      if (data.status === "ok") {
        showToast(t("supply_chain.agents_completed"));
        await fetchSCAgentData();
      } else {
        showToast(t("supply_chain.agents_failed"));
      }
    } catch {
      showToast(t("supply_chain.agents_failed"));
    } finally {
      setAgentsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 99, background: "#F5EDD6", color: "#8A6820", border: "1px solid #E8D5A0", borderRadius: 6, padding: "12px 20px", fontFamily: "DM Sans, sans-serif", fontSize: 13 }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-wide text-we-black">{t("supply_chain.title")}</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">{t("supply_chain.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={runSCAgents}
            disabled={agentsLoading}
            className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase px-4 py-2.5 rounded transition-colors"
            style={{ border: `1px solid ${agentsLoading ? "#E8E5E0" : "#C9A84C"}`, color: agentsLoading ? "#B0ADA8" : "#C9A84C", background: "transparent", cursor: agentsLoading ? "not-allowed" : "pointer" }}
          >
            {agentsLoading ? t("common.loading") : "▷ " + t("supply_chain.run_agents")}
          </button>
          <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2.5 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
            <Filter size={13} /> {t("common.filter")}
          </button>
          <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 py-2.5 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
            <Download size={13} />
          </button>
        </div>
      </div>

      {/* Critical alert */}
      <div className="bg-we-pure-white rounded-md px-6 py-5 flex items-center gap-6" style={{ border: "1.5px solid #E8D5A0" }}>
        <div className="w-2 h-12 rounded bg-[#8A3030] shrink-0" />
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <p className="font-sans text-sm font-medium text-we-black">{CRITICAL_SKU.name}</p>
            <Badge status="error" label={t("supply_chain.critical_stock")} />
          </div>
          <p className="font-sans text-xs text-we-gray">
            SKU: <span className="font-mono">{CRITICAL_SKU.sku}</span> ·
            Estoque atual: <span className="font-medium text-[#8A3030]">{CRITICAL_SKU.stock.toLocaleString("pt-BR")} un</span> de {CRITICAL_SKU.capacity.toLocaleString("pt-BR")} ·
            Próximo lote: {CRITICAL_SKU.nextBatch} · Lead time: {CRITICAL_SKU.leadTime}
          </p>
        </div>
        <button className="font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded whitespace-nowrap" style={{ border: "1px solid #E8E5E0" }}>
          {t("supply_chain.reorder")}
        </button>
      </div>

      {/* Expiry alert banner */}
      {!expiryDismissed && expiryReport?.at_risk_batches?.length > 0 && (
        <div className="flex items-center gap-4 rounded-md px-5 py-3" style={{ background: "#FEF3E2", border: "1px solid #F5C87A" }}>
          <span className="font-sans text-sm font-medium" style={{ color: "#8A6820" }}>
            ⚠ {t("supply_chain.expiry_alert")} — {expiryReport.at_risk_batches.length} {t("supply_chain.batches_at_risk")}
          </span>
          <div className="flex-1 font-sans text-xs" style={{ color: "#8A6820" }}>
            {expiryReport.at_risk_batches.slice(0, 3).map((b) => b.sku_id || b.batch_id).join(", ")}
            {expiryReport.at_risk_batches.length > 3 && ` +${expiryReport.at_risk_batches.length - 3} more`}
          </div>
          <button onClick={() => setExpiryDismissed(true)} className="text-we-mid-gray hover:text-we-black">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`font-sans text-sm px-5 pb-3 tracking-wide transition-colors ${
              activeTab === tab.id
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            {t(tab.key)}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "products_costs"  && <ProductsCosts />}
      {activeTab === "inventory"       && <Inventory inventoryReport={inventoryReport} />}
      {activeTab === "suppliers"       && <Suppliers supplierReport={supplierReport} />}
      {activeTab === "purchase_orders" && <PurchaseOrders />}
      {activeTab === "production"      && <Production productionReport={productionReport} />}
      {activeTab === "copacker"        && <Copacker copackerReport={copackerReport} />}
      {activeTab === "agent_log"       && <AgentLogTab />}

      <p className="font-sans text-2xs text-we-mid-gray tracking-widest uppercase text-right">
        Water Ever Supply Chain · v5.0.0
      </p>
    </div>
  );
}
