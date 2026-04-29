import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search, GitBranch, ShoppingCart, Plus, Mail, X, ChevronRight, Download, Send, Loader2 } from "lucide-react";
import Badge from "../components/ui/Badge";
import LeadGeneration from "./LeadGeneration";
import { formatCurrency, phoneToWhatsApp } from "../utils/format";

const API = "http://localhost:5002/api";

// ─── Shared input style ───────────────────────────────────────────────────────

const INPUT_S = {
  height: 36,
  border: "1px solid #D0C5B2",
  borderRadius: 4,
  padding: "0 10px",
  fontFamily: "inherit",
  fontSize: 13,
  color: "#1A1A1A",
  background: "#FFFFFF",
  outline: "none",
  width: "100%",
  boxSizing: "border-box",
};

const SELECT_S = { ...INPUT_S, cursor: "pointer" };

function InputField({ label, value, onChange, type = "text", placeholder = "", readOnly = false }) {
  return (
    <div>
      <label className="block font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1.5">{label}</label>
      <input type={type} value={value ?? ""} onChange={onChange} placeholder={placeholder} readOnly={readOnly}
        style={{ ...INPUT_S, height: 44, background: readOnly ? "#F8F6F3" : "#FFFFFF" }}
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
      <select value={value ?? ""} onChange={onChange}
        style={{ ...SELECT_S, height: 44 }}
        onFocus={(e) => { e.target.style.borderColor = "#C9A84C"; }}
        onBlur={(e) => { e.target.style.borderColor = "#D0C5B2"; }}
      >
        {children}
      </select>
    </div>
  );
}

function GoldButton({ children, onClick, disabled = false }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{
        height: 44, background: disabled ? "#E8E5E0" : "#C9A84C", color: disabled ? "#B0ADA8" : "#FFFFFF",
        border: "none", borderRadius: 4, padding: "0 24px", fontFamily: "inherit",
        fontSize: 12, letterSpacing: "0.12em", textTransform: "uppercase",
        cursor: disabled ? "not-allowed" : "pointer", fontWeight: 500,
      }}
    >
      {children}
    </button>
  );
}

function SecondaryButton({ children, onClick, disabled = false }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{
        height: 44, background: "transparent", color: "#3A3838",
        border: "1px solid #E8E5E0", borderRadius: 4, padding: "0 20px",
        fontFamily: "inherit", fontSize: 12, letterSpacing: "0.12em",
        textTransform: "uppercase", cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      {children}
    </button>
  );
}

// ─── Step indicator ───────────────────────────────────────────────────────────

function StepDots({ steps, current }) {
  return (
    <div className="flex items-center gap-2 mb-6">
      {steps.map((label, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: i === current ? "#C9A84C" : i < current ? "#3A3838" : "#D0C5B2", transition: "background 0.2s" }} />
            <span className="font-sans text-2xs uppercase tracking-widest" style={{ color: i === current ? "#C9A84C" : "#B0ADA8" }}>{label}</span>
          </div>
          {i < steps.length - 1 && <div style={{ width: 20, height: 1, background: "#E8E5E0" }} />}
        </div>
      ))}
    </div>
  );
}

// ─── Modal shell ──────────────────────────────────────────────────────────────

function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.4)" }}>
      <div className="bg-we-pure-white rounded-md overflow-y-auto"
        style={{ border: "1px solid #E8E5E0", width: wide ? 680 : 520, maxWidth: "calc(100vw - 32px)", maxHeight: "calc(100vh - 48px)" }}>
        <div className="flex items-center justify-between px-8 py-5" style={{ borderBottom: "1px solid #E8E5E0" }}>
          <p className="font-sans font-medium text-we-black tracking-wide" style={{ fontSize: 14 }}>{title}</p>
          <button onClick={onClose} className="text-we-mid-gray hover:text-we-black transition-colors"><X size={16} /></button>
        </div>
        <div className="px-8 py-6">{children}</div>
      </div>
    </div>
  );
}

// ─── Status badges ────────────────────────────────────────────────────────────

const ORDER_STATUS_COLORS = {
  processing: { bg: "#F5EDD6", color: "#8A6820" },
  shipped:    { bg: "#EBF0F8", color: "#3A5A8A" },
  delivered:  { bg: "#E8F5EE", color: "#4A9E6B" },
  cancelled:  { bg: "#F5E8E8", color: "#8A3030" },
};

function OrderStatusBadge({ status }) {
  const s = ORDER_STATUS_COLORS[status] ?? { bg: "#F0EDE8", color: "#B0ADA8" };
  return (
    <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: s.bg, color: s.color, textTransform: "capitalize" }}>
      {status}
    </span>
  );
}

const PAYMENT_BADGE = {
  paid:    { bg: "#E8F5EE", color: "#4A9E6B" },
  pending: { bg: "#F5EDD6", color: "#8A6820" },
};

function PaymentBadge({ status }) {
  const s = PAYMENT_BADGE[status] ?? { bg: "#F0EDE8", color: "#B0ADA8" };
  return (
    <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, background: s.bg, color: s.color, textTransform: "capitalize" }}>
      {status}
    </span>
  );
}

// ─── SKU options ──────────────────────────────────────────────────────────────

