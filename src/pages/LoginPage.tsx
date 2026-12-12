import { useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate, useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { hasAccount, isLoggedIn, login, register } from "../auth";

import SkyAtlas from "../components/SkyAtlas";
import Glyph from "../components/Glyph";

type Mode = "register" | "login";

export default function LoginPage() {
  const { t, i18n } = useTranslation();
  const { locale } = useParams();
  const current = locale === "en" ? "en" : "zh";
  const route = useLocation();
  const modal = useRef<HTMLDialogElement>(null);
  const [destination, setDestination] = useState<string>(route.state?.next || "");
  useEffect(() => {
    void i18n.changeLanguage(current);
    document.documentElement.lang = current;
    if (route.state?.next) modal.current?.showModal();
  }, [current, i18n, route.state]);
  const enter = (path?: string) => {
    setDestination(path?.slice(3) ?? "");
    modal.current?.showModal();
  };
  const [mode, setMode] = useState<Mode>(() => (hasAccount() ? "login" : "register"));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isLoggedIn()) return <Navigate to={`/${current}${destination}`} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (username.trim().length < 2 || username.trim().length > 32) {
      setError(t("login.invalidUsername"));
      return;
    }
    if (password.length < 6) {
      setError(t("login.shortPassword"));
      return;
    }
    setBusy(true);
    try {
      if (mode === "register") {
        await register(username.trim(), password);
      } else {
        await login(username.trim(), password);
      }
      // Completing the pending state triggers the single declarative redirect above.
    } catch (err) {
      setError(
        err instanceof Error && err.message === "account-exists" ? t("login.accountExists") : t("login.invalidCredentials")
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SkyAtlas locale={current} onPlan={() => enter()} onLogin={enter} />
      <dialog
        ref={modal}
        className="atlas-dialog login-card"
        onClose={() => {
          setError(null);
          setPassword("");
        }}
      >
        <button className="close-login" aria-label={t("login.backHome")} onClick={() => modal.current?.close()}>
          <Glyph icon="close" />
        </button>
        <Glyph icon="comet" size={38} />
        <h1>{t("login.welcome")}</h1>
        <h2>{mode === "register" ? t("login.registerTitle") : t("login.loginTitle")}</h2>
        <p className="login-hint">{mode === "register" ? t("login.createHint") : ""}</p>
        <form onSubmit={submit} className="login-form">
          <label className="field">
            <span>{t("login.username")}</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t("login.usernamePlaceholder")}
              autoComplete="username"
              maxLength={32}
            />
          </label>
          <label className="field">
            <span>{t("login.password")}</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("login.passwordPlaceholder")}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              minLength={6}
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? t("common.loading") : mode === "register" ? t("login.submitRegister") : t("login.submitLogin")}
          </button>
        </form>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setMode(mode === "register" ? "login" : "register");
            setError(null);
          }}
        >
          {mode === "register" ? t("login.loginTitle") : t("login.registerTitle")}
        </button>
        <p className="login-note">{t("login.localNote")}</p>
      </dialog>
    </>
  );
}
