import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import {
  createTestDatabase,
  rejectsWithCode,
  rejectsWithPermissionError,
  seedCampaign,
} from "./support/database.mjs";

const TABLES = [
  "profiles",
  "campaigns",
  "campaign_memberships",
  "characters",
  "scenes",
  "tokens",
  "scene_events",
  "campaign_invite_links",
];

let db;
before(async () => {
  db = await createTestDatabase();
});
after(async () => {
  await db?.close();
});

test("creating a campaign makes the creator its active GM in one step", async () => {
  const gm = await db.createUser("Creator");
  const campaignId = await db.rpc(gm, "create_campaign", { p_name: "  Curse  ", p_ruleset_id: "dnd5e-2024" });
  const [campaign] = await db.as(gm, "select name, owner_user_id, default_ruleset_id from public.campaigns where id = $1", [campaignId]);
  assert.deepEqual(campaign, { name: "Curse", owner_user_id: gm, default_ruleset_id: "dnd5e-2024" });
  const memberships = await db.as(gm, "select user_id, role, status from public.campaign_memberships where campaign_id = $1", [campaignId]);
  assert.deepEqual(memberships, [{ user_id: gm, role: "gm", status: "active" }]);
});

test("campaign creation rejects unknown rulesets and blank names", async () => {
  const gm = await db.createUser("Creator");
  await rejectsWithCode(db.rpc(gm, "create_campaign", { p_name: "X", p_ruleset_id: "pathfinder" }), "INVALID_CAMPAIGN");
  await rejectsWithCode(db.rpc(gm, "create_campaign", { p_name: "   ", p_ruleset_id: "dnd5e-2014" }), "INVALID_CAMPAIGN");
});

test("anonymous users cannot read any table or call any command", async () => {
  await seedCampaign(db);
  for (const table of TABLES) {
    await rejectsWithPermissionError(db.as(null, `select * from public.${table}`));
  }
  await rejectsWithPermissionError(db.rpc(null, "create_campaign", { p_name: "Anon", p_ruleset_id: "dnd5e-2014" }));
  await rejectsWithPermissionError(db.rpc(null, "get_scene_snapshot", { p_scene_id: crypto.randomUUID() }));
});

