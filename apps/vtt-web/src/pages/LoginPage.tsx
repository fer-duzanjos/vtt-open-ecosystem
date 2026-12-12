import { useState, type FormEvent } from "react";
import { rememberReturnPath } from "../auth.tsx";
import { passwordLoginEnabled, supabase } from "../supabase.ts";
import { Card, ErrorNotice } from "../components/Ui.tsx";

export function LoginPage({ returnPath }: { returnPath: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signInWithDiscord() {
    setBusy(true);
    setError(null);
    rememberReturnPath(returnPath);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: window.location.origin, scopes: "identify email" },
    });
    if (error) {
      setError("Não foi possível abrir o login do Discord. Tente de novo.");
      setBusy(false);
    }
  }

  return (
    <main className="page page-narrow">
      <div className="hero">
        <h1>Encruzilhada</h1>
        <p className="muted">A mesa virtual do nosso grupo de RPG.</p>
      </div>
      <Card>
        <button className="button button-discord button-block" onClick={signInWithDiscord} disabled={busy}>
          Entrar com Discord
        </button>
        <ErrorNotice message={error} />
        {passwordLoginEnabled && <PasswordLogin />}
      </Card>
    </main>
  );
}

// Local development and automated tests only (VITE_ENABLE_PASSWORD_LOGIN=true).
function PasswordLogin() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const displayName = String(form.get("displayName") ?? "");
    setBusy(true);
    setError(null);
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setError("Email ou senha inválidos.");
  }

  return (
    <form className="stack dev-login" onSubmit={submit} aria-label="Login de desenvolvimento">
      <p className="muted small">Login de desenvolvimento</p>
      {mode === "signup" && (
        <label>
          Nome
          <input name="displayName" required maxLength={80} />
        </label>
      )}
      <label>
        Email
        <input name="email" type="email" required autoComplete="email" />
      </label>
      <label>
        Senha
        <input name="password" type="password" required minLength={10} autoComplete="current-password" />
      </label>
      <ErrorNotice message={error} />
      <button className="button" type="submit" disabled={busy}>
        {mode === "signup" ? "Criar conta" : "Entrar"}
      </button>
      <button type="button" className="button button-ghost" onClick={() => setMode(mode === "signup" ? "signin" : "signup")}>
        {mode === "signup" ? "Já tenho conta" : "Criar conta de teste"}
      </button>
    </form>
  );
}
