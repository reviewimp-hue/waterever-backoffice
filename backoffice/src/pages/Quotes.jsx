import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileText,
  Plus,
  Download,
  Send,
  Trash2,
  ChevronRight,
  ChevronLeft,
  X,
  Check,
} from 'lucide-react';
import { formatCurrency } from '../utils/format';

const API = 'http://localhost:5002/api';

// ── Status badge config ────────────────────────────────────────────────────
const STATUS_STYLES = {
  draft:    { bg: '#F0EDE8', color: '#B0ADA8' },
  sent:     { bg: '#E8EFF6', color: '#2C5F7A' },
  accepted: { bg: '#F5EDD6', color: '#8A6820' },
  rejected: { bg: '#F5F0F0', color: '#8A3030' },
  expired:  { bg: '#F0EDE8', color: '#6B6868' },
  cancelled:{ bg: '#F0EDE8', color: '#6B6868' },
};

function StatusBadge({ status, t }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.draft;
  const key = `quotes.status_${status}`;
  return (
    <span
      style={{
        background: s.bg,
        color: s.color,
        borderRadius: 4,
        fontSize: 10,
        fontWeight: 500,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        padding: '3px 8px',
        whiteSpace: 'nowrap',
        fontFamily: 'DM Sans, sans-serif',
      }}
    >
      {t(key, status)}
    </span>
  );
}

// ── KPI stat card ──────────────────────────────────────────────────────────
function StatCard({ label, value, accent }) {
  return (
    <div
      style={{
        background: '#FFFFFF',
        border: '1px solid #E8E5E0',
        borderRadius: 8,
        padding: '20px 24px',
        flex: 1,
        minWidth: 0,
      }}
    >
      <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#B0ADA8', marginBottom: 8 }}>
        {label}
      </p>
      <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 22, fontWeight: 300, color: accent || '#111110', letterSpacing: '-0.01em' }}>
        {value}
      </p>
    </div>
  );
}

// ── Input helper ───────────────────────────────────────────────────────────
function Input({ style, ...props }) {
  return (
    <input
      style={{
        height: 44,
        border: '1px solid #D0C5B2',
        borderRadius: 4,
        padding: '0 12px',
        fontFamily: 'DM Sans, sans-serif',
        fontSize: 14,
        color: '#111110',
        background: '#FFFFFF',
        outline: 'none',
        width: '100%',
        boxSizing: 'border-box',
        ...style,
      }}
      onFocus={e => (e.target.style.borderColor = '#C9A84C')}
      onBlur={e => (e.target.style.borderColor = '#D0C5B2')}
      {...props}
    />
  );
}

function Textarea({ style, ...props }) {
  return (
    <textarea
      style={{
        border: '1px solid #D0C5B2',
        borderRadius: 4,
        padding: '10px 12px',
        fontFamily: 'DM Sans, sans-serif',
        fontSize: 14,
        color: '#111110',
        background: '#FFFFFF',
        outline: 'none',
        width: '100%',
        boxSizing: 'border-box',
        resize: 'vertical',
        ...style,
      }}
      onFocus={e => (e.target.style.borderColor = '#C9A84C')}
      onBlur={e => (e.target.style.borderColor = '#D0C5B2')}
      {...props}
    />
  );
}

