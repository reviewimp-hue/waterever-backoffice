import { useState } from "react";
import { Search, GitBranch, ShoppingCart, Plus, Mail } from "lucide-react";
import Badge from "../components/ui/Badge";
import LeadGeneration from "./LeadGeneration";

// ─── Pipeline data ────────────────────────────────────────────────────────────

const PIPELINE_STAGES = [
  { id: "new",       label: "Novo",       count: 4 },
  { id: "contacted", label: "Contactado", count: 8 },
  { id: "replied",   label: "Respondeu",  count: 3 },
  { id: "qualified", label: "Qualificado",count: 7 },
  { id: "closed",    label: "Fechado",    count: 2 },
];

const PIPELINE_CARDS = [
  { id: "1", name: "Studio Move Pilates",  stage: "new",       value: "R$ 4.800",  source: "Google Maps" },
  { id: "2", name: "Café Ritual",          stage: "new",       value: "R$ 2.400",  source: "WhatsApp" },
  { id: "3", name: "Yoga Space BH",        stage: "contacted", value: "R$ 3.200",  source: "Orgânico" },
  { id: "4", name: "Wellness Club SP",     stage: "contacted", value: "R$ 6.500",  source: "Parceiro" },
  { id: "5", name: "Empório Natural",      stage: "contacted", value: "R$ 1.400",  source: "Instagram" },
  { id: "6", name: "Forma Pilates",        stage: "replied",   value: "R$ 5.200",  source: "Google Maps" },
  { id: "7", name: "Academia Premium Fit", stage: "replied",   value: "R$ 3.100",  source: "WhatsApp" },
  { id: "8", name: "Café Coextensão",      stage: "qualified", value: "R$ 2.800",  source: "Orgânico" },
  { id: "9", name: "Spa Harmonia",         stage: "qualified", value: "R$ 8.400",  source: "Parceiro" },
  { id: "10",name: "Natural & Co",         stage: "closed",    value: "R$ 4.200",  source: "Google Maps" },
  { id: "11",name: "Pilates Zone",         stage: "closed",    value: "R$ 3.600",  source: "Google Maps" },
];

// ─── Orders data ──────────────────────────────────────────────────────────────

const ORDERS = [
  { id: "WE-98210", client: "Studio Move Pilates", date: "12 Abr 2026", sku: "WE-001 · WE-002",    amount: "R$ 4.200", status: "active" },
  { id: "WE-98209", client: "Café Ritual",         date: "10 Abr 2026", sku: "WE-002",              amount: "R$ 1.650", status: "contacted" },
  { id: "WE-98208", client: "Wellness Club SP",    date: "08 Abr 2026", sku: "WE-001 · WE-003",    amount: "R$ 6.500", status: "active" },
  { id: "WE-98207", client: "Forma Pilates",       date: "05 Abr 2026", sku: "WE-001",              amount: "R$ 2.800", status: "inactive" },
  { id: "WE-98206", client: "Empório Natural",     date: "01 Abr 2026", sku: "WE-002 · WE-003",    amount: "R$ 1.960", status: "active" },
  { id: "WE-98205", client: "Spa Harmonia",        date: "28 Mar 2026", sku: "WE-001 · WE-002 · WE-003", amount: "R$ 8.400", status: "active" },
];

const ORDER_STATUS = { active: "Entregue", contacted: "Em trânsito", inactive: "Pendente" };

// ─── Sub-components ───────────────────────────────────────────────────────────