test("a user who knows the ids of another campaign sees nothing from it", async () => {
  const seed = await seedCampaign(db);
  const outsider = await db.createUser("Outsider");
  const counts = await db.as(
    outsider,
    `select
       (select count(*)::int from public.campaigns where id = $1) as campaigns,
       (select count(*)::int from public.campaign_memberships where campaign_id = $1) as memberships,
       (select count(*)::int from public.characters where campaign_id = $1) as characters,
       (select count(*)::int from public.scenes where campaign_id = $1) as scenes,
       (select count(*)::int from public.tokens where campaign_id = $1) as tokens,
       (select count(*)::int from public.scene_events where campaign_id = $1) as events,
       (select count(*)::int from public.profiles where user_id in ($2, $3)) as profiles`,
    [seed.campaignId, seed.gm, seed.player],
  );
  assert.deepEqual(counts, [{ campaigns: 0, memberships: 0, characters: 0, scenes: 0, tokens: 0, events: 0, profiles: 0 }]);
  assert.equal(await db.rpc(outsider, "get_scene_snapshot", { p_scene_id: seed.sceneId }), null);
  await rejectsWithCode(
    db.rpc(outsider, "create_scene", { p_campaign_id: seed.campaignId, p_name: "Mine", p_width: 5, p_height: 5 }),
    "NOT_A_MEMBER",
  );
  await rejectsWithCode(
    db.rpc(outsider, "invite_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: outsider }),
    "NOT_A_MEMBER",
  );
});

test("clients cannot write tables directly, even with forged identities or revisions", async () => {
  const seed = await seedCampaign(db);
  for (const user of [seed.gm, seed.player]) {
    await rejectsWithPermissionError(
      db.as(user, "insert into public.campaign_memberships (campaign_id, user_id, role, status, joined_at) values ($1, $2, 'gm', 'active', now())", [seed.campaignId, user]),
    );
    await rejectsWithPermissionError(db.as(user, "update public.campaign_memberships set role = 'gm' where user_id = $1", [user]));
    await rejectsWithPermissionError(db.as(user, "update public.tokens set x = 9, revision = 99 where id = $1", [seed.tokenId]));
    await rejectsWithPermissionError(db.as(user, "update public.scenes set revision = 99 where id = $1", [seed.sceneId]));
    await rejectsWithPermissionError(db.as(user, "delete from public.scene_events where scene_id = $1", [seed.sceneId]));
    await rejectsWithPermissionError(
      db.as(user, "insert into public.campaigns (owner_user_id, name, default_ruleset_id) values ($1, 'Forged', 'dnd5e-2014')", [seed.gm]),
    );
    await rejectsWithPermissionError(db.as(user, "update public.characters set ruleset_id = 'dnd5e-2024' where id = $1", [seed.characterId]));
  }
  const [token] = await db.admin("select x, revision::int from public.tokens where id = $1", [seed.tokenId]);
  assert.deepEqual(token, { x: 1, revision: 0 });
});

test("the non-exposed helper schema is not callable by anonymous users", async () => {
  const seed = await seedCampaign(db);
  await rejectsWithPermissionError(db.as(null, "select app_private.is_active_member($1)", [seed.campaignId]));
  await rejectsWithPermissionError(db.as(seed.player, "select app_private.require_gm($1, $2)", [seed.campaignId, seed.player]));
});

test("a player cannot run GM commands", async () => {
  const seed = await seedCampaign(db);
  const friend = await db.createUser("Friend");
  await rejectsWithCode(db.rpc(seed.player, "invite_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: friend }), "FORBIDDEN");
  await rejectsWithCode(db.rpc(seed.player, "suspend_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: seed.gm }), "FORBIDDEN");
  await rejectsWithCode(
    db.rpc(seed.player, "create_scene", { p_campaign_id: seed.campaignId, p_name: "Mine", p_width: 5, p_height: 5 }),
    "FORBIDDEN",
  );
  await rejectsWithCode(
    db.rpc(seed.player, "place_token", { p_campaign_id: seed.campaignId, p_scene_id: seed.sceneId, p_name: "Extra", p_x: 0, p_y: 0 }),
    "FORBIDDEN",
  );
});

test("an invited user sees the campaign name and their invitation, but no play data, until accepting", async () => {
  const seed = await seedCampaign(db);
  const invitee = await db.createUser("Invitee");
  await db.rpc(seed.gm, "invite_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: invitee });

  const campaigns = await db.as(invitee, "select name from public.campaigns where id = $1", [seed.campaignId]);
  assert.deepEqual(campaigns, [{ name: "Lost Mine" }]);
  const memberships = await db.as(invitee, "select user_id, status from public.campaign_memberships where campaign_id = $1", [seed.campaignId]);
  assert.deepEqual(memberships, [{ user_id: invitee, status: "invited" }]);
  assert.equal((await db.as(invitee, "select * from public.scenes where campaign_id = $1", [seed.campaignId])).length, 0);
  await rejectsWithCode(
    db.rpc(invitee, "create_character", { p_campaign_id: seed.campaignId, p_name: "Early", p_ruleset_id: "dnd5e-2014" }),
    "NOT_A_MEMBER",
  );

  await db.rpc(invitee, "accept_campaign_invitation", { p_campaign_id: seed.campaignId });
  assert.equal((await db.as(invitee, "select * from public.scenes where campaign_id = $1", [seed.campaignId])).length, 1);
  await rejectsWithCode(db.rpc(invitee, "accept_campaign_invitation", { p_campaign_id: seed.campaignId }), "INVITATION_NOT_FOUND");
});

test("invitations reject duplicates, unknown users and self-acceptance without an invitation", async () => {
  const seed = await seedCampaign(db);
  const stranger = await db.createUser("Stranger");
  await rejectsWithCode(db.rpc(seed.gm, "invite_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: seed.player }), "ALREADY_A_MEMBER");
  await rejectsWithCode(
    db.rpc(seed.gm, "invite_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: crypto.randomUUID() }),
    "USER_NOT_FOUND",
  );
  await rejectsWithCode(db.rpc(stranger, "accept_campaign_invitation", { p_campaign_id: seed.campaignId }), "INVITATION_NOT_FOUND");
});

test("suspension removes a player's access immediately and the owner cannot be suspended", async () => {
  const seed = await seedCampaign(db);
  await db.rpc(seed.gm, "suspend_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: seed.player });

  for (const table of ["campaigns", "characters", "scenes", "tokens", "scene_events"]) {
    const column = table === "campaigns" ? "id" : "campaign_id";
    const rows = await db.as(seed.player, `select * from public.${table} where ${column} = $1`, [seed.campaignId]);
    assert.equal(rows.length, 0, `${table} still visible after suspension`);
  }
  assert.equal(await db.rpc(seed.player, "get_scene_snapshot", { p_scene_id: seed.sceneId }), null);
  await rejectsWithCode(db.rpc(seed.player, "accept_campaign_invitation", { p_campaign_id: seed.campaignId }), "INVITATION_NOT_FOUND");
  await rejectsWithCode(db.rpc(seed.gm, "suspend_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: seed.gm }), "FORBIDDEN");
  await rejectsWithCode(db.rpc(seed.gm, "suspend_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: seed.player }), "MEMBER_NOT_FOUND");
});

test("each character records its own ruleset, defaulting to the campaign's", async () => {
  const seed = await seedCampaign(db, { ruleset: "dnd5e-2014" });
  const modern = await db.rpc(seed.player, "create_character", {
    p_campaign_id: seed.campaignId, p_name: "Nova", p_ruleset_id: "dnd5e-2024",
  });
  const defaulted = await db.rpc(seed.player, "create_character", { p_campaign_id: seed.campaignId, p_name: "Classic" });
  const rows = await db.admin("select id, ruleset_id from public.characters where id = any($1) order by name", [[modern, defaulted]]);
  assert.deepEqual(rows, [
    { id: defaulted, ruleset_id: "dnd5e-2014" },
    { id: modern, ruleset_id: "dnd5e-2024" },
  ]);
  await rejectsWithCode(
    db.rpc(seed.player, "create_character", { p_campaign_id: seed.campaignId, p_name: "Typo", p_ruleset_id: "D&D 5e" }),
    "INVALID_CHARACTER",
  );
});

test("a player controls only their own characters; a GM assigns active players or keeps control", async () => {
  const seed = await seedCampaign(db);
  const invitee = await db.createUser("Not yet joined");
  await db.rpc(seed.gm, "invite_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: invitee });

  await rejectsWithCode(
    db.rpc(seed.player, "create_character", {
      p_campaign_id: seed.campaignId, p_name: "Puppet", p_ruleset_id: "dnd5e-2014", p_controller_user_id: seed.gm,
    }),
    "FORBIDDEN",
  );
  await rejectsWithCode(
    db.rpc(seed.gm, "create_character", {
      p_campaign_id: seed.campaignId, p_name: "Early", p_ruleset_id: "dnd5e-2014", p_controller_user_id: invitee,
    }),
    "INVALID_CONTROLLER",
  );
  const npc = await db.rpc(seed.gm, "create_character", { p_campaign_id: seed.campaignId, p_name: "Goblin", p_ruleset_id: "dnd5e-2014" });
  const assigned = await db.rpc(seed.gm, "create_character", {
    p_campaign_id: seed.campaignId, p_name: "Pregen", p_ruleset_id: "dnd5e-2014", p_controller_user_id: seed.player,
  });
  const rows = await db.admin("select id, controller_user_id from public.characters where id = any($1) order by name", [[npc, assigned]]);
  assert.deepEqual(rows, [
    { id: npc, controller_user_id: null },
    { id: assigned, controller_user_id: seed.player },
  ]);
});

test("character rules data must be a bounded JSON object", async () => {
  const seed = await seedCampaign(db);
  const base = { p_campaign_id: seed.campaignId, p_name: "Data", p_ruleset_id: "dnd5e-2014" };
  await rejectsWithCode(db.rpc(seed.player, "create_character", { ...base, p_rules_data: JSON.stringify([1, 2]) }), "INVALID_CHARACTER");
  await rejectsWithCode(
    db.rpc(seed.player, "create_character", { ...base, p_rules_data: { notes: "x".repeat(70_000) } }),
    "INVALID_CHARACTER",
  );
});

test("tokens cannot link characters from another campaign", async () => {
  const first = await seedCampaign(db);
  const second = await seedCampaign(db);
  await rejectsWithCode(
    db.rpc(first.gm, "place_token", {
      p_campaign_id: first.campaignId, p_scene_id: first.sceneId, p_name: "Intruder", p_x: 0, p_y: 0,
      p_character_id: second.characterId,
    }),
    "CHARACTER_NOT_FOUND",
  );
  await rejectsWithCode(
    db.rpc(first.gm, "place_token", { p_campaign_id: first.campaignId, p_scene_id: second.sceneId, p_name: "Elsewhere", p_x: 0, p_y: 0 }),
    "SCENE_NOT_FOUND",
  );
});

test("profiles are visible to co-members only and a user can rename only themselves", async () => {
  const seed = await seedCampaign(db);
  const outsider = await db.createUser("Outsider");
  const visible = await db.as(seed.player, "select display_name from public.profiles where user_id in ($1, $2, $3) order by display_name", [seed.gm, seed.player, outsider]);
  assert.deepEqual(visible, [{ display_name: "Game Master" }, { display_name: "Player One" }]);

  await db.as(seed.player, "update public.profiles set display_name = 'Renamed' where user_id = $1", [seed.player]);
  const changed = await db.as(seed.player, "update public.profiles set display_name = 'Hijacked' where user_id = $1 returning user_id", [seed.gm]);
  assert.equal(changed.length, 0);
  await rejectsWithPermissionError(db.as(seed.player, "update public.profiles set user_id = $1 where user_id = $2", [outsider, seed.player]));
  const names = await db.admin("select display_name from public.profiles where user_id in ($1, $2) order by display_name", [seed.gm, seed.player]);
  assert.deepEqual(names, [{ display_name: "Game Master" }, { display_name: "Renamed" }]);
});
