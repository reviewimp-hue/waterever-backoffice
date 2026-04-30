import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo waterever transp.png";

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username.trim(), password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.message === "invalid_credentials"
          ? t("login.error_invalid")
          : t("login.error_generic")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex"
      style={{ background: "#F7F4EF" }}
    >
      {/* Left panel — decorative */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-16"
        style={{ background: "#1A1A18" }}
      >
        <div>
          <img src={logo} alt="Water Ever" className="h-8 opacity-90" />
        </div>
        <div className="space-y-4">
          <p
            className="font-display font-light leading-snug"
            style={{ fontSize: 36, color: "#F7F4EF", letterSpacing: "-0.01em" }}
          >
            Hidratação<br />com intenção.
          </p>
          <p className="font-sans text-sm" style={{ color: "#8A8880", letterSpacing: "0.04em" }}>
            Sistema operacional interno — Water Ever
          </p>
        </div>
        <p className="font-sans text-xs" style={{ color: "#4A4845" }}>
          © 2026 Water Ever. Uso interno.
        </p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center px-8">
        <div className="w-full max-w-sm">

          {/* Logo — mobile only */}
          <div className="lg:hidden mb-10">
            <img src={logo} alt="Water Ever" className="h-7" />
          </div>

          <div className="mb-8">
            <h1
              className="font-display font-light"
              style={{ fontSize: 28, color: "#1A1A18", letterSpacing: "-0.01em" }}
            >
              {t("login.title")}
            </h1>
            <p className="font-sans text-sm mt-1" style={{ color: "#8A8880", letterSpacing: "0.02em" }}>
              {t("login.subtitle")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div>
              <label
                className="block font-sans mb-1.5"
                style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "#8A8880" }}
              >
                {t("login.username")}
              </label>
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="seu.usuario"
                required
                className="w-full h-11 px-4 font-sans text-sm rounded bg-white placeholder-stone-400 focus:outline-none"
                style={{
                  border: "1px solid #D0C5B2",
                  color: "#1A1A18",
                  transition: "border-color 0.15s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#C9A84C")}
                onBlur={(e)  => (e.target.style.borderColor = "#D0C5B2")}
              />
            </div>

            {/* Password */}
            <div>
              <label
                className="block font-sans mb-1.5"
                style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "#8A8880" }}
              >
                {t("login.password")}
              </label>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full h-11 px-4 font-sans text-sm rounded bg-white placeholder-stone-400 focus:outline-none"
                style={{
                  border: "1px solid #D0C5B2",
                  color: "#1A1A18",
                  transition: "border-color 0.15s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#C9A84C")}
                onBlur={(e)  => (e.target.style.borderColor = "#D0C5B2")}
              />
            </div>

            {/* Error */}
            {error && (
              <p className="font-sans text-xs" style={{ color: "#8A3030" }}>
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 font-sans text-xs uppercase tracking-widest rounded transition-opacity"
              style={{
                background: "#1A1A18",
                color: "#F7F4EF",
                marginTop: 8,
                opacity: loading ? 0.6 : 1,
                letterSpacing: "0.1em",
              }}
            >
              {loading ? t("login.loading") : t("login.submit")}
            </button>
          </form>

          <p className="font-sans text-xs text-center mt-8" style={{ color: "#B0ACA6" }}>
            {t("login.contact_hint")}
          </p>
        </div>
      </div>
    </div>
  );
}