function Pipeline() {
  const cardsByStage = (stage) => PIPELINE_CARDS.filter((c) => c.stage === stage);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-sans text-sm text-we-gray">
          <span className="font-medium text-we-black">{PIPELINE_CARDS.length}</span> leads no pipeline
        </p>
        <button className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-4 py-2.5 rounded">
          <Plus size={13} /> Adicionar Lead
        </button>
      </div>

      {/* Kanban board */}
      <div className="flex gap-4 overflow-x-auto pb-2">
        {PIPELINE_STAGES.map((stage) => (
          <div key={stage.id} className="shrink-0 w-52">
            {/* Stage header */}
            <div className="flex items-center justify-between mb-3">
              <span className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">
                {stage.label}
              </span>
              <span
                className="font-mono text-2xs px-2 py-0.5 rounded-full"
                style={{ background: "#F0EDE8", color: "#6B6868" }}
              >
                {cardsByStage(stage.id).length}
              </span>
            </div>

            {/* Cards */}
            <div className="space-y-2">
              {cardsByStage(stage.id).map((card) => (
                <div
                  key={card.id}
                  className="bg-we-pure-white rounded-md p-4 cursor-pointer hover:shadow-sm transition-all"
                  style={{ border: "1px solid #E8E5E0" }}
                >
                  <p className="font-sans text-sm font-medium text-we-black leading-snug mb-2">
                    {card.name}
                  </p>
                  <p className="font-mono text-xs text-we-gold">{card.value}</p>
                  <div className="flex items-center justify-between mt-3">
                    <span className="font-sans text-2xs text-we-mid-gray">{card.source}</span>
                    <button className="text-we-mid-gray hover:text-we-charcoal transition-colors">
                      <Mail size={12} />
                    </button>
                  </div>
                </div>
              ))}

              {/* Empty drop target */}
              {cardsByStage(stage.id).length === 0 && (
                <div
                  className="rounded-md p-4 text-center"
                  style={{ border: "1px dashed #E8E5E0" }}
                >
                  <p className="font-sans text-xs text-we-mid-gray">Vazio</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Orders() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-sans text-sm text-we-gray">
          <span className="font-medium text-we-black">{ORDERS.length}</span> pedidos recentes
        </p>
        <button className="inline-flex items-center gap-2 font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
          Exportar
        </button>
      </div>

      <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
        <table className="w-full">
          <thead>
            <tr className="bg-we-soft-white">
              {["Pedido", "Cliente", "Data", "SKU", "Valor", "Status"].map((h) => (
                <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ORDERS.map((order, i) => (
              <tr
                key={order.id}
                className="hover:bg-we-soft-white transition-colors cursor-pointer"
                style={{ borderTop: "1px solid #E8E5E0" }}
              >
                <td className="px-6 py-4 font-mono text-xs text-we-charcoal">{order.id}</td>
                <td className="px-6 py-4 font-sans text-sm font-medium text-we-black">{order.client}</td>
                <td className="px-6 py-4 font-sans text-sm text-we-gray">{order.date}</td>
                <td className="px-6 py-4 font-mono text-xs text-we-mid-gray">{order.sku}</td>
                <td className="px-6 py-4 font-mono text-sm text-we-black">{order.amount}</td>
                <td className="px-6 py-4">
                  <Badge status={order.status} label={ORDER_STATUS[order.status]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main SalesCRM shell ──────────────────────────────────────────────────────

const TABS = [
  { id: "leads",    label: "Lead Search", Icon: Search },
  { id: "pipeline", label: "Pipeline",    Icon: GitBranch },
  { id: "orders",   label: "Orders",      Icon: ShoppingCart },
];

export default function SalesCRM() {
  const [activeTab, setActiveTab] = useState("leads");
  const [importedCount, setImportedCount] = useState(0);

  const handleImport = (leads) => {
    setImportedCount((c) => c + leads.length);
    // In production: POST /api/leads/import → creates Customers records
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-widest text-we-black">
            Sales & CRM
          </h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
            Prospecção, pipeline e pedidos B2B
          </p>
        </div>
        {importedCount > 0 && (
          <span
            className="font-sans text-xs tracking-wide px-4 py-2 rounded"
            style={{ background: "#F5EDD6", color: "#8A6820", border: "1px solid #E8D5A0" }}
          >
            {importedCount} lead{importedCount > 1 ? "s" : ""} importado{importedCount > 1 ? "s" : ""} para CRM
          </span>
        )}
      </div>

      {/* Tab bar */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 font-sans text-sm px-6 pb-3 tracking-wide transition-colors ${
              activeTab === id
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            <Icon size={14} className={activeTab === id ? "text-we-gold" : "text-we-mid-gray"} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "leads"    && <LeadGeneration onImport={handleImport} />}
      {activeTab === "pipeline" && <Pipeline />}
      {activeTab === "orders"   && <Orders />}
    </div>
  );
}
