import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import i18next from "i18next";
import Badge from "../components/ui/Badge";
import { useAuth } from "../context/AuthContext";

const INTEGRATIONS = [
  { name: "Stripe Payments",   status: "active",  labelKey: "settings.connected" },
  { name: "WhatsApp Business", status: "active",  labelKey: "settings.connected" },
  { name: "ReceitaWS (CNPJ)",  status: "active",  labelKey: "settings.connected" },
  { name: "Google Maps API",   status: "active",  labelKey: "settings.connected" },
  { name: "Gmail (Outreach)",  status: "warning", labelKey: "settings.disconnected" },
];

const LANG_OPTIONS = [
  { code: "pt-BR", flag: "🇧🇷", name: "Português Brasileiro", native: "Português Brasileiro" },
  { code: "en",    flag: "🇺🇸", name: "English",              native: "English" },
  { code: "de",    flag: "🇩🇪", name: "Deutsch",              native: "Deutsch" },
];

const PERMISSION_OPTIONS = ["Superuser", "Editor", "Viewer"];

// ── Shared input style helpers ──────────────────────────────────────────────
function Field({ label, hint, children }) {
  return (
    <div>
      <label className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray block mb-1.5">
        {label}
      </label>
      {children}
      {hint && <p className="font-sans text-xs text-we-mid-gray mt-1">{hint}</p>}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, type = "text" }) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full h-11 px-4 font-sans text-sm text-we-charcoal placeholder-we-mid-gray rounded bg-we-pure-white focus:outline-none"
      style={{ border: "1px solid #D0C5B2" }}
      onFocus={(e) => (e.target.style.border = "1.5px solid #C9A84C")}
      onBlur={(e)  => (e.target.style.border = "1px solid #D0C5B2")}
    />
  );
}

