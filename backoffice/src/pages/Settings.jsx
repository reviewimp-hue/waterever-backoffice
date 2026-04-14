import { useState } from "react";
import Badge from "../components/ui/Badge";

const USERS = [
  { name: "Egidio S.",      role: "Admin / Superuser",        permission: "Superuser" },
  { name: "Elena Laurent",  role: "Gestora de Supply Chain",  permission: "Editor" },
  { name: "Marc Biver",     role: "Auditor de Inventário",    permission: "Viewer" },
];

const INTEGRATIONS = [
  { name: "Stripe Payments",   status: "active",  label: "Gateway Ativo" },
  { name: "WhatsApp Business", status: "active",  label: "Sincronizado" },
  { name: "ReceitaWS (CNPJ)",  status: "active",  label: "Conectado" },
  { name: "Google Maps API",   status: "active",  label: "Conectado" },
  { name: "Gmail (Outreach)",  status: "warning", label: "Configurar" },
];

const SECTIONS = ["Identidade", "Acesso", "Integrações", "Avançado"];

export default function Settings() {
  const [section, setSection] = useState("Identidade");

  return (
    <div className="space-y-8 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="font-display font-light text-3xl tracking-wide text-we-black">Settings</h1>
        <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
          Configurações da conta e integrações — Water Ever
        </p>
      </div>

      {/* Section nav */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {SECTIONS.map((s) => (
          <button
            key={s}
            onClick={() => setSection(s)}
            className={`font-sans text-sm px-6 pb-3 tracking-wide transition-colors ${
              section === s
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Identidade */}
      {section === "Identidade" && (
        <div className="space-y-6">
          <div className="bg-we-pure-white rounded-md px-6 py-6 space-y-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-2">Identidade Corporativa</p>

            {[
              { label: "Nome da Entidade",       placeholder: "Water Ever Ltda.",            hint: "Razão social para distribuição e gestão digital" },
              { label: "CNPJ",                   placeholder: "00.000.000/0001-00",           hint: "Identificador fiscal nacional" },
              { label: "Endereço Fiscal",         placeholder: "Rua das Palmeiras, 80 — São Paulo, SP", hint: "Endereço para conformidade regulatória" },
            ].map(({ label, placeholder, hint }) => (
              <div key={label}>
                <label className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray block mb-1.5">
                  {label}
                </label>
                <input
                  type="text"
                  placeholder={placeholder}
                  className="w-full h-11 px-4 font-sans text-sm text-we-charcoal placeholder-we-mid-gray rounded bg-we-pure-white focus:outline-none focus:ring-0"
                  style={{ border: "1px solid #D0C5B2" }}
                  onFocus={(e) => (e.target.style.border = "1.5px solid #C9A84C")}
                  onBlur={(e) => (e.target.style.border = "1px solid #D0C5B2")}
                />
                <p className="font-sans text-xs text-we-mid-gray mt-1">{hint}</p>
              </div>
            ))}

            <div className="pt-2">
              <button className="bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-6 py-2.5 rounded">
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Acesso */}
      {section === "Acesso" && (
        <div className="space-y-4">
          <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
              <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Gestão de Acesso</p>
              <button className="bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-4 py-2 rounded">
                + Convidar
              </button>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-we-soft-white">
                  {["Usuário", "Cargo", "Permissão", ""].map((h) => (
                    <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {USERS.map((u, i) => (
                  <tr key={i} style={{ borderTop: "1px solid #E8E5E0" }}>
                    <td className="px-6 py-4 font-sans text-sm font-medium text-we-black">{u.name}</td>
                    <td className="px-6 py-4 font-sans text-sm text-we-gray">{u.role}</td>
                    <td className="px-6 py-4">
                      <Badge
                        status={u.permission === "Superuser" ? "active" : u.permission === "Editor" ? "contacted" : "inactive"}
                        label={u.permission}
                      />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="font-sans text-xs text-we-mid-gray hover:text-we-charcoal">···</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Integrações */}
      {section === "Integrações" && (
        <div className="space-y-3">
          {INTEGRATIONS.map((intg) => (
            <div
              key={intg.name}
              className="bg-we-pure-white rounded-md px-6 py-4 flex items-center justify-between"
              style={{ border: "1px solid #E8E5E0" }}
            >
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 rounded bg-we-warm-white flex items-center justify-center">
                  <span className="font-mono text-xs text-we-charcoal">{intg.name.charAt(0)}</span>
                </div>
                <div>
                  <p className="font-sans text-sm font-medium text-we-black">{intg.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge status={intg.status} label={intg.label} />
                <button className="font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded hover:bg-we-warm-white" style={{ border: "1px solid #E8E5E0" }}>
                  Configurar
                </button>
              </div>
            </div>
          ))}

          <p className="font-sans text-xs text-we-mid-gray pt-2">
            API Webhooks operando com 99.9% de uptime. Última auditoria de segurança: 12 de abril de 2026.
          </p>
        </div>
      )}

      {/* Avançado */}
      {section === "Avançado" && (
        <div className="space-y-4">
          <div className="bg-we-pure-white rounded-md px-6 py-6 space-y-4" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-2">Dados e Privacidade</p>
            {[
              "Exportar todos os dados (CSV)",
              "Exportar registros de auditoria",
              "Redefinir integrações",
            ].map((action) => (
              <button
                key={action}
                className="w-full text-left font-sans text-sm text-we-charcoal px-4 py-3 rounded hover:bg-we-warm-white transition-colors"
                style={{ border: "1px solid #E8E5E0" }}
              >
                {action}
              </button>
            ))}
          </div>
          <div className="bg-we-pure-white rounded-md px-6 py-6" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">Zona de Perigo</p>
            <button
              className="font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded"
              style={{ border: "1px solid #8A3030", color: "#8A3030" }}
            >
              Excluir Conta
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
