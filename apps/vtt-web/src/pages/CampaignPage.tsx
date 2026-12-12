import { useState, type FormEvent } from "react";
import {
  createCharacter,
  createInviteLink,
  getCampaign,
  inviteUrl,
  listCharacters,
  listInviteLinks,
  listMembers,
  revokeInviteLink,
  RULESETS,
  rulesetLabel,
  type Campaign,
  type Character,
  type Member,
  type RulesetId,
} from "../api.ts";
import { useAuth } from "../auth.tsx";
import { describeError, useAsync } from "../hooks.ts";
import { Link } from "../router.tsx";
import { Avatar, Card, ErrorNotice, Loading } from "../components/Ui.tsx";

export function CampaignPage({ campaignId }: { campaignId: string }) {
  const { session } = useAuth();
  const userId = session!.user.id;
  const campaign = useAsync(() => getCampaign(campaignId), [campaignId]);
  const members = useAsync(() => listMembers(campaignId), [campaignId]);
  const characters = useAsync(() => listCharacters(campaignId), [campaignId]);

  if (campaign.loading && !campaign.data) return <main className="page"><Loading /></main>;
  if (campaign.error) return <main className="page"><ErrorNotice message={campaign.error} /></main>;
  if (!campaign.data) {
    return (
      <main className="page">
        <Card title="Campanha não encontrada">
          <p>Ela não existe ou você não participa dela.</p>
          <Link to="/" className="button">Voltar às campanhas</Link>
        </Card>
      </main>
    );
  }

  const me = members.data?.find((member) => member.userId === userId);
  const isGm = me?.role === "gm";

  return (
    <main className="page">
      <p className="breadcrumb"><Link to="/">Minhas campanhas</Link></p>
      <div className="page-title">
        <h1>{campaign.data.name}</h1>
        <span className="badge">{isGm ? "Você é o mestre" : "Você é jogador"}</span>
      </div>

      <div className="grid">
        <MembersCard members={members.data} error={members.error} />
        <CharactersCard
          campaign={campaign.data}
          characters={characters.data}
          members={members.data ?? []}
          error={characters.error}
          userId={userId}
          onCreated={characters.reload}
        />
        {isGm && <InviteCard campaignId={campaignId} onChanged={members.reload} />}
        <Card title="Mapa e cenas">
          <p className="muted">Em breve: o mestre sobe o mapa, coloca os tokens e todo mundo joga junto.</p>
        </Card>
      </div>
    </main>
  );
}

function MembersCard({ members, error }: { members: Member[] | undefined; error: string | null }) {
  return (
    <Card title="Grupo">
      <ErrorNotice message={error} />
      {!members && !error && <Loading />}
      <ul className="people" aria-label="Membros">
        {members?.map((member) => (
          <li key={member.userId}>
            <Avatar name={member.displayName} url={member.avatarUrl} />
            <span>{member.displayName}</span>
            <span className="muted small">
              {member.role === "gm" ? "Mestre" : "Jogador"}
              {member.status === "invited" && " · convidado"}
              {member.status === "suspended" && " · suspenso"}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function CharactersCard(props: {
  campaign: Campaign;
  characters: Character[] | undefined;
  members: Member[];
  error: string | null;
  userId: string;
  onCreated: () => void;
}) {
  const { campaign, characters, members, error, userId, onCreated } = props;
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const names = new Map(members.map((member) => [member.userId, member.displayName]));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    setFormError(null);
    try {
      await createCharacter(campaign.id, String(form.get("name") ?? ""), String(form.get("ruleset")) as RulesetId);
      formElement.reset();
      onCreated();
    } catch (reason) {
      setFormError(describeError(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Personagens">
      <ErrorNotice message={error} />
      {characters && characters.length === 0 && <p className="muted">Nenhum personagem ainda.</p>}
      <ul className="list compact" aria-label="Personagens">
        {characters?.map((character) => (
          <li key={character.id} className="list-item">
            <span className="list-title">{character.name}</span>
            <span className="muted small">
              {rulesetLabel(character.rulesetId)} ·{" "}
              {character.controllerUserId === null
                ? "controlado pelo mestre"
                : character.controllerUserId === userId
                  ? "seu"
                  : names.get(character.controllerUserId) ?? "outro jogador"}
            </span>
          </li>
        ))}
      </ul>
      <form className="stack" onSubmit={submit} aria-label="Novo personagem">
        <label>
          Nome do personagem
          <input name="name" required maxLength={120} />
        </label>
        <label>
          Edição
          <select name="ruleset" defaultValue={campaign.defaultRulesetId}>
            {RULESETS.map((ruleset) => (
              <option key={ruleset.id} value={ruleset.id}>
                {ruleset.label}
              </option>
            ))}
          </select>
        </label>
        <ErrorNotice message={formError} />
        <button className="button" type="submit" disabled={busy}>
          Criar personagem
        </button>
      </form>
    </Card>
  );
}

function InviteCard({ campaignId, onChanged }: { campaignId: string; onChanged: () => void }) {
  const links = useAsync(() => listInviteLinks(campaignId), [campaignId]);
  const [created, setCreated] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setError(null);
    setCopied(false);
    try {
      const link = await createInviteLink(campaignId);
      setCreated(inviteUrl(link.token));
      links.reload();
      onChanged();
    } catch (reason) {
      setError(describeError(reason));
    }
  }

  async function copy() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function revoke(linkId: string) {
    setError(null);
    try {
      await revokeInviteLink(linkId);
      links.reload();
    } catch (reason) {
      setError(describeError(reason));
    }
  }

  return (
    <Card title="Convidar jogadores">
      <p className="muted small">Gere um link e mande no grupo do Discord. Ele vale por 7 dias e você pode cancelar quando quiser.</p>
      <button className="button" onClick={create}>
        Gerar link de convite
      </button>
      {created && (
        <div className="invite-link">
          <input readOnly value={created} aria-label="Link de convite" onFocus={(event) => event.currentTarget.select()} />
          <button className="button button-ghost" onClick={copy}>
            {copied ? "Copiado!" : "Copiar"}
          </button>
          <p className="muted small">Este link só aparece agora. Se perder, gere outro.</p>
        </div>
      )}
      <ErrorNotice message={error ?? links.error} />
      {links.data && links.data.length > 0 && (
        <ul className="list compact" aria-label="Links ativos">
          {links.data.map((link) => (
            <li key={link.id} className="list-item row-between">
              <span className="small">
                Vale até {new Date(link.expiresAt).toLocaleDateString("pt-BR")} · usado {link.useCount}{" "}
                {link.useCount === 1 ? "vez" : "vezes"}
              </span>
              <button className="button button-ghost button-small" onClick={() => revoke(link.id)}>
                Cancelar link
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
