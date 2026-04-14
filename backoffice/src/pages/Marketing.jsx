import { useState } from "react";
import { Plus, Download, Filter } from "lucide-react";
import Badge from "../components/ui/Badge";

const KPI_CARDS = [
  { label: "Alcance Total",     value: "184k",  delta: "+22.4%", up: true },
  { label: "Engajamento Médio", value: "4.8%",  delta: "+0.6pp", up: true },
  { label: "Conversão (D2C)",   value: "2.3%",  delta: "-0.2pp", up: false },
  { label: "CPL (Lead B2B)",    value: "R$ 18", delta: "-12%",   up: true },
];

const CAMPAIGNS = [
  { name: "Noir Citrus — Lançamento", channel: "Instagram", start: "01 Abr", end: "30 Abr", budget: "R$ 2.000", impressions: "42.5k", status: "active" },
  { name: "Pilates Studio Pack", channel: "WhatsApp", start: "10 Abr", end: "30 Abr", budget: "R$ 800", impressions: "6.2k", status: "active" },
  { name: "Pure Mineral — Outono", channel: "Instagram", start: "15 Mar", end: "31 Mar", budget: "R$ 1.500", impressions: "38.1k", status: "inactive" },
  { name: "Bergamot Sensorial", channel: "TikTok", start: "20 Mar", end: "10 Abr", budget: "R$ 1.200", impressions: "91.4k", status: "inactive" },
  { name: "Soft Bergamot — B2B", channel: "LinkedIn", start: "01 Mai", end: "31 Mai", budget: "R$ 1.000", impressions: "—", status: "inactive" },
];

const CONTENT_CALENDAR = [
  { date: "14 Abr", content: "Reels — rotina matinal com Noir Citrus", channel: "Instagram", status: "active" },
  { date: "17 Abr", content: "Story — bastidores de produção", channel: "Instagram", status: "warning" },
  { date: "21 Abr", content: "TikTok — desafio 7 dias de hidratação", channel: "TikTok", status: "inactive" },
  { date: "25 Abr", content: "E-mail — oferta assinatura mensal D2C", channel: "Email", status: "inactive" },
];

const STATUS_LABEL = { active: "Ativo", inactive: "Concluído", warning: "Pendente" };

export default function Marketing() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-wide text-we-black">Marketing</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
            Campanhas, conteúdo e performance — Water Ever
          </p>
        </div>
        <button className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded">
          <Plus size={13} /> Nova Campanha
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {[{ id: "overview", label: "Overview" }, { id: "calendar", label: "Calendário" }].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`font-sans text-sm px-6 pb-3 tracking-wide transition-colors ${
              activeTab === t.id
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        {KPI_CARDS.map((k) => (
          <div key={k.label} className="bg-we-pure-white rounded-md px-5 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{k.label}</p>
            <p className="font-display font-light text-3xl text-we-black">{k.value}</p>
            <p className={`font-sans text-xs mt-2 ${k.up ? "text-[#8A6820]" : "text-[#8A3030]"}`}>{k.delta}</p>
          </div>
        ))}
      </div>

      {activeTab === "overview" && (
        /* Campaigns Table */
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Campanhas</p>
            <div className="flex gap-2">
              <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 h-8 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
                <Filter size={13} /> Filtrar
              </button>
              <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 h-8 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
                <Download size={13} />
              </button>
            </div>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Campanha", "Canal", "Período", "Budget", "Impressões", "Status"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CAMPAIGNS.map((c, i) => (
                <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0" }}>
                  <td className="px-6 py-4 font-sans text-sm font-medium text-we-black">{c.name}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-gray">{c.channel}</td>
                  <td className="px-6 py-4 font-sans text-xs text-we-gray">{c.start} – {c.end}</td>
                  <td className="px-6 py-4 font-mono text-sm text-we-black">{c.budget}</td>
                  <td className="px-6 py-4 font-mono text-sm text-we-charcoal">{c.impressions}</td>
                  <td className="px-6 py-4">
                    <Badge status={c.status} label={STATUS_LABEL[c.status]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "calendar" && (
        /* Content Calendar */
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <div className="px-6 py-4" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Calendário de Conteúdo — Abril 2026</p>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Data", "Conteúdo", "Canal", "Status"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CONTENT_CALENDAR.map((item, i) => (
                <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0" }}>
                  <td className="px-6 py-4 font-mono text-sm text-we-charcoal">{item.date}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-black">{item.content}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-gray">{item.channel}</td>
                  <td className="px-6 py-4">
                    <Badge status={item.status} label={STATUS_LABEL[item.status] ?? item.status} />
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
