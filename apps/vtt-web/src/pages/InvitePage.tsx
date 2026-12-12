import { useState } from "react";
import { getInvitePreview, joinWithInvite } from "../api.ts";
import { describeError, useAsync } from "../hooks.ts";
import { Link, useRouter } from "../router.tsx";
import { Card, ErrorNotice, Loading } from "../components/Ui.tsx";

export function InvitePage({ token }: { token: string }) {
  const { navigate } = useRouter();
  const preview = useAsync(() => getInvitePreview(token), [token]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function join() {
    setBusy(true);
    setError(null);
    try {
      const campaignId = await joinWithInvite(token);
      navigate(`/campanhas/${campaignId}`);
    } catch (reason) {
      setError(describeError(reason));
      setBusy(false);
    }
  }

  return (
    <main className="page page-narrow">
      {preview.loading && <Loading />}
      {preview.error && (
        <Card title="Convite inválido">
          <ErrorNotice message={preview.error} />
          <Link to="/" className="button">Ir para minhas campanhas</Link>
        </Card>
      )}
      {preview.data && (
        <Card title="Convite para a mesa">
          <p>
            Você foi convidado para <strong>{preview.data.campaignName}</strong>.
          </p>
          {preview.data.membershipStatus === "active" ? (
            <Link to={`/campanhas/${preview.data.campaignId}`} className="button">
              Você já participa. Abrir campanha
            </Link>
          ) : (
            <button className="button button-block" onClick={join} disabled={busy}>
              Entrar na campanha
            </button>
          )}
          <ErrorNotice message={error} />
        </Card>
      )}
    </main>
  );
}