// ── User credential modal ────────────────────────────────────────────────────
function UserModal({ user, onClose, onSave, isSuperuser }) {
  const { t } = useTranslation();
  const isNew = !user?.id;

  const [form, setForm] = useState({
    name:       user?.name       || "",
    role:       user?.role       || "",
    permission: user?.permission || "Viewer",
    username:   user?.username   || "",
    password:   "",
    confirmPwd: "",
  });
  const [error, setError]     = useState("");
  const [saving, setSaving]   = useState(false);

  const set = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));

  const handleSave = async () => {
    setError("");
    if (isNew && (!form.name || !form.username || !form.password)) {
      setError(t("settings.error_required_fields"));
      return;
    }
    if (form.password && form.password !== form.confirmPwd) {
      setError(t("settings.error_pwd_mismatch"));
      return;
    }
    setSaving(true);
    try {
      await onSave(form, user?.id);
      onClose();
    } catch (err) {
      setError(err.message === "username_taken" ? t("settings.error_username_taken") : t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(26,26,24,0.45)" }}>
      <div className="bg-we-pure-white rounded-md w-full max-w-md mx-4 overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
        {/* Header */}
        <div className="px-6 py-5 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
          <p className="font-sans text-sm font-medium text-we-black">
            {isNew ? t("settings.add_user") : t("settings.edit_user")}
          </p>
          <button onClick={onClose} className="text-we-mid-gray hover:text-we-charcoal text-lg leading-none">×</button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {isNew && (
            <>
              <Field label={t("settings.field_name")}>
                <TextInput value={form.name} onChange={set("name")} placeholder="Nome completo" />
              </Field>
              <Field label={t("settings.field_role")}>
                <TextInput value={form.role} onChange={set("role")} placeholder="Ex: Gestor de Supply Chain" />
              </Field>
            </>
          )}

          <Field label={t("settings.field_permission")}>
            <select
              value={form.permission}
              onChange={set("permission")}
              disabled={!isSuperuser}
              className="w-full h-11 px-4 font-sans text-sm text-we-charcoal rounded bg-we-pure-white focus:outline-none"
              style={{ border: "1px solid #D0C5B2" }}
            >
              {PERMISSION_OPTIONS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </Field>

          <Field label={t("settings.field_username")}>
            <TextInput value={form.username} onChange={set("username")} placeholder="usuario.login" />
          </Field>

          <Field label={isNew ? t("settings.field_password") : t("settings.field_new_password")}
                 hint={!isNew ? t("settings.hint_leave_blank") : undefined}>
            <TextInput type="password" value={form.password} onChange={set("password")} placeholder="••••••••" />
          </Field>

          {form.password && (
            <Field label={t("settings.field_confirm_password")}>
              <TextInput type="password" value={form.confirmPwd} onChange={set("confirmPwd")} placeholder="••••••••" />
            </Field>
          )}

          {error && (
            <p className="font-sans text-xs" style={{ color: "#8A3030" }}>{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 flex items-center justify-end gap-3" style={{ borderTop: "1px solid #E8E5E0" }}>
          <button
            onClick={onClose}
            className="font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded hover:bg-we-warm-white"
            style={{ border: "1px solid #E8E5E0", color: "#6B6860" }}
          >
            {t("common.cancel")}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded"
            style={{ background: "#1A1A18", color: "#F7F4EF", opacity: saving ? 0.6 : 1 }}
          >
            {saving ? t("common.loading") : t("common.save")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────
export default function Settings() {
  const { t, i18n } = useTranslation();
  const { user: currentUser, authFetch, logout } = useAuth();
  const isSuperuser = currentUser?.permission === "Superuser";

  const [section, setSection] = useState("identity");
  const [users, setUsers]     = useState([]);
  const [modal, setModal]     = useState(null); // null | { user } | { user: {} } for new
  const [toast, setToast]     = useState("");

  const SECTIONS = [
    { id: "identity",     key: "settings.tab_identity" },
    { id: "access",       key: "settings.tab_access" },
    { id: "integrations", key: "settings.tab_integrations" },
    { id: "language",     key: "settings.tab_language" },
    { id: "advanced",     key: "settings.tab_advanced" },
  ];

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const loadUsers = useCallback(async () => {
    try {
      const res = await authFetch("http://localhost:5002/api/auth/users");
      if (res.ok) setUsers(await res.json());
    } catch {}
  }, [authFetch]);

  useEffect(() => {
    if (section === "access") loadUsers();
  }, [section, loadUsers]);

  const handleSaveUser = async (form, userId) => {
    const body = {
      name: form.name,
      role: form.role,
      permission: form.permission,
      username: form.username,
      ...(form.password ? { password: form.password } : {}),
    };

    if (userId) {
      const res = await authFetch(`http://localhost:5002/api/auth/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "error");
      }
    } else {
      const res = await authFetch("http://localhost:5002/api/auth/users", {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "error");
      }
    }
    await loadUsers();
    showToast(t("common.success"));
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm(t("settings.confirm_delete_user"))) return;
    const res = await authFetch(`http://localhost:5002/api/auth/users/${userId}`, { method: "DELETE" });
    if (res.ok) {
      await loadUsers();
      showToast(t("settings.user_deleted"));
    }
  };

  const handleLangChange = (code) => {
    i18next.changeLanguage(code);
    localStorage.setItem("we-lang", code);
  };

  return (
    <div className="space-y-8 max-w-3xl">
      {/* Toast */}
      {toast && (
        <div
          className="fixed top-5 right-5 z-50 font-sans text-xs px-5 py-3 rounded shadow"
          style={{ background: "#1A1A18", color: "#F7F4EF" }}
        >
          {toast}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <UserModal
          user={modal.user}
          onClose={() => setModal(null)}
          onSave={handleSaveUser}
          isSuperuser={isSuperuser}
        />
      )}

      {/* Header */}
      <div>
        <h1 className="font-display font-light text-3xl tracking-wide text-we-black">{t("settings.title")}</h1>
        <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">{t("settings.subtitle")}</p>
      </div>

      {/* Section nav */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSection(s.id)}
            className={`font-sans text-sm px-6 pb-3 tracking-wide transition-colors ${
              section === s.id
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            {t(s.key)}
          </button>
        ))}
      </div>

      {/* ── Identity ─────────────────────────────────────────────────── */}
      {section === "identity" && (
        <div className="space-y-6">
          <div className="bg-we-pure-white rounded-md px-6 py-6 space-y-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-2">{t("settings.corporate_identity")}</p>
            {[
              { label: "Nome da Entidade",  placeholder: "Water Ever Ltda.",                         hint: "Razão social para distribuição e gestão digital" },
              { label: "CNPJ",              placeholder: "00.000.000/0001-00",                       hint: "Identificador fiscal nacional" },
              { label: "Endereço Fiscal",   placeholder: "Rua das Palmeiras, 80 — São Paulo, SP",   hint: "Endereço para conformidade regulatória" },
            ].map(({ label, placeholder, hint }) => (
              <Field key={label} label={label} hint={hint}>
                <TextInput placeholder={placeholder} value="" onChange={() => {}} />
              </Field>
            ))}
            <div className="pt-2">
              <button className="bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-6 py-2.5 rounded">
                {t("settings.save_changes")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Access ───────────────────────────────────────────────────── */}
      {section === "access" && (
        <div className="space-y-4">
          <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
              <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{t("settings.access_management")}</p>
              {isSuperuser && (
                <button
                  onClick={() => setModal({ user: {} })}
                  className="bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-4 py-2 rounded"
                >
                  + {t("settings.add_user")}
                </button>
              )}
            </div>

            <table className="w-full">
              <thead>
                <tr className="bg-we-soft-white">
                  {[t("settings.col_user"), t("settings.col_role"), t("settings.col_username"), t("settings.col_permission"), ""].map((h) => (
                    <th key={h} className="px-5 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ borderTop: "1px solid #E8E5E0" }}>
                    <td className="px-5 py-4 font-sans text-sm font-medium text-we-black">{u.name}</td>
                    <td className="px-5 py-4 font-sans text-xs text-we-gray">{u.role}</td>
                    <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{u.username}</td>
                    <td className="px-5 py-4">
                      <Badge
                        status={u.permission === "Superuser" ? "active" : u.permission === "Editor" ? "contacted" : "inactive"}
                        label={u.permission}
                      />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setModal({ user: u })}
                          className="font-sans text-xs text-we-mid-gray hover:text-we-charcoal px-2 py-1 rounded hover:bg-we-warm-white"
                        >
                          {t("common.edit")}
                        </button>
                        {isSuperuser && u.id !== currentUser?.id && (
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="font-sans text-xs px-2 py-1 rounded hover:bg-we-warm-white"
                            style={{ color: "#8A3030" }}
                          >
                            {t("common.delete")}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Session */}
          <div className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{t("settings.session")}</p>
            <p className="font-sans text-sm text-we-charcoal mb-4">
              {t("settings.logged_in_as")} <span className="font-medium">{currentUser?.name}</span>
              {" "}·{" "}
              <span className="font-mono text-xs">{currentUser?.username}</span>
            </p>
            <button
              onClick={logout}
              className="font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded"
              style={{ border: "1px solid #D0C5B2", color: "#6B6860" }}
            >
              {t("settings.logout")}
            </button>
          </div>
        </div>
      )}

      {/* ── Integrations ─────────────────────────────────────────────── */}
      {section === "integrations" && (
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
                <p className="font-sans text-sm font-medium text-we-black">{intg.name}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge status={intg.status} label={t(intg.labelKey)} />
                <button className="font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded hover:bg-we-warm-white" style={{ border: "1px solid #E8E5E0" }}>
                  {t("settings.configure")}
                </button>
              </div>
            </div>
          ))}
          <p className="font-sans text-xs text-we-mid-gray pt-2">
            API Webhooks operando com 99.9% de uptime. Última auditoria de segurança: 12 de abril de 2026.
          </p>
        </div>
      )}

      {/* ── Language ─────────────────────────────────────────────────── */}
      {section === "language" && (
        <div className="space-y-6">
          <div className="bg-we-pure-white rounded-md px-6 py-6" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-sm font-medium text-we-black mb-1">{t("settings.language_title")}</p>
            <p className="font-sans text-xs text-we-mid-gray mb-6">{t("settings.language_desc")}</p>
            <div className="space-y-3">
              {LANG_OPTIONS.map(({ code, flag, name, native }) => {
                const active = i18n.language === code;
                return (
                  <button
                    key={code}
                    onClick={() => handleLangChange(code)}
                    className="w-full text-left rounded-md px-5 py-4 flex items-center gap-4 transition-colors hover:bg-we-soft-white"
                    style={{
                      border: "1px solid #E8E5E0",
                      borderLeft: active ? "2px solid #C9A84C" : "1px solid #E8E5E0",
                      background: active ? "#FEFCF8" : "#FFFFFF",
                    }}
                  >
                    <span style={{ fontSize: 22 }}>{flag}</span>
                    <div>
                      <p className="font-sans text-sm font-medium text-we-black">{name}</p>
                      {name !== native && <p className="font-sans text-xs text-we-mid-gray">{native}</p>}
                    </div>
                    {active && (
                      <span className="ml-auto font-sans text-2xs uppercase tracking-widest rounded" style={{ fontSize: 9, padding: "2px 8px", background: "#F5EDD6", color: "#8A6820", letterSpacing: "0.08em" }}>
                        ✓ Active
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Advanced ─────────────────────────────────────────────────── */}
      {section === "advanced" && (
        <div className="space-y-4">
          <div className="bg-we-pure-white rounded-md px-6 py-6 space-y-4" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-2">{t("settings.data_privacy")}</p>
            {["Exportar todos os dados (CSV)", "Exportar registros de auditoria", "Redefinir integrações"].map((action) => (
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
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{t("settings.danger_zone")}</p>
            <button className="font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded" style={{ border: "1px solid #8A3030", color: "#8A3030" }}>
              {t("settings.delete_account")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