const SKU_OPTIONS = [
  { id: "WE-001", name: "Noir Citrus 269ml", price_d2c: 18.90, price_b2b: 12.90 },
  { id: "WE-002", name: "Pure Mineral 269ml", price_d2c: 17.90, price_b2b: 11.90 },
  { id: "WE-003", name: "Soft Bergamot 269ml", price_d2c: 19.90, price_b2b: 13.90 },
];

// ─── New Order Modal ──────────────────────────────────────────────────────────

function NewOrderModal({ onClose, onSaved }) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    customer_type: "b2b",
    customer_name: "",
    customer_id: "",
    channel: "b2b_direct",
    items: [{ sku_id: "WE-001", quantity: 1, unit_price: 12.90 }],
    payment_method: "pix",
    payment_status: "pending",
    shipping_address: "",
    city: "",
    state: "",
    expected_delivery: "",
    notes: "",
    discount_pct: 0,
  });
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => {
    const val = e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: val };
      if (key === "customer_type") {
        next.channel = val === "b2b" ? "b2b_direct" : "d2c_ecommerce";
        next.items = [{ sku_id: "WE-001", quantity: 1, unit_price: val === "b2b" ? 12.90 : 18.90 }];
      }
      return next;
    });
  };

  const updateItem = (idx, key, val) => {
    setForm((f) => {
      const items = [...f.items];
      items[idx] = { ...items[idx], [key]: val };
      if (key === "sku_id") {
        const sku = SKU_OPTIONS.find((s) => s.id === val);
        if (sku) items[idx].unit_price = f.customer_type === "b2b" ? sku.price_b2b : sku.price_d2c;
      }
      return { ...f, items };
    });
  };

  const addItem = () => setForm((f) => ({
    ...f,
    items: [...f.items, { sku_id: "WE-002", quantity: 1, unit_price: f.customer_type === "b2b" ? 11.90 : 17.90 }],
  }));

  const removeItem = (idx) => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));

  const subtotal = form.items.reduce((s, it) => s + (parseFloat(it.quantity) || 0) * (parseFloat(it.unit_price) || 0), 0);
  const discountVal = subtotal * (parseFloat(form.discount_pct) || 0) / 100;
  const total = subtotal - discountVal;

  const handleCreate = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: form.items.map((it) => ({ ...it, qty: parseInt(it.quantity), unit_price: parseFloat(it.unit_price) })),
          discount_pct: parseFloat(form.discount_pct) || 0,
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

  const STEPS = [t("sales.order_step_customer"), t("sales.order_step_products"), t("sales.order_step_details")];

  return (
    <Modal title={t("sales.new_order")} onClose={onClose} wide>
      <StepDots steps={STEPS} current={step} />

      {/* Step 0 — Customer & Channel */}
      {step === 0 && (
        <div className="space-y-4">
          {/* B2B / D2C toggle */}
          <div>
            <label className="block font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-2">{t("sales.customer_type")}</label>
            <div className="flex gap-2">
              {["b2b", "d2c"].map((type) => (
                <button key={type} onClick={() => set("customer_type")({ target: { value: type } })}
                  style={{
                    height: 40, padding: "0 20px", borderRadius: 4, fontFamily: "inherit", fontSize: 12,
                    letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer",
                    background: form.customer_type === type ? "#1A1A1A" : "transparent",
                    color: form.customer_type === type ? "#FFFFFF" : "#3A3838",
                    border: "1px solid #E8E5E0",
                  }}
                >
                  {type.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <InputField label={t("common.search")} value={form.customer_name} onChange={set("customer_name")} placeholder="Customer name..." />
          <SelectField label="Channel" value={form.channel} onChange={set("channel")}>
            {form.customer_type === "b2b" ? (
              <option value="b2b_direct">B2B Direct</option>
            ) : (
              <>
                <option value="d2c_ecommerce">D2C E-commerce</option>
                <option value="d2c_instagram">D2C Instagram</option>
                <option value="d2c_tiktok">D2C TikTok</option>
                <option value="d2c_whatsapp">D2C WhatsApp</option>
              </>
            )}
          </SelectField>
          <div className="flex justify-end pt-2">
            <GoldButton onClick={() => setStep(1)} disabled={!form.customer_name}>Next →</GoldButton>
          </div>
        </div>
      )}

      {/* Step 1 — Products */}
      {step === 1 && (
        <div className="space-y-4">
          {form.items.map((item, idx) => (
            <div key={idx} className="rounded-md p-4 space-y-3" style={{ border: "1px solid #E8E5E0", background: "#FAFAF9" }}>
              <div className="flex items-center justify-between">
                <span className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Item {idx + 1}</span>
                {form.items.length > 1 && (
                  <button onClick={() => removeItem(idx)} className="text-we-mid-gray hover:text-red-600"><X size={13} /></button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <SelectField label="SKU" value={item.sku_id} onChange={(e) => updateItem(idx, "sku_id", e.target.value)}>
                  {SKU_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.id}</option>)}
                </SelectField>
                <InputField label="Quantity" type="number" value={item.quantity} onChange={(e) => updateItem(idx, "quantity", e.target.value)} />
                <InputField label="Unit price (R$)" type="number" value={item.unit_price} onChange={(e) => updateItem(idx, "unit_price", e.target.value)} />
              </div>
            </div>
          ))}
          <button onClick={addItem} style={{ fontFamily: "inherit", fontSize: 12, color: "#8A6820", background: "transparent", border: "1px dashed #D0C5B2", borderRadius: 4, padding: "8px 16px", cursor: "pointer" }}>
            + Add another SKU
          </button>
          <div className="rounded-md p-4" style={{ background: "#F8F6F3", border: "1px solid #E8E5E0" }}>
            <div className="flex justify-between">
              <span className="font-sans text-xs text-we-gray">Subtotal</span>
              <span className="font-mono text-sm font-medium text-we-black">{formatCurrency(subtotal)}</span>
            </div>
          </div>
          <div className="flex justify-between pt-2">
            <SecondaryButton onClick={() => setStep(0)}>← Back</SecondaryButton>
            <GoldButton onClick={() => setStep(2)}>Next →</GoldButton>
          </div>
        </div>
      )}

      {/* Step 2 — Order Details */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <SelectField label={t("sales.payment_method")} value={form.payment_method} onChange={set("payment_method")}>
              <option value="pix">PIX</option>
              <option value="credit_card">Credit Card</option>
              <option value="boleto">Boleto</option>
              <option value="invoice">Invoice</option>
            </SelectField>
            <SelectField label={t("sales.payment_status")} value={form.payment_status} onChange={set("payment_status")}>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
            </SelectField>
          </div>
          <InputField label={t("sales.shipping_address")} value={form.shipping_address} onChange={set("shipping_address")} />
          <div className="grid grid-cols-2 gap-4">
            <InputField label="City" value={form.city} onChange={set("city")} />
            <InputField label="State" value={form.state} onChange={set("state")} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <InputField label={t("sales.expected_delivery")} type="date" value={form.expected_delivery} onChange={set("expected_delivery")} />
            <InputField label="Discount %" type="number" value={form.discount_pct} onChange={set("discount_pct")} />
          </div>

          {/* Summary */}
          <div className="rounded-md p-4 space-y-2" style={{ background: "#F8F6F3", border: "1px solid #E8E5E0" }}>
            <div className="flex justify-between">
              <span className="font-sans text-xs text-we-gray">Subtotal</span>
              <span className="font-mono text-xs">{formatCurrency(subtotal)}</span>
            </div>
            {discountVal > 0 && (
              <div className="flex justify-between">
                <span className="font-sans text-xs text-we-gray">Discount ({form.discount_pct}%)</span>
                <span className="font-mono text-xs" style={{ color: "#8A3030" }}>− {formatCurrency(discountVal)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1" style={{ borderTop: "1px solid #E8E5E0" }}>
              <span className="font-sans text-sm font-medium text-we-black">Total</span>
              <span className="font-mono text-sm font-medium text-we-black">{formatCurrency(total)}</span>
            </div>
          </div>

          <div>
            <label className="block font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1.5">Notes</label>
            <textarea value={form.notes} onChange={set("notes")} rows={2}
              style={{ ...INPUT_S, height: "auto", padding: "10px", resize: "vertical" }}
              onFocus={(e) => { e.target.style.borderColor = "#C9A84C"; }}
              onBlur={(e) => { e.target.style.borderColor = "#D0C5B2"; }}
            />
          </div>

          <div className="flex justify-between pt-2">
            <SecondaryButton onClick={() => setStep(1)}>← Back</SecondaryButton>
            <GoldButton onClick={handleCreate} disabled={saving}>
              {saving ? t("common.loading") : t("sales.new_order")}
            </GoldButton>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ─── Order Slide-over ─────────────────────────────────────────────────────────

function OrderSlideOver({ order, onClose, onStatusChange }) {
  const { t } = useTranslation();
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const handleStatus = async (status) => {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`${API}/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      onStatusChange();
    } catch {
      alert(t("common.error"));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const waLink = order.customer_phone ? phoneToWhatsApp(order.customer_phone) : null;

  const TIMELINE_STEPS = [
    { label: "Order Created", date: order.created_at, done: true },
    { label: "Processing", date: order.created_at, done: ["processing", "shipped", "delivered"].includes(order.status) },
    { label: "Shipped", date: order.shipped_at, done: ["shipped", "delivered"].includes(order.status) },
    { label: "Delivered", date: order.delivered_at, done: order.status === "delivered" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex" style={{ background: "rgba(0,0,0,0.3)" }} onClick={onClose}>
      <div className="ml-auto h-full overflow-y-auto" style={{ width: 520, background: "#FFFFFF", borderLeft: "1px solid #E8E5E0" }}
        onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6" style={{ borderBottom: "1px solid #E8E5E0" }}>
          <div>
            <p className="font-mono text-sm font-medium text-we-black">{order.order_number}</p>
            <div className="flex items-center gap-2 mt-1">
              <OrderStatusBadge status={order.status} />
              <PaymentBadge status={order.payment_status} />
            </div>
          </div>
          <button onClick={onClose} className="text-we-mid-gray hover:text-we-black"><X size={16} /></button>
        </div>

        <div className="px-8 py-6 space-y-6">
          {/* Customer */}
          <section>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">Customer</p>
            <p className="font-sans text-sm font-medium text-we-black">{order.customer_name}</p>
            <p className="font-sans text-xs text-we-gray mt-1">{order.customer_type?.toUpperCase()} · {order.channel?.replace(/_/g, " ")}</p>
          </section>

          {/* Items */}
          <section style={{ borderTop: "1px solid #F0EDE8", paddingTop: 20 }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">Items</p>
            <div className="rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
              <table className="w-full">
                <thead>
                  <tr className="bg-we-soft-white">
                    {["SKU", "Qty", "Unit Price", "Total"].map((h) => (
                      <th key={h} className="px-4 py-2 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderTop: "1px solid #E8E5E0" }}>
                    <td className="px-4 py-3 font-mono text-xs text-we-charcoal">{order.sku_id}</td>
                    <td className="px-4 py-3 font-mono text-xs text-we-charcoal">{order.quantity}</td>
                    <td className="px-4 py-3 font-mono text-xs text-we-charcoal">{formatCurrency(order.unit_price)}</td>
                    <td className="px-4 py-3 font-mono text-sm font-medium text-we-black">{formatCurrency(order.subtotal)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Financial summary */}
          <section style={{ borderTop: "1px solid #F0EDE8", paddingTop: 20 }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">Financial</p>
            <div className="space-y-2">
              {[
                ["Subtotal", formatCurrency(order.subtotal)],
                order.discount_value > 0 && [`Discount (${order.discount_pct}%)`, `− ${formatCurrency(order.discount_value)}`],
                ["Total", formatCurrency(order.total)],
                ["Payment method", order.payment_method?.replace(/_/g, " ")],
              ].filter(Boolean).map(([label, val]) => (
                <div key={label} className="flex justify-between">
                  <span className="font-sans text-xs text-we-gray">{label}</span>
                  <span className="font-mono text-xs font-medium text-we-black">{val}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Shipping */}
          <section style={{ borderTop: "1px solid #F0EDE8", paddingTop: 20 }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">Shipping</p>
            <p className="font-sans text-sm text-we-charcoal">{order.shipping_address || "—"}</p>
            {order.city && <p className="font-sans text-xs text-we-gray mt-1">{order.city}, {order.state}</p>}
            {order.shipped_at && <p className="font-sans text-xs text-we-gray mt-1">Shipped: {order.shipped_at.slice(0, 10)}</p>}
            {order.delivered_at && <p className="font-sans text-xs text-we-gray">Delivered: {order.delivered_at.slice(0, 10)}</p>}
          </section>

          {/* Timeline */}
          <section style={{ borderTop: "1px solid #F0EDE8", paddingTop: 20 }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("sales.order_timeline")}</p>
            <div className="space-y-0">
              {TIMELINE_STEPS.map((step, i) => (
                <div key={i} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: step.done ? "#C9A84C" : "#D0C5B2", marginTop: 2, flexShrink: 0 }} />
                    {i < TIMELINE_STEPS.length - 1 && <div style={{ width: 1, flex: 1, background: "#E8E5E0", minHeight: 24 }} />}
                  </div>
                  <div className="pb-4">
                    <p className="font-sans text-sm" style={{ color: step.done ? "#1A1A1A" : "#B0ADA8" }}>{step.label}</p>
                    {step.date && <p className="font-mono text-xs text-we-mid-gray">{step.date.slice(0, 10)}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {order.notes && (
            <section style={{ borderTop: "1px solid #F0EDE8", paddingTop: 20 }}>
              <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-2">Notes</p>
              <p className="font-sans text-sm text-we-gray">{order.notes}</p>
            </section>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-8 py-5 flex gap-3" style={{ borderTop: "1px solid #E8E5E0", position: "sticky", bottom: 0, background: "#FFFFFF" }}>
          <select
            defaultValue={order.status}
            onChange={(e) => handleStatus(e.target.value)}
            disabled={updatingStatus}
            style={{ height: 44, border: "1px solid #D0C5B2", borderRadius: 4, fontFamily: "inherit", fontSize: 12, padding: "0 10px", cursor: "pointer", flex: 1 }}
          >
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
          {waLink && (
            <a href={waLink} target="_blank" rel="noreferrer"
              style={{ height: 44, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 16px", background: "#25D366", color: "#FFFFFF", borderRadius: 4, fontSize: 12, textDecoration: "none" }}>
              WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Orders tab ───────────────────────────────────────────────────────────────

function Orders() {
  const { t } = useTranslation();
  const [orders,   setOrders]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [showNew,  setShowNew]  = useState(false);
  const [selected, setSelected] = useState(null);

  // Filters
  const [search,  setSearch]  = useState("");
  const [status,  setStatus]  = useState("");
  const [channel, setChannel] = useState("");
  const [skuId,   setSkuId]   = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo,   setDateTo]   = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status)  params.set("status",  status);
      if (channel) params.set("channel", channel);
      if (skuId)   params.set("sku_id",  skuId);
      if (search)  params.set("customer_name", search);
      if (dateFrom) params.set("date_from", dateFrom);
      if (dateTo)   params.set("date_to",   dateTo);
      const res = await fetch(`${API}/orders?${params}`);
      const json = await res.json();
      setOrders(json.orders ?? []);
    } catch {
      /* keep */
    } finally {
      setLoading(false);
    }
  }, [status, channel, skuId, search, dateFrom, dateTo]);

  useEffect(() => { load(); }, [load]);

  const handleExport = () => {
    const params = new URLSearchParams();
    if (status)  params.set("status",  status);
    if (channel) params.set("channel", channel);
    if (skuId)   params.set("sku_id",  skuId);
    if (search)  params.set("customer_name", search);
    window.open(`${API}/orders/export?${params}`, "_blank");
  };

  const CHANNEL_LABEL = {
    b2b_direct: "B2B Direct",
    d2c_ecommerce: "D2C E-commerce",
    d2c_instagram: "Instagram",
    d2c_tiktok: "TikTok",
    d2c_whatsapp: "WhatsApp",
  };

  return (
    <div className="space-y-4">
      {showNew && <NewOrderModal onClose={() => setShowNew(false)} onSaved={() => { setShowNew(false); load(); }} />}
      {selected && (
        <OrderSlideOver
          order={selected}
          onClose={() => setSelected(null)}
          onStatusChange={() => { setSelected(null); load(); }}
        />
      )}

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <p className="font-sans text-sm text-we-gray shrink-0">
          <span className="font-medium text-we-black">{orders.length}</span> {t("sales.recent_orders")}
        </p>
        <div className="flex gap-2 ml-auto">
          <button onClick={handleExport} className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 py-2 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
            <Download size={12} /> {t("common.export")}
          </button>
          <button onClick={() => setShowNew(true)} className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-4 py-2.5 rounded">
            <Plus size={12} /> {t("sales.new_order")}
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2 py-3 px-4 rounded-md" style={{ border: "1px solid #E8E5E0", background: "#F8F6F3" }}>
        <input
          placeholder={t("common.search") + " customer or order #..."}
          value={search} onChange={(e) => setSearch(e.target.value)}
          style={{ ...INPUT_S, width: 200, height: 34 }}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ ...SELECT_S, width: 140, height: 34 }}>
          <option value="">All Status</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={channel} onChange={(e) => setChannel(e.target.value)} style={{ ...SELECT_S, width: 160, height: 34 }}>
          <option value="">All Channels</option>
          <option value="b2b_direct">B2B Direct</option>
          <option value="d2c_ecommerce">D2C E-commerce</option>
          <option value="d2c_instagram">Instagram</option>
          <option value="d2c_tiktok">TikTok</option>
          <option value="d2c_whatsapp">WhatsApp</option>
        </select>
        <select value={skuId} onChange={(e) => setSkuId(e.target.value)} style={{ ...SELECT_S, width: 130, height: 34 }}>
          <option value="">All SKUs</option>
          <option value="WE-001">WE-001</option>
          <option value="WE-002">WE-002</option>
          <option value="WE-003">WE-003</option>
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} style={{ ...INPUT_S, width: 140, height: 34 }} />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} style={{ ...INPUT_S, width: 140, height: 34 }} />
        {(search || status || channel || skuId || dateFrom || dateTo) && (
          <button onClick={() => { setSearch(""); setStatus(""); setChannel(""); setSkuId(""); setDateFrom(""); setDateTo(""); }}
            style={{ height: 34, padding: "0 10px", background: "transparent", border: "1px solid #E8E5E0", borderRadius: 4, fontFamily: "inherit", fontSize: 11, cursor: "pointer", color: "#8A3030" }}>
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <p className="font-sans text-sm text-we-gray py-8 text-center">{t("common.loading")}</p>
      ) : (
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {[t("sales.order_number"), "Customer", "Channel", "SKU", "Qty", "Total", t("common.status"), "Payment", t("common.date"), t("common.actions")].map((h) => (
                  <th key={h} className="px-4 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center font-sans text-sm text-we-mid-gray">{t("sales.no_results")}</td>
                </tr>
              ) : orders.map((o, i) => (
                <tr key={o.id} className="hover:bg-we-soft-white transition-colors cursor-pointer"
                  style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}
                  onClick={() => setSelected(o)}
                >
                  <td className="px-4 py-4 font-mono text-xs font-medium text-we-black">{o.order_number}</td>
                  <td className="px-4 py-4 font-sans text-sm text-we-black">{o.customer_name}</td>
                  <td className="px-4 py-4">
                    <span className="font-sans text-xs px-2 py-1 rounded" style={{ background: "#F0EDE8", color: "#6B6868", border: "1px solid #E8E5E0" }}>
                      {CHANNEL_LABEL[o.channel] ?? o.channel}
                    </span>
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-we-charcoal">{o.sku_id}</td>
                  <td className="px-4 py-4 font-mono text-xs text-we-charcoal">{o.quantity}</td>
                  <td className="px-4 py-4 font-mono text-sm text-we-black">{formatCurrency(o.total)}</td>
                  <td className="px-4 py-4"><OrderStatusBadge status={o.status} /></td>
                  <td className="px-4 py-4"><PaymentBadge status={o.payment_status} /></td>
                  <td className="px-4 py-4 font-sans text-xs text-we-gray whitespace-nowrap">{o.created_at?.slice(0, 10)}</td>
                  <td className="px-4 py-4">
                    <button onClick={(e) => { e.stopPropagation(); setSelected(o); }} className="text-we-mid-gray hover:text-we-gold transition-colors">
                      <ChevronRight size={14} />
                    </button>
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

// ─── Pipeline data ────────────────────────────────────────────────────────────

const PIPELINE_STAGES = [
  { id: "new",       label: "Novo",        count: 4 },
  { id: "contacted", label: "Contactado",  count: 8 },
  { id: "replied",   label: "Respondeu",   count: 3 },
  { id: "qualified", label: "Qualificado", count: 7 },
  { id: "closed",    label: "Fechado",     count: 2 },
];

const PIPELINE_CARDS = [
  { id: "1",  name: "Studio Move Pilates",  stage: "new",       value: "R$ 4.800",  source: "Google Maps" },
  { id: "2",  name: "Café Ritual",          stage: "new",       value: "R$ 2.400",  source: "WhatsApp" },
  { id: "3",  name: "Yoga Space BH",        stage: "contacted", value: "R$ 3.200",  source: "Orgânico" },
  { id: "4",  name: "Wellness Club SP",     stage: "contacted", value: "R$ 6.500",  source: "Parceiro" },
  { id: "5",  name: "Empório Natural",      stage: "contacted", value: "R$ 1.400",  source: "Instagram" },
  { id: "6",  name: "Forma Pilates",        stage: "replied",   value: "R$ 5.200",  source: "Google Maps" },
  { id: "7",  name: "Academia Premium Fit", stage: "replied",   value: "R$ 3.100",  source: "WhatsApp" },
  { id: "8",  name: "Café Coextensão",      stage: "qualified", value: "R$ 2.800",  source: "Orgânico" },
  { id: "9",  name: "Spa Harmonia",         stage: "qualified", value: "R$ 8.400",  source: "Parceiro" },
  { id: "10", name: "Natural & Co",         stage: "closed",    value: "R$ 4.200",  source: "Google Maps" },
  { id: "11", name: "Pilates Zone",         stage: "closed",    value: "R$ 3.600",  source: "Google Maps" },
];

function Pipeline() {
  const { t } = useTranslation();
  const cardsByStage = (stage) => PIPELINE_CARDS.filter((c) => c.stage === stage);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-sans text-sm text-we-gray">
          <span className="font-medium text-we-black">{PIPELINE_CARDS.length}</span> {t("sales.leads_in_pipeline")}
        </p>
        <button className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-4 py-2.5 rounded">
          <Plus size={13} /> {t("sales.add_lead")}
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {PIPELINE_STAGES.map((stage) => (
          <div key={stage.id} className="shrink-0 w-52">
            <div className="flex items-center justify-between mb-3">
              <span className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{stage.label}</span>
              <span className="font-mono text-2xs px-2 py-0.5 rounded-full" style={{ background: "#F0EDE8", color: "#6B6868" }}>
                {cardsByStage(stage.id).length}
              </span>
            </div>
            <div className="space-y-2">
              {cardsByStage(stage.id).map((card) => (
                <div key={card.id} className="bg-we-pure-white rounded-md p-4 cursor-pointer hover:shadow-sm transition-all" style={{ border: "1px solid #E8E5E0" }}>
                  <p className="font-sans text-sm font-medium text-we-black leading-snug mb-2">{card.name}</p>
                  <p className="font-mono text-xs text-we-gold">{card.value}</p>
                  <div className="flex items-center justify-between mt-3">
                    <span className="font-sans text-2xs text-we-mid-gray">{card.source}</span>
                    <button className="text-we-mid-gray hover:text-we-charcoal transition-colors"><Mail size={12} /></button>
                  </div>
                </div>
              ))}
              {cardsByStage(stage.id).length === 0 && (
                <div className="rounded-md p-4 text-center" style={{ border: "1px dashed #E8E5E0" }}>
                  <p className="font-sans text-xs text-we-mid-gray">{t("sales.empty")}</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Email Outreach Tab ───────────────────────────────────────────────────────

const GOLD = "#C9A84C";
const BORDER = "#E8E5E0";
const SOFT = "#F8F6F3";

function ClassificationBadge({ value }) {
  const colors = {
    qualified: { bg: "#F5EDD6", text: "#8A6820", border: "#E8D5A0" },
    hot:       { bg: "#E8F5E9", text: "#2E7D32", border: "#A5D6A7" },
    warm:      { bg: "#E3F2FD", text: "#1565C0", border: "#90CAF9" },
    cold:      { bg: "#F5F5F5", text: "#757575", border: "#E0E0E0" },
  };
  const c = colors[value] ?? colors.cold;
  return (
    <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, padding: "3px 10px", borderRadius: 10, background: c.bg, color: c.text, border: `1px solid ${c.border}` }}>
      {value}
    </span>
  );
}

function StatusBadge({ value }) {
  const sent = value === "sent";
  return (
    <span style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, padding: "3px 10px", borderRadius: 10, background: sent ? "#E8F5E9" : "#FFEBEE", color: sent ? "#2E7D32" : "#C62828", border: `1px solid ${sent ? "#A5D6A7" : "#EF9A9A"}` }}>
      {value}
    </span>
  );
}

function StatCard({ label, value }) {
  return (
    <div style={{ background: "#FFFFFF", border: `1px solid ${BORDER}`, borderRadius: 8, padding: "16px 20px", flex: 1 }}>
      <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", color: "#B0ADA8", marginBottom: 6 }}>{label}</p>
      <p style={{ fontFamily: "DM Mono, monospace", fontSize: 24, fontWeight: 600, color: "#1A1A1A" }}>{value}</p>
    </div>
  );
}

function RunButton({ onClick, disabled, loading, label, loadingLabel }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      style={{
        display: "inline-flex", alignItems: "center", gap: 8,
        height: 44, padding: "0 20px",
        background: loading || disabled ? "#F8F6F3" : "transparent",
        color: loading || disabled ? "#B0ADA8" : GOLD,
        border: `1px solid ${loading || disabled ? BORDER : GOLD}`,
        borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 12,
        letterSpacing: "0.1em", textTransform: "uppercase", cursor: loading || disabled ? "not-allowed" : "pointer",
        transition: "all 0.2s",
      }}
    >
      {loading ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Send size={14} />}
      {loading ? loadingLabel : label}
    </button>
  );
}

function EmailOutreach() {
  const { t } = useTranslation();
  const [outreachData,   setOutreachData]   = useState(null);
  const [qualifierData,  setQualifierData]  = useState(null);
  const [runningOutreach, setRunningOutreach] = useState(false);
  const [runningQualifier, setRunningQualifier] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (type, msg) => { setToast({ type, msg }); setTimeout(() => setToast(null), 4000); };

  const loadLatest = useCallback(async () => {
    try {
      const [oRes, qRes] = await Promise.all([
        fetch(`${API}/sales/email-outreach/latest`),
        fetch(`${API}/sales/lead-qualifier/latest`),
      ]);
      if (oRes.ok) { const d = await oRes.json(); setOutreachData(d.data); }
      if (qRes.ok) { const d = await qRes.json(); setQualifierData(d.data); }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { loadLatest(); }, [loadLatest]);

  const runOutreach = async () => {
    setRunningOutreach(true);
    try {
      const res = await fetch(`${API}/sales/email-outreach/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ max_emails: 5 }),
      });
      const data = await res.json();
      if (data.status === "ok") {
        setOutreachData(data.result);
        showToast("success", `${data.result.emails_sent} email(s) sent`);
      } else {
        showToast("error", data.reason || "Outreach failed");
      }
    } catch (e) {
      showToast("error", e.message);
    } finally {
      setRunningOutreach(false);
    }
  };

  const runQualifier = async () => {
    setRunningQualifier(true);
    try {
      const res = await fetch(`${API}/sales/lead-qualifier/run`, { method: "POST" });
      const data = await res.json();
      if (data.status === "ok") {
        setQualifierData(data.result);
        showToast("success", `${data.result.leads_classified} lead(s) classified`);
      } else {
        showToast("error", data.reason || "Qualifier failed");
      }
    } catch (e) {
      showToast("error", e.message);
    } finally {
      setRunningQualifier(false);
    }
  };

  const outreachResults = outreachData?.results ?? [];
  const qualifierResults = qualifierData?.all_results ?? [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {toast && (
        <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 99, background: toast.type === "success" ? "#F5EDD6" : "#FFEBEE", color: toast.type === "success" ? "#8A6820" : "#C62828", border: `1px solid ${toast.type === "success" ? "#E8D5A0" : "#EF9A9A"}`, borderRadius: 6, padding: "12px 20px", fontFamily: "DM Sans, sans-serif", fontSize: 13 }}>
          {toast.msg}
        </div>
      )}

      {/* ── Outreach section ── */}
      <div style={{ background: "#FFFFFF", border: `1px solid ${BORDER}`, borderRadius: 8, overflow: "hidden" }}>
        <div style={{ padding: "18px 24px", borderBottom: `1px solid ${BORDER}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, fontWeight: 500, color: "#1A1A1A", marginBottom: 2 }}>{t("sales.email_outreach")}</p>
            <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8" }}>
              {outreachData ? `Last run: ${new Date(outreachData.run_at).toLocaleString()}` : "No run yet"}
            </p>
          </div>
          <RunButton onClick={runOutreach} loading={runningOutreach} label={t("sales.run_outreach")} loadingLabel={t("sales.outreach_running")} />
        </div>

        {/* Stats */}
        <div style={{ display: "flex", gap: 16, padding: "16px 24px", borderBottom: `1px solid ${BORDER}` }}>
          <StatCard label={t("sales.emails_sent")}   value={outreachData?.emails_sent ?? "—"} />
          <StatCard label={t("sales.open_rate")}     value="—" />
          <StatCard label={t("sales.replies")}       value={qualifierData?.leads_classified ?? "—"} />
          <StatCard label={t("sales.qualified_leads")} value={qualifierData?.qualified ?? "—"} />
        </div>

        {/* Results table */}
        {outreachResults.length > 0 ? (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: SOFT }}>
                {["Lead", "Email", "Subject", "Status"].map((h) => (
                  <th key={h} style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#B0ADA8", padding: "10px 24px", textAlign: "left", fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {outreachResults.map((r, i) => (
                <tr key={i} style={{ borderTop: `1px solid ${BORDER}`, background: i % 2 === 0 ? "#FFFFFF" : SOFT }}>
                  <td style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: "#1A1A1A", padding: "12px 24px" }}>{r.lead}</td>
                  <td style={{ fontFamily: "DM Mono, monospace", fontSize: 11, color: "#6B6868", padding: "12px 24px" }}>{r.email ?? "—"}</td>
                  <td style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#3A3838", padding: "12px 24px" }}>{r.subject ?? "—"}</td>
                  <td style={{ padding: "12px 24px" }}><StatusBadge value={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ padding: "32px 24px", textAlign: "center", color: "#B0ADA8", fontFamily: "DM Sans, sans-serif", fontSize: 13 }}>
            Run outreach to send emails to eligible leads
          </div>
        )}
      </div>

      {/* ── Qualifier section ── */}
      <div style={{ background: "#FFFFFF", border: `1px solid ${BORDER}`, borderRadius: 8, overflow: "hidden" }}>
        <div style={{ padding: "18px 24px", borderBottom: `1px solid ${BORDER}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, fontWeight: 500, color: "#1A1A1A", marginBottom: 2 }}>{t("sales.run_qualifier")}</p>
            <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8" }}>
              {qualifierData ? `Last run: ${new Date(qualifierData.run_at).toLocaleString()}` : "No run yet"}
            </p>
          </div>
          <RunButton onClick={runQualifier} loading={runningQualifier} label={t("sales.run_qualifier")} loadingLabel={t("sales.qualifier_running")} />
        </div>

        {qualifierResults.length > 0 ? (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: SOFT }}>
                {[t("sales.lead_name"), t("sales.classification"), "New Status", t("sales.confidence"), t("sales.action_required")].map((h) => (
                  <th key={h} style={{ fontFamily: "DM Sans, sans-serif", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: "#B0ADA8", padding: "10px 24px", textAlign: "left", fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {qualifierResults.map((r, i) => (
                <tr key={i} style={{ borderTop: `1px solid ${BORDER}`, background: i % 2 === 0 ? "#FFFFFF" : SOFT }}>
                  <td style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: "#1A1A1A", padding: "12px 24px" }}>{r.lead}</td>
                  <td style={{ padding: "12px 24px" }}><ClassificationBadge value={r.classification} /></td>
                  <td style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#6B6868", padding: "12px 24px" }}>{r.new_status}</td>
                  <td style={{ fontFamily: "DM Mono, monospace", fontSize: 12, color: "#3A3838", padding: "12px 24px" }}>{r.confidence != null ? `${(r.confidence * 100).toFixed(0)}%` : "—"}</td>
                  <td style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#6B6868", padding: "12px 24px", maxWidth: 220 }}>{r.recommended_action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ padding: "32px 24px", textAlign: "center", color: "#B0ADA8", fontFamily: "DM Sans, sans-serif", fontSize: 13 }}>
            Run qualifier to classify contacted leads by interest level
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tab definitions ──────────────────────────────────────────────────────────

const TABS = [
  { id: "leads",    key: "sales.tab_lead_search",  Icon: Search },
  { id: "pipeline", key: "sales.tab_pipeline",     Icon: GitBranch },
  { id: "outreach", key: "sales.tab_email_outreach", Icon: Mail },
  { id: "orders",   key: "sales.tab_orders",       Icon: ShoppingCart },
];

// ─── Main SalesCRM shell ──────────────────────────────────────────────────────

export default function SalesCRM() {
  const { t } = useTranslation();
  const { tab: activeTab = "leads" } = useParams();
  const navigate = useNavigate();
  const [importedCount, setImportedCount] = useState(0);

  const handleImport = (leads) => {
    setImportedCount((c) => c + leads.length);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-widest text-we-black">{t("sales.title")}</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">{t("sales.subtitle")}</p>
        </div>
        {importedCount > 0 && (
          <span className="font-sans text-xs tracking-wide px-4 py-2 rounded" style={{ background: "#F5EDD6", color: "#8A6820", border: "1px solid #E8D5A0" }}>
            {importedCount} lead{importedCount > 1 ? "s" : ""} importado{importedCount > 1 ? "s" : ""} para CRM
          </span>
        )}
      </div>

      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {TABS.map(({ id, key, Icon }) => (
          <button key={id} onClick={() => navigate(`/sales/${id}`)}
            className={`inline-flex items-center gap-2 font-sans text-sm px-6 pb-3 tracking-wide transition-colors ${
              activeTab === id ? "text-we-black border-b-2 border-we-gold" : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            <Icon size={14} className={activeTab === id ? "text-we-gold" : "text-we-mid-gray"} />
            {t(key)}
          </button>
        ))}
      </div>

      {activeTab === "leads"    && <LeadGeneration onImport={handleImport} />}
      {activeTab === "pipeline" && <Pipeline />}
      {activeTab === "outreach" && <EmailOutreach />}
      {activeTab === "orders"   && <Orders />}
    </div>
  );
}
