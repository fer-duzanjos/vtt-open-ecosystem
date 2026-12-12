import { useState, type FormEvent } from "react";
import { acceptInvitation, createCampaign, listMyCampaigns, RULESETS, rulesetLabel, type RulesetId } from "../api.ts";
import { useAuth } from "../auth.tsx";
import { describeError, useAsync } from "../hooks.ts";
import { Link, useRouter } from "../router.tsx";
import { Card, ErrorNotice, Loading } from "../components/Ui.tsx";

export function CampaignsPage() {
  const { session } = useAuth();
  const userId = session!.user.id;
  const campaigns = useAsync(() => listMyCampaigns(userId), [userId]);
  const [creating, setCreating] = useState(false);

  return (
    <main className="page">
      <div className="page-title">
        <h1>Minhas campanhas</h1>
        {!creating && (
          <button className="button" onClick={() => setCreating(true)}>
            Nova campanha
          </button>
        )}
      </div>

      {creating && <NewCampaignForm onCancel={() => setCreating(false)} />}

      <ErrorNotice message={campaigns.error} />
      {campaigns.loading && !campaigns.data && <Loading />}
      {campaigns.data && campaigns.data.length === 0 && !creating && (
        <Card>
          <p>Você ainda não está em nenhuma campanha.</p>
          <p className="muted">Crie uma como mestre, ou peça ao seu mestre o link de convite.</p>
        </Card>
      )}
      <ul className="list" aria-label="Campanhas">
        {campaigns.data?.map((campaign) => (
          <li key={campaign.id} className="list-item">
            {campaign.membershipStatus === "invited" ? (
              <PendingInvitation campaignId={campaign.id} name={campaign.name} onAccepted={campaigns.reload} />
            ) : (
              <Link to={`/campanhas/${campaign.id}`} className="list-link">
                <span className="list-title">{campaign.name}</span>
                <span className="muted small">
                  {campaign.role === "gm" ? "Mestre" : "Jogador"} · {rulesetLabel(campaign.defaultRulesetId)}
                </span>
              </Link>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}

function NewCampaignForm({ onCancel }: { onCancel: () => void }) {
  const { navigate } = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const id = await createCampaign(String(form.get("name") ?? ""), String(form.get("ruleset")) as RulesetId);
      navigate(`/campanhas/${id}`);
    } catch (reason) {
      setError(describeError(reason));
      setBusy(false);
    }
  }

  return (
    <Card title="Nova campanha">
      <form className="stack" onSubmit={submit}>
        <label>
          Nome da campanha
          <input name="name" required maxLength={120} autoFocus />
        </label>
        <label>
          Edição padrão
          <select name="ruleset" defaultValue="dnd5e-2014">
            {RULESETS.map((ruleset) => (
              <option key={ruleset.id} value={ruleset.id}>
                {ruleset.label}
              </option>
            ))}
          </select>
        </label>
        <p className="muted small">Cada personagem pode escolher a própria edição depois.</p>
        <ErrorNotice message={error} />
        <div className="row">
          <button className="button" type="submit" disabled={busy}>
            Criar campanha
          </button>
          <button className="button button-ghost" type="button" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </form>
    </Card>
  );
}

function PendingInvitation({ campaignId, name, onAccepted }: { campaignId: string; name: string; onAccepted: () => void }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="list-link">
      <span className="list-title">{name}</span>
      <span className="muted small">Convite pendente</span>
      <button
        className="button"
        onClick={async () => {
          try {
            await acceptInvitation(campaignId);
            onAccepted();
          } catch (reason) {
            setError(describeError(reason));
          }
        }}
      >
        Aceitar convite
      </button>
      <ErrorNotice message={error} />
    </div>
  );
}
