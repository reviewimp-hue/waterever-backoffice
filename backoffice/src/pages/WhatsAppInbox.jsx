import { useState } from "react";
import { useTranslation } from "react-i18next";

const CONVERSATIONS = [
  {
    id: 1,
    name: "Estúdio Pilates Forma",
    preview: "Olá! Gostaríamos de fazer um pedido mensal de 200 unidades...",
    time: "12:45",
    unread: 2,
    status: "VIP",
    tag: "sales",
  },
  {
    id: 2,
    name: "Café Ritual",
    preview: "Acabamos de receber a entrega. Excelente, como sempre.",
    time: "Ontem",
    unread: 0,
    status: "Active",
    tag: "sales",
  },
  {
    id: 3,
    name: "Yoga Space BH",
    preview: "Poderia nos enviar mais informações sobre o plano mensal?",
    time: "Qua",
    unread: 1,
    status: "Active",
    tag: "leads",
  },
  {
    id: 4,
    name: "Marina F. — D2C",
    preview: "Quando sai meu próximo pedido da assinatura?",
    time: "Seg",
    unread: 0,
    status: "Member",
    tag: "d2c",
  },
];

const MESSAGES = [
  { from: "client", text: "Olá! Gostaríamos de fazer um pedido mensal de 200 unidades de Noir Citrus.", time: "10:15" },
  { from: "agent",  text: "Olá! Que ótimo. Temos disponibilidade. Qual a frequência desejada — semanal ou mensal fixo?", time: "10:18" },
  { from: "client", text: "Mensal fixo seria perfeito. Podemos fechar uma proposta?", time: "10:42" },
  { from: "agent",  text: "Claro! Vou preparar a proposta com valores B2B e enviar por aqui ainda hoje.", time: "10:45" },
  { from: "client", text: "Perfeito. Obrigada, ficamos no aguardo!", time: "12:45" },
];

const FILTER_TAB_KEYS = [
  { id: "all",    key: "whatsapp.filter_all" },
  { id: "unread", key: "whatsapp.filter_unread" },
  { id: "b2b",    key: "whatsapp.filter_b2b" },
  { id: "d2c",    key: "whatsapp.filter_d2c" },
];