// ── Confirm modal ──────────────────────────────────────────────────────────
function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(17,17,16,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 8, padding: 32, width: 400, border: '1px solid #E8E5E0' }}>
        <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 14, color: '#111110', marginBottom: 24 }}>{message}</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} style={{ height: 40, padding: '0 20px', border: '1px solid #E8E5E0', borderRadius: 4, background: 'transparent', fontFamily: 'DM Sans, sans-serif', fontSize: 13, cursor: 'pointer', color: '#3A3838' }}>
            Cancel
          </button>
          <button onClick={onConfirm} style={{ height: 40, padding: '0 20px', borderRadius: 4, border: 'none', background: '#111110', color: '#F8F6F3', fontFamily: 'DM Sans, sans-serif', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

// ── SKUs from config ───────────────────────────────────────────────────────
const DEFAULT_SKUS = [
  { id: 'WE-001', name: 'Noir Citrus', price: 18.90 },
  { id: 'WE-002', name: 'Pure Mineral', price: 18.90 },
  { id: 'WE-003', name: 'Soft Bergamot', price: 18.90 },
];

// ── New Quote Modal ────────────────────────────────────────────────────────
function NewQuoteModal({ onClose, onCreated, customers }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'pt-BR';

  const [step, setStep] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [items, setItems] = useState([{ sku_id: 'WE-001', sku_name: 'Noir Citrus', qty: 1, unit_price: 18.90 }]);
  const [discountPct, setDiscountPct] = useState(0);
  const [validDays, setValidDays] = useState(30);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const filteredCustomers = customers.filter(c =>
    !customerSearch ||
    c.name?.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.city?.toLowerCase().includes(customerSearch.toLowerCase())
  );

  const subtotal = items.reduce((s, i) => s + (parseFloat(i.unit_price) || 0) * (parseInt(i.qty) || 0), 0);
  const discountValue = subtotal * (parseFloat(discountPct) / 100);
  const total = subtotal - discountValue;

  function addItem() {
    setItems(prev => [...prev, { sku_id: 'WE-001', sku_name: 'Noir Citrus', qty: 1, unit_price: 18.90 }]);
  }

  function removeItem(idx) {
    setItems(prev => prev.filter((_, i) => i !== idx));
  }

  function updateItem(idx, field, value) {
    setItems(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      if (field === 'sku_id') {
        const sku = DEFAULT_SKUS.find(s => s.id === value);
        if (sku) {
          next[idx].sku_name = sku.name;
          next[idx].unit_price = sku.price;
        }
      }
      return next;
    });
  }

  async function handleCreate(andDownload = false) {
    if (!selectedCustomer) return;
    setLoading(true);
    try {
      const payload = {
        customer_place_id: selectedCustomer.place_id || selectedCustomer.id || '',
        customer_name: selectedCustomer.name || '',
        customer_phone: selectedCustomer.phone || '',
        customer_address: [selectedCustomer.address, selectedCustomer.city, selectedCustomer.state].filter(Boolean).join(', '),
        items: items.map(i => ({
          sku_id: i.sku_id,
          sku_name: i.sku_name,
          qty: parseInt(i.qty) || 1,
          unit_price: parseFloat(i.unit_price) || 0,
        })),
        discount_pct: parseFloat(discountPct) || 0,
        valid_days: parseInt(validDays) || 30,
        notes,
      };
      const res = await fetch(`${API}/quotes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const created = await res.json();
      if (andDownload && created.id) {
        window.open(`${API}/quotes/${created.id}/html`, '_blank');
      }
      onCreated();
    } finally {
      setLoading(false);
    }
  }

  // Step progress dots
  const steps = [
    t('quotes.select_customer'),
    t('quotes.add_products'),
    t('quotes.quote_details'),
    t('quotes.review'),
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(17,17,16,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 8, width: 620, maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid #E8E5E0' }}>

        {/* Modal header */}
        <div style={{ padding: '24px 32px 0', borderBottom: '1px solid #E8E5E0', paddingBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#B0ADA8', marginBottom: 4 }}>
                {t('quotes.new_quote')}
              </p>
              <h2 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 22, fontWeight: 300, color: '#111110', margin: 0 }}>
                {steps[step - 1]}
              </h2>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#B0ADA8', padding: 4 }}>
              <X size={20} />
            </button>
          </div>
          {/* Progress dots */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {steps.map((_, i) => (
              <div
                key={i}
                style={{
                  width: i + 1 === step ? 24 : 8,
                  height: 8,
                  borderRadius: 4,
                  background: i + 1 === step ? '#C9A84C' : i + 1 < step ? '#111110' : '#E8E5E0',
                  transition: 'all 0.2s',
                }}
              />
            ))}
          </div>
        </div>

        {/* Modal body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>

          {/* STEP 1 — Select Customer */}
          {step === 1 && (
            <div>
              {selectedCustomer ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: '#F5EDD6', borderRadius: 4, border: '1px solid #E8D5A0', marginBottom: 16 }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, fontWeight: 500, color: '#111110' }}>{selectedCustomer.name}</p>
                    <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 12, color: '#8A6820' }}>{selectedCustomer.city}{selectedCustomer.state ? ` · ${selectedCustomer.state}` : ''}</p>
                  </div>
                  <button onClick={() => setSelectedCustomer(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8A6820' }}>
                    <X size={14} />
                  </button>
                </div>
              ) : null}
              <Input
                placeholder={t('common.search') + '...'}
                value={customerSearch}
                onChange={e => setCustomerSearch(e.target.value)}
                style={{ marginBottom: 12 }}
              />
              <div style={{ maxHeight: 360, overflowY: 'auto', border: '1px solid #E8E5E0', borderRadius: 4 }}>
                {filteredCustomers.length === 0 ? (
                  <p style={{ padding: 24, fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#B0ADA8', textAlign: 'center' }}>
                    No customers found
                  </p>
                ) : filteredCustomers.map(c => (
                  <button
                    key={c.place_id}
                    onClick={() => setSelectedCustomer(c)}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '12px 16px',
                      border: 'none',
                      borderBottom: '1px solid #F0EDE8',
                      background: selectedCustomer?.place_id === c.place_id ? '#F5EDD6' : 'transparent',
                      cursor: 'pointer',
                      fontFamily: 'DM Sans, sans-serif',
                    }}
                  >
                    <p style={{ fontSize: 13, fontWeight: 500, color: '#111110', marginBottom: 2 }}>{c.name}</p>
                    <p style={{ fontSize: 12, color: '#B0ADA8' }}>{c.category} · {c.city} · {c.phone}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2 — Add Products */}
          {step === 2 && (
            <div>
              {items.map((item, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 120px 36px', gap: 8, marginBottom: 12, alignItems: 'center' }}>
                  <select
                    value={item.sku_id}
                    onChange={e => updateItem(idx, 'sku_id', e.target.value)}
                    style={{ height: 44, border: '1px solid #D0C5B2', borderRadius: 4, padding: '0 12px', fontFamily: 'DM Sans, sans-serif', fontSize: 14, color: '#111110', background: '#FFFFFF', outline: 'none' }}
                  >
                    {DEFAULT_SKUS.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <Input
                    type="number"
                    min={1}
                    value={item.qty}
                    onChange={e => updateItem(idx, 'qty', e.target.value)}
                    placeholder="Qty"
                    style={{ textAlign: 'center' }}
                  />
                  <Input
                    type="number"
                    min={0}
                    step={0.01}
                    value={item.unit_price}
                    onChange={e => updateItem(idx, 'unit_price', e.target.value)}
                    placeholder="Price"
                  />
                  <button onClick={() => removeItem(idx)} disabled={items.length === 1} style={{ height: 36, width: 36, border: '1px solid #E8E5E0', borderRadius: 4, background: 'transparent', cursor: items.length === 1 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A3030', opacity: items.length === 1 ? 0.3 : 1 }}>
                    <X size={14} />
                  </button>
                </div>
              ))}
              <button onClick={addItem} style={{ height: 40, padding: '0 16px', border: '1px solid #E8E5E0', borderRadius: 4, background: 'transparent', fontFamily: 'DM Sans, sans-serif', fontSize: 13, cursor: 'pointer', color: '#3A3838', marginTop: 4 }}>
                + Add row
              </button>
              {/* Running total */}
              <div style={{ marginTop: 20, padding: '16px', background: '#F8F6F3', borderRadius: 4, border: '1px solid #E8E5E0' }}>
                <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#B0ADA8', marginBottom: 4 }}>Running total</p>
                <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 20, fontWeight: 300, color: '#111110' }}>{formatCurrency(subtotal, lang)}</p>
              </div>
            </div>
          )}

          {/* STEP 3 — Quote Details */}
          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#B0ADA8', display: 'block', marginBottom: 8 }}>
                  {t('quotes.discount')} %
                </label>
                <Input
                  type="number"
                  min={0}
                  max={50}
                  value={discountPct}
                  onChange={e => setDiscountPct(e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#B0ADA8', display: 'block', marginBottom: 8 }}>
                  {t('quotes.valid_for')} ({t('quotes.days')})
                </label>
                <Input
                  type="number"
                  min={1}
                  value={validDays}
                  onChange={e => setValidDays(e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#B0ADA8', display: 'block', marginBottom: 8 }}>
                  Notes
                </label>
                <Textarea
                  rows={3}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Optional notes..."
                />
              </div>
              {/* Totals preview */}
              <div style={{ padding: 16, background: '#F8F6F3', borderRadius: 4, border: '1px solid #E8E5E0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#B0ADA8' }}>{t('quotes.subtotal')}</span>
                  <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#111110' }}>{formatCurrency(subtotal, lang)}</span>
                </div>
                {discountPct > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#C9A84C' }}>{t('quotes.discount')} ({discountPct}%)</span>
                    <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#C9A84C' }}>- {formatCurrency(discountValue, lang)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #E8E5E0', paddingTop: 8, marginTop: 4 }}>
                  <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 15, fontWeight: 500, color: '#111110' }}>{t('quotes.total')}</span>
                  <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 15, fontWeight: 500, color: '#111110' }}>{formatCurrency(total, lang)}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4 — Review */}
          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ padding: 16, background: '#F8F6F3', borderRadius: 4, border: '1px solid #E8E5E0' }}>
                <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#B0ADA8', marginBottom: 8 }}>Customer</p>
                <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 14, fontWeight: 500, color: '#111110' }}>{selectedCustomer?.name}</p>
                <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#6B6868' }}>{selectedCustomer?.phone} · {selectedCustomer?.city}</p>
              </div>
              <div style={{ padding: 16, background: '#F8F6F3', borderRadius: 4, border: '1px solid #E8E5E0' }}>
                <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#B0ADA8', marginBottom: 8 }}>Products</p>
                {items.map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#111110' }}>{item.sku_name} × {item.qty}</span>
                    <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#111110' }}>{formatCurrency((parseFloat(item.unit_price) || 0) * (parseInt(item.qty) || 0), lang)}</span>
                  </div>
                ))}
              </div>
              <div style={{ padding: 16, background: '#F8F6F3', borderRadius: 4, border: '1px solid #E8E5E0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#B0ADA8' }}>{t('quotes.subtotal')}</span>
                  <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#111110' }}>{formatCurrency(subtotal, lang)}</span>
                </div>
                {discountPct > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#C9A84C' }}>{t('quotes.discount')} ({discountPct}%)</span>
                    <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#C9A84C' }}>- {formatCurrency(discountValue, lang)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #E8E5E0', paddingTop: 8, marginTop: 4 }}>
                  <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 16, fontWeight: 500, color: '#111110' }}>{t('quotes.total')}</span>
                  <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 16, fontWeight: 500, color: '#111110' }}>{formatCurrency(total, lang)}</span>
                </div>
              </div>
              {notes && (
                <div style={{ padding: 16, background: '#F8F6F3', borderRadius: 4, border: '1px solid #E8E5E0' }}>
                  <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#B0ADA8', marginBottom: 4 }}>Notes</p>
                  <p style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 13, color: '#111110' }}>{notes}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal footer */}
        <div style={{ padding: '20px 32px', borderTop: '1px solid #E8E5E0', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <button
            onClick={() => step === 1 ? onClose() : setStep(s => s - 1)}
            style={{ height: 40, padding: '0 20px', border: '1px solid #E8E5E0', borderRadius: 4, background: 'transparent', fontFamily: 'DM Sans, sans-serif', fontSize: 13, cursor: 'pointer', color: '#3A3838', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <ChevronLeft size={14} />
            {step === 1 ? t('common.cancel') : 'Back'}
          </button>

          <div style={{ display: 'flex', gap: 10 }}>
            {step < 4 && (
              <button
                onClick={() => setStep(s => s + 1)}
                disabled={step === 1 && !selectedCustomer}
                style={{ height: 40, padding: '0 20px', borderRadius: 4, border: 'none', background: step === 1 && !selectedCustomer ? '#E8E5E0' : '#111110', color: '#F8F6F3', fontFamily: 'DM Sans, sans-serif', fontSize: 13, fontWeight: 500, cursor: step === 1 && !selectedCustomer ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                Next <ChevronRight size={14} />
              </button>
            )}
            {step === 4 && (
              <>
                <button
                  onClick={() => handleCreate(false)}
                  disabled={loading}
                  style={{ height: 40, padding: '0 20px', borderRadius: 4, border: 'none', background: '#111110', color: '#F8F6F3', fontFamily: 'DM Sans, sans-serif', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}
                >
                  {t('quotes.create_draft')}
                </button>
                <button
                  onClick={() => handleCreate(true)}
                  disabled={loading}
                  style={{ height: 40, padding: '0 20px', borderRadius: 4, border: 'none', background: '#C9A84C', color: '#111110', fontFamily: 'DM Sans, sans-serif', fontSize: 13, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Download size={14} />
                  {t('quotes.create_download')}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Quotes page ───────────────────────────────────────────────────────
export default function Quotes() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'pt-BR';

  const [quotes, setQuotes] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [confirm, setConfirm] = useState(null); // { message, onConfirm }
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [qRes, cRes] = await Promise.all([
        fetch(`${API}/quotes`),
        fetch(`${API}/customers`),
      ]);
      if (qRes.ok) setQuotes(await qRes.json());
      if (cRes.ok) {
        const data = await cRes.json();
        console.log('Quotes modal customers:', data.customers?.length);
        setCustomers(data.customers || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleStatusChange(id, status, confirmMsg) {
    if (confirmMsg) {
      setConfirm({
        message: confirmMsg,
        onConfirm: async () => {
          setConfirm(null);
          await fetch(`${API}/quotes/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status }),
          });
          loadData();
        },
      });
    } else {
      await fetch(`${API}/quotes/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      loadData();
    }
  }

  async function handleDelete(id) {
    setConfirm({
      message: t('quotes.quote_delete_confirm'),
      onConfirm: async () => {
        setConfirm(null);
        await fetch(`${API}/quotes/${id}`, { method: 'DELETE' });
        loadData();
      },
    });
  }

  function downloadPdf(id) {
    window.open(`${API}/quotes/${id}/html`, '_blank');
  }

  // Stats
  const total = quotes.length;
  const drafts = quotes.filter(q => q.status === 'draft').length;
  const sent = quotes.filter(q => q.status === 'sent').length;
  const accepted = quotes.filter(q => q.status === 'accepted').length;

  // Table row alternating colors
  const rowBg = i => i % 2 === 0 ? '#FFFFFF' : '#F0EDE8';

  return (
    <div style={{ padding: 40, fontFamily: 'DM Sans, sans-serif', background: '#F8F6F3', minHeight: '100vh' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 28, fontWeight: 300, color: '#111110', margin: 0, letterSpacing: '0.04em' }}>
            {t('quotes.quotes')}
          </h1>
          <p style={{ fontSize: 13, color: '#B0ADA8', marginTop: 4 }}>
            {total} total · {drafts} {t('quotes.status_draft').toLowerCase()} · {sent} {t('quotes.status_sent').toLowerCase()} · {accepted} {t('quotes.status_accepted').toLowerCase()}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          style={{ height: 40, padding: '0 20px', borderRadius: 4, border: 'none', background: '#C9A84C', color: '#111110', fontFamily: 'DM Sans, sans-serif', fontSize: 13, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Plus size={16} />
          {t('quotes.new_quote')}
        </button>
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 32 }}>
        <StatCard label={t('quotes.quotes')} value={total} />
        <StatCard label={t('quotes.status_draft')} value={drafts} />
        <StatCard label={t('quotes.status_sent')} value={sent} accent="#2C5F7A" />
        <StatCard label={t('quotes.status_accepted')} value={accepted} accent="#8A6820" />
      </div>

      {/* Table */}
      <div style={{ background: '#FFFFFF', borderRadius: 8, border: '1px solid #E8E5E0', overflow: 'hidden' }}>
        {loading ? (
          <p style={{ padding: 40, textAlign: 'center', color: '#B0ADA8', fontSize: 13 }}>{t('common.loading')}</p>
        ) : quotes.length === 0 ? (
          <div style={{ padding: 64, textAlign: 'center' }}>
            <FileText size={32} color="#E8E5E0" style={{ margin: '0 auto 16px' }} />
            <p style={{ fontSize: 14, color: '#B0ADA8' }}>No quotes yet</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#F8F6F3' }}>
                {[t('quotes.quote_number'), 'Customer', 'Items', t('quotes.subtotal'), t('quotes.discount'), t('quotes.total'), t('common.status'), 'Valid Until', t('common.actions')].map(col => (
                  <th key={col} style={{ padding: '12px 16px', textAlign: 'left', fontFamily: 'DM Sans, sans-serif', fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#B0ADA8', borderBottom: '1px solid #E8E5E0', whiteSpace: 'nowrap' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {quotes.map((q, i) => {
                let itemCount = 0;
                try { itemCount = JSON.parse(q.items || '[]').length; } catch {}
                return (
                  <tr key={q.id} style={{ background: rowBg(i), borderBottom: '1px solid #E8E5E0' }}>
                    <td style={{ padding: '14px 16px', fontFamily: 'DM Mono, monospace', fontSize: 12, color: '#3A3838' }}>
                      {q.quote_number}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, color: '#111110', maxWidth: 180 }}>
                      <p style={{ margin: 0, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{q.customer_name}</p>
                      <p style={{ margin: 0, fontSize: 11, color: '#B0ADA8' }}>{q.customer_phone}</p>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, color: '#6B6868', textAlign: 'center' }}>
                      {itemCount}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, color: '#111110', whiteSpace: 'nowrap' }}>
                      {formatCurrency(parseFloat(q.subtotal) || 0, lang)}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, color: parseFloat(q.discount_pct) > 0 ? '#C9A84C' : '#B0ADA8', whiteSpace: 'nowrap' }}>
                      {parseFloat(q.discount_pct) > 0 ? `${q.discount_pct}%` : '—'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, fontWeight: 500, color: '#111110', whiteSpace: 'nowrap' }}>
                      {formatCurrency(parseFloat(q.total) || 0, lang)}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <StatusBadge status={q.status} t={t} />
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 12, color: '#6B6868', whiteSpace: 'nowrap' }}>
                      {q.valid_until ? q.valid_until.slice(0, 10) : '—'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {/* Download PDF */}
                        <button
                          onClick={() => downloadPdf(q.id)}
                          title={t('quotes.download_pdf')}
                          style={{ width: 32, height: 32, border: '1px solid #E8E5E0', borderRadius: 4, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B6868' }}
                        >
                          <Download size={14} />
                        </button>
                        {/* Send */}
                        {q.status === 'draft' && (
                          <button
                            onClick={() => handleStatusChange(q.id, 'sent', t('quotes.quote_sent_confirm'))}
                            title={t('quotes.send_quote')}
                            style={{ width: 32, height: 32, border: '1px solid #E8E5E0', borderRadius: 4, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2C5F7A' }}
                          >
                            <Send size={14} />
                          </button>
                        )}
                        {/* Accept */}
                        {q.status === 'sent' && (
                          <button
                            onClick={() => handleStatusChange(q.id, 'accepted')}
                            title="Mark Accepted"
                            style={{ width: 32, height: 32, border: '1px solid #E8D5A0', borderRadius: 4, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A6820' }}
                          >
                            <Check size={14} />
                          </button>
                        )}
                        {/* Delete */}
                        {!['accepted', 'cancelled'].includes(q.status) && (
                          <button
                            onClick={() => handleDelete(q.id)}
                            title={t('common.delete')}
                            style={{ width: 32, height: 32, border: '1px solid #F5F0F0', borderRadius: 4, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8A3030' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modals */}
      {showModal && (
        <NewQuoteModal
          onClose={() => setShowModal(false)}
          onCreated={() => { setShowModal(false); loadData(); }}
          customers={customers}
        />
      )}
      {confirm && (
        <ConfirmModal
          message={confirm.message}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
