import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Download } from "lucide-react";
import Badge from "../components/ui/Badge";

const TABS = [
  { id: "team",       key: "hr.tab_team" },
  { id: "payroll",    key: "hr.tab_payroll" },
  { id: "onboarding", key: "hr.tab_onboarding" },
];

const TEAM = [
  { name: "Alessandra V.", role: "Diretora Criativa",   location: "São Paulo, SP",   status: "active" },
  { name: "Julian H.",     role: "Estrategista Chefe",  location: "São Paulo, SP",   status: "active" },
  { name: "Marco C.",      role: "Logística",           location: "Belo Horizonte, MG", status: "warning" },
  { name: "Sophia L.",     role: "Brand & Conteúdo",    location: "Rio de Janeiro, RJ", status: "active" },
  { name: "Rafael M.",     role: "Comercial B2B",       location: "São Paulo, SP",   status: "active" },
];

const PAYROLL = [
  { name: "Alessandra V.", base: "R$ 12.500",  variable: "12.5%", total: "R$ 14.062,50" },
  { name: "Julian H.",     base: "R$ 11.800",  variable: "10.0%", total: "R$ 12.980,00" },
  { name: "Marco C.",      base: "R$ 8.200",   variable: "8.0%",  total: "R$ 8.856,00" },
  { name: "Sophia L.",     base: "R$ 9.500",   variable: "8.5%",  total: "R$ 10.307,50" },
  { name: "Rafael M.",     base: "R$ 10.200",  variable: "15.0%", total: "R$ 11.730,00" },
];

const ONBOARDING = [
  { name: "Clara Dupont",      role: "Experiência Varejo",  city: "São Paulo, SP",  step: "Imersão de Marca", pct: 32 },
  { name: "Sebastian Thorne",  role: "Gestor de Aquisição", city: "São Paulo, SP",  step: "Compliance & Ética", pct: 85 },
];

const STATUS_LABEL = { active: "Ativo", warning: "Ausente", inactive: "Inativo" };

export default function HR() {
  const { t } = useTranslation();
  const [tab, setTab] = useState("team");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-wide text-we-black">{t('hr.title')}</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
            {t('hr.subtitle')}
          </p>
        </div>
        <button className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded">
          <Plus size={13} /> {t('hr.add_employee')}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {TABS.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`font-sans text-sm px-6 pb-3 tracking-wide transition-colors ${
              tab === item.id
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            {t(item.key)}
          </button>
        ))}
      </div>

      {/* Team */}
      {tab === "team" && (
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <div className="px-6 py-4" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{t('hr.team_water_ever')}</p>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Colaborador", "Cargo", "Localização", "Status"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TEAM.map((m, i) => (
                <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0" }}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-we-warm-white flex items-center justify-center shrink-0">
                        <span className="font-display font-light text-sm text-we-charcoal">
                          {m.name.charAt(0)}
                        </span>
                      </div>
                      <span className="font-sans text-sm font-medium text-we-black">{m.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-sans text-sm text-we-gray">{m.role}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-gray">{m.location}</td>
                  <td className="px-6 py-4">
                    <Badge status={m.status} label={STATUS_LABEL[m.status]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Payroll */}
      {tab === "payroll" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="font-sans text-sm text-we-gray">Q2 2026 — Abril</p>
            <button className="inline-flex items-center gap-2 font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
              <Download size={13} /> {t('hr.export_payroll')}
            </button>
          </div>
          <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
            <table className="w-full">
              <thead>
                <tr className="bg-we-soft-white">
                  {["Colaborador", "Salário Base", "Variável", "Total Líquido"].map((h) => (
                    <th key={h} className={`px-6 py-3 font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium ${h === "Colaborador" ? "text-left" : "text-right"}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PAYROLL.map((p, i) => (
                  <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0" }}>
                    <td className="px-6 py-4 font-sans text-sm font-medium text-we-black">{p.name}</td>
                    <td className="px-6 py-4 text-right font-mono text-sm text-we-charcoal">{p.base}</td>
                    <td className="px-6 py-4 text-right font-sans text-sm text-we-mid-gray">{p.variable}</td>
                    <td className="px-6 py-4 text-right font-mono text-sm text-we-black font-medium">{p.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Onboarding */}
      {tab === "onboarding" && (
        <div className="space-y-4">
          {ONBOARDING.map((o, i) => (
            <div key={i} className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <p className="font-sans text-sm font-medium text-we-black">{o.name}</p>
                  <p className="font-sans text-xs text-we-gray mt-0.5">{o.role} · {o.city}</p>
                </div>
                <span className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{o.step}</span>
              </div>
              {/* Progress bar */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 bg-we-light-gray rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-we-black"
                    style={{ width: `${o.pct}%` }}
                  />
                </div>
                <span className="font-mono text-xs text-we-charcoal">{o.pct}%</span>
              </div>
              <button className="mt-4 font-sans text-xs text-we-gold tracking-wide underline">
                Ver dossiê →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