export default function WhatsAppInbox() {
  const { t } = useTranslation();
  const [activeConv, setActiveConv] = useState(CONVERSATIONS[0]);
  const [filterTab, setFilterTab] = useState("all");
  const [message, setMessage] = useState("");

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)]">
      {/* Header */}
      <div>
        <h1 className="font-display font-light text-3xl tracking-wide text-we-black">{t('whatsapp.title')}</h1>
        <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
          {t('whatsapp.subtitle')}
        </p>
      </div>

      {/* 3-column inbox layout */}
      <div className="flex gap-0 rounded-md overflow-hidden flex-1" style={{ border: "1px solid #E8E5E0", height: "calc(100vh - 200px)" }}>

        {/* Conversation List */}
        <div className="w-72 shrink-0 bg-we-warm-white flex flex-col" style={{ borderRight: "1px solid #E8E5E0" }}>
          {/* Filter tabs */}
          <div className="px-4 py-3 flex gap-1 flex-wrap" style={{ borderBottom: "1px solid #E8E5E0" }}>
            {FILTER_TAB_KEYS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterTab(tab.id)}
                className={`font-sans text-2xs uppercase tracking-widest px-3 py-1.5 rounded-full transition-colors ${
                  filterTab === tab.id
                    ? "bg-we-black text-we-soft-white"
                    : "text-we-charcoal hover:bg-we-light-gray"
                }`}
              >
                {t(tab.key)}
              </button>
            ))}
          </div>

          {/* Conversation items */}
          <div className="flex-1 overflow-y-auto divide-y divide-we-light-gray">
            {CONVERSATIONS.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setActiveConv(conv)}
                className={`w-full text-left px-4 py-4 transition-colors ${
                  activeConv.id === conv.id ? "bg-we-soft-white" : "hover:bg-we-light-gray"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-sans text-sm font-medium text-we-black truncate">{conv.name}</span>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {conv.unread > 0 && (
                      <span className="w-5 h-5 rounded-full bg-we-gold text-we-black text-2xs font-medium flex items-center justify-center">
                        {conv.unread}
                      </span>
                    )}
                    <span className="font-sans text-2xs text-we-mid-gray">{conv.time}</span>
                  </div>
                </div>
                <p className="font-sans text-xs text-we-gray truncate leading-relaxed">{conv.preview}</p>
                <span className="inline-block mt-1.5 font-sans text-2xs uppercase tracking-widest text-we-mid-gray">
                  {conv.status}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Chat panel */}
        <div className="flex-1 flex flex-col bg-we-soft-white">
          {/* Chat header */}
          <div className="px-6 py-4 bg-we-pure-white flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <div>
              <p className="font-sans text-sm font-medium text-we-black">{activeConv.name}</p>
              <p className="font-sans text-xs text-we-mid-gray">{activeConv.status} · WhatsApp Business</p>
            </div>
            <div className="flex gap-2">
              <button className="font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded hover:bg-we-warm-white" style={{ border: "1px solid #E8E5E0" }}>
                {t('whatsapp.view_profile')}
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
            {MESSAGES.map((msg, i) => (
              <div key={i} className={`flex ${msg.from === "agent" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-xs px-4 py-3 rounded-md font-sans text-sm leading-relaxed ${
                    msg.from === "agent"
                      ? "bg-we-black text-we-soft-white"
                      : "bg-we-pure-white text-we-charcoal"
                  }`}
                  style={{ border: msg.from === "client" ? "1px solid #E8E5E0" : undefined }}
                >
                  <p>{msg.text}</p>
                  <p className={`text-2xs mt-1 ${msg.from === "agent" ? "text-we-mid-gray" : "text-we-mid-gray"}`}>
                    {msg.time}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Input */}
          <div className="px-6 py-4 bg-we-pure-white" style={{ borderTop: "1px solid #E8E5E0" }}>
            <div className="flex gap-3">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t('whatsapp.type_message')}
                className="flex-1 h-10 px-4 font-sans text-sm text-we-charcoal placeholder-we-mid-gray rounded bg-we-soft-white focus:outline-none"
                style={{ border: "1px solid #E8E5E0" }}
              />
              <button className="bg-we-black text-we-soft-white px-5 h-10 rounded font-sans text-xs tracking-widest uppercase">
                {t('whatsapp.send')}
              </button>
            </div>
          </div>
        </div>

        {/* Client profile panel */}
        <div className="w-64 shrink-0 bg-we-pure-white p-6 space-y-6" style={{ borderLeft: "1px solid #E8E5E0" }}>
          <div>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t('whatsapp.client_profile')}</p>
            <div className="w-12 h-12 rounded-full bg-we-warm-white flex items-center justify-center mb-3">
              <span className="font-display font-light text-lg text-we-charcoal">
                {activeConv.name.charAt(0)}
              </span>
            </div>
            <p className="font-sans text-sm font-medium text-we-black">{activeConv.name}</p>
            <p className="font-sans text-xs text-we-mid-gray mt-0.5">{activeConv.status}</p>
          </div>

          <div className="space-y-3" style={{ borderTop: "1px solid #E8E5E0", paddingTop: "1.25rem" }}>
            {[
              { label: "Canal", value: "WhatsApp Business" },
              { label: "Segmento", value: "B2B" },
              { label: "Responsável", value: "Equipe Comercial" },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{label}</p>
                <p className="font-sans text-sm text-we-charcoal mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2" style={{ borderTop: "1px solid #E8E5E0", paddingTop: "1.25rem" }}>
            {["Criar Proposta", "Adicionar ao CRM", "Marcar como VIP"].map((action) => (
              <button
                key={action}
                className="w-full text-left font-sans text-xs text-we-charcoal px-4 py-2.5 rounded hover:bg-we-warm-white transition-colors"
                style={{ border: "1px solid #E8E5E0" }}
              >
                {action}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
