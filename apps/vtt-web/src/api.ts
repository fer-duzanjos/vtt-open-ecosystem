import { supabase } from "./supabase.ts";

export type RulesetId = "dnd5e-2014" | "dnd5e-2024";
export type Role = "gm" | "player";
export type MembershipStatus = "invited" | "active" | "suspended";

export const RULESETS: ReadonlyArray<{ id: RulesetId; label: string }> = [
  { id: "dnd5e-2014", label: "D&D 5e (2014)" },
  { id: "dnd5e-2024", label: "D&D 5e (2024)" },
];

export function rulesetLabel(id: string): string {
  return RULESETS.find((ruleset) => ruleset.id === id)?.label ?? id;
}

export interface CampaignSummary {
  id: string;
  name: string;
  defaultRulesetId: RulesetId;
  role: Role;
  membershipStatus: MembershipStatus;
}

export interface Campaign {
  id: string;
  name: string;
  defaultRulesetId: RulesetId;
  ownerUserId: string;
}

export interface Member {
  userId: string;
  role: Role;
  status: MembershipStatus;
  displayName: string;
  avatarUrl: string | null;
}

export interface Character {
  id: string;
  name: string;
  rulesetId: RulesetId;
  controllerUserId: string | null;
}

export interface InviteLink {
  id: string;
  expiresAt: string;
  revokedAt: string | null;
  useCount: number;
}

export interface InvitePreview {
  campaignId: string;
  campaignName: string;
  membershipStatus: MembershipStatus | null;
}

/** A failure with a message that can be shown to the user as is. */
export class AppError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(errorMessage(code));
    this.code = code;
  }
}

const MESSAGES: Record<string, string> = {
  NOT_AUTHENTICATED: "Sua sessão expirou. Entre de novo.",
  NOT_A_MEMBER: "Você não participa desta campanha.",
  FORBIDDEN: "Você não tem permissão para fazer isso.",
  CAMPAIGN_ARCHIVED: "Esta campanha foi arquivada.",
  INVALID_CAMPAIGN: "Dê um nome à campanha (até 120 caracteres) e escolha a edição.",
  INVALID_CHARACTER: "Dê um nome ao personagem (até 120 caracteres) e escolha a edição.",
  INVALID_CONTROLLER: "Esse jogador não pode controlar o personagem.",
  INVITE_NOT_FOUND: "Este convite não existe, expirou ou foi cancelado. Peça um link novo ao mestre.",
  INVALID_INVITE: "O convite precisa valer entre 1 hora e 30 dias.",
  NETWORK: "Não foi possível falar com o servidor. Confira sua internet e tente de novo.",
};

export function errorMessage(code: string): string {
  return MESSAGES[code] ?? "Algo deu errado. Tente de novo em instantes.";
}

function fail(error: { message?: string; code?: string } | null): never {
  const message = error?.message ?? "";
  if (/^[A-Z_]+$/.test(message)) throw new AppError(message);
  if (/fetch|network/i.test(message)) throw new AppError("NETWORK");
  if (error?.code === "PGRST301" || /JWT/i.test(message)) throw new AppError("NOT_AUTHENTICATED");
  throw new AppError("UNKNOWN");
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) fail(error);
  return data as T;
}

export async function listMyCampaigns(userId: string): Promise<CampaignSummary[]> {
  const { data, error } = await supabase
    .from("campaign_memberships")
    .select("role, status, campaign:campaigns(id, name, default_ruleset_id)")
    .eq("user_id", userId)
    .in("status", ["active", "invited"])
    .order("created_at", { ascending: false });
  if (error) fail(error);
  return (data ?? []).flatMap((row) => {
    const campaign = row.campaign as unknown as { id: string; name: string; default_ruleset_id: RulesetId } | null;
    if (!campaign) return [];
    return [{
      id: campaign.id,
      name: campaign.name,
      defaultRulesetId: campaign.default_ruleset_id,
      role: row.role as Role,
      membershipStatus: row.status as MembershipStatus,
    }];
  });
}

export function createCampaign(name: string, rulesetId: RulesetId): Promise<string> {
  return rpc<string>("create_campaign", { p_name: name, p_ruleset_id: rulesetId });
}

export function acceptInvitation(campaignId: string): Promise<void> {
  return rpc<void>("accept_campaign_invitation", { p_campaign_id: campaignId });
}

export async function getCampaign(campaignId: string): Promise<Campaign | null> {
  const { data, error } = await supabase
    .from("campaigns")
    .select("id, name, default_ruleset_id, owner_user_id")
    .eq("id", campaignId)
    .maybeSingle();
  if (error) fail(error);
  if (!data) return null;
  return { id: data.id, name: data.name, defaultRulesetId: data.default_ruleset_id, ownerUserId: data.owner_user_id };
}

export async function listMembers(campaignId: string): Promise<Member[]> {
  const { data: memberships, error } = await supabase
    .from("campaign_memberships")
    .select("user_id, role, status, created_at")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: true });
  if (error) fail(error);
  const ids = (memberships ?? []).map((row) => row.user_id as string);
  const { data: profiles, error: profileError } = ids.length
    ? await supabase.from("profiles").select("user_id, display_name, avatar_url").in("user_id", ids)
    : { data: [], error: null };
  if (profileError) fail(profileError);
  const byId = new Map((profiles ?? []).map((profile) => [profile.user_id as string, profile]));
  return (memberships ?? []).map((row) => {
    const profile = byId.get(row.user_id as string);
    return {
      userId: row.user_id as string,
      role: row.role as Role,
      status: row.status as MembershipStatus,
      displayName: (profile?.display_name as string | undefined) ?? "Aventureiro",
      avatarUrl: (profile?.avatar_url as string | null | undefined) ?? null,
    };
  });
}

export async function listCharacters(campaignId: string): Promise<Character[]> {
  const { data, error } = await supabase
    .from("characters")
    .select("id, name, ruleset_id, controller_user_id")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: true });
  if (error) fail(error);
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    rulesetId: row.ruleset_id,
    controllerUserId: row.controller_user_id,
  }));
}

export function createCharacter(campaignId: string, name: string, rulesetId: RulesetId): Promise<string> {
  return rpc<string>("create_character", { p_campaign_id: campaignId, p_name: name, p_ruleset_id: rulesetId });
}

export async function listInviteLinks(campaignId: string): Promise<InviteLink[]> {
  const { data, error } = await supabase
    .from("campaign_invite_links")
    .select("id, expires_at, revoked_at, use_count, created_at")
    .eq("campaign_id", campaignId)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) fail(error);
  return (data ?? []).map((row) => ({
    id: row.id,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    useCount: row.use_count,
  }));
}

export function createInviteLink(campaignId: string): Promise<{ linkId: string; token: string; expiresAt: string }> {
  return rpc("create_campaign_invite_link", { p_campaign_id: campaignId, p_valid_hours: 168 });
}

export function revokeInviteLink(linkId: string): Promise<void> {
  return rpc<void>("revoke_campaign_invite_link", { p_link_id: linkId });
}

export function getInvitePreview(token: string): Promise<InvitePreview> {
  return rpc<InvitePreview>("get_invite_preview", { p_token: token });
}

export function joinWithInvite(token: string): Promise<string> {
  return rpc<string>("join_campaign_with_invite", { p_token: token });
}

export function inviteUrl(token: string): string {
  return `${window.location.origin}/convite/${token}`;
}
