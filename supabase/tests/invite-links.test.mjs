import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createTestDatabase, rejectsWithCode, rejectsWithPermissionError, seedCampaign } from "./support/database.mjs";

let db;
before(async () => {
  db = await createTestDatabase();
});
after(async () => {
  await db?.close();
});

async function createLink(seed, hours) {
  const args = { p_campaign_id: seed.campaignId };
  if (hours !== undefined) args.p_valid_hours = hours;
  return db.rpc(seed.gm, "create_campaign_invite_link", args);
}

test("a GM creates a link and a new user joins the campaign as an active player", async () => {
  const seed = await seedCampaign(db);
  const link = await createLink(seed);
  assert.match(link.token, /^[0-9a-f]{64}$/);

  const newcomer = await db.createUser("Newcomer");
  assert.deepEqual(await db.rpc(newcomer, "get_invite_preview", { p_token: link.token }), {
    campaignId: seed.campaignId, campaignName: "Lost Mine", membershipStatus: null,
  });
  assert.equal(await db.rpc(newcomer, "join_campaign_with_invite", { p_token: link.token }), seed.campaignId);

  const [membership] = await db.as(newcomer, "select role, status, invited_by from public.campaign_memberships where campaign_id = $1 and user_id = $2", [seed.campaignId, newcomer]);
  assert.deepEqual(membership, { role: "player", status: "active", invited_by: seed.gm });
  assert.equal((await db.as(newcomer, "select * from public.scenes where campaign_id = $1", [seed.campaignId])).length, 1);
});

test("only a hash of the token is stored and players cannot list links", async () => {
  const seed = await seedCampaign(db);
  const link = await createLink(seed);
  const [stored] = await db.admin("select encode(token_hash, 'hex') as hash from public.campaign_invite_links where id = $1", [link.linkId]);
  assert.notEqual(stored.hash, link.token);
  assert.equal(stored.hash.length, 64);

  await rejectsWithPermissionError(db.as(seed.gm, "select token_hash from public.campaign_invite_links"));
  const gmView = await db.as(seed.gm, "select id, use_count from public.campaign_invite_links where campaign_id = $1", [seed.campaignId]);
  assert.deepEqual(gmView, [{ id: link.linkId, use_count: 0 }]);
  const playerView = await db.as(seed.player, "select id from public.campaign_invite_links where campaign_id = $1", [seed.campaignId]);
  assert.deepEqual(playerView, []);
  await rejectsWithPermissionError(db.as(null, "select id from public.campaign_invite_links"));
});

test("players cannot create or revoke links", async () => {
  const seed = await seedCampaign(db);
  await rejectsWithCode(db.rpc(seed.player, "create_campaign_invite_link", { p_campaign_id: seed.campaignId }), "FORBIDDEN");
  const link = await createLink(seed);
  await rejectsWithCode(db.rpc(seed.player, "revoke_campaign_invite_link", { p_link_id: link.linkId }), "INVITE_NOT_FOUND");
});

test("revoked, expired and unknown tokens all look the same", async () => {
  const seed = await seedCampaign(db);
  const user = await db.createUser("Late");
  const revoked = await createLink(seed);
  await db.rpc(seed.gm, "revoke_campaign_invite_link", { p_link_id: revoked.linkId });
  const expired = await createLink(seed, 1);
  await db.admin("update public.campaign_invite_links set expires_at = now() - interval '1 minute' where id = $1", [expired.linkId]);

  for (const token of [revoked.token, expired.token, "0".repeat(64), ""]) {
    await rejectsWithCode(db.rpc(user, "get_invite_preview", { p_token: token }), "INVITE_NOT_FOUND");
    await rejectsWithCode(db.rpc(user, "join_campaign_with_invite", { p_token: token }), "INVITE_NOT_FOUND");
  }
  await rejectsWithCode(createLink(seed, 0), "INVALID_INVITE");
  await rejectsWithCode(createLink(seed, 721), "INVALID_INVITE");
});

test("joining twice is harmless, a pending invitation is accepted and suspended members stay out", async () => {
  const seed = await seedCampaign(db);
  const link = await createLink(seed);

  assert.equal(await db.rpc(seed.player, "join_campaign_with_invite", { p_token: link.token }), seed.campaignId);
  const [{ count }] = await db.admin("select count(*)::int from public.campaign_memberships where campaign_id = $1 and user_id = $2", [seed.campaignId, seed.player]);
  assert.equal(count, 1);

  const invited = await db.createUser("Invited");
  await db.rpc(seed.gm, "invite_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: invited });
  await db.rpc(invited, "join_campaign_with_invite", { p_token: link.token });
  const [joined] = await db.admin("select status from public.campaign_memberships where campaign_id = $1 and user_id = $2", [seed.campaignId, invited]);
  assert.equal(joined.status, "active");

  await db.rpc(seed.gm, "suspend_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: seed.player });
  await rejectsWithCode(db.rpc(seed.player, "join_campaign_with_invite", { p_token: link.token }), "FORBIDDEN");
  const [after] = await db.admin("select use_count from public.campaign_invite_links where id = $1", [link.linkId]);
  assert.equal(after.use_count, 1);
});

test("anonymous users cannot preview or use links", async () => {
  const seed = await seedCampaign(db);
  const link = await createLink(seed);
  await rejectsWithPermissionError(db.rpc(null, "get_invite_preview", { p_token: link.token }));
  await rejectsWithPermissionError(db.rpc(null, "join_campaign_with_invite", { p_token: link.token }));
});

test("profiles take the Discord name and avatar when no display name is given", async () => {
  const [{ id }] = await db.admin(
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    ["discord@example.test", { full_name: "aria_dev", custom_claims: { global_name: "Aria" }, avatar_url: "https://cdn.discordapp.com/avatars/1/a.png" }],
  );
  const [{ id: bare }] = await db.admin("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id", ["bare@example.test", { avatar_url: "javascript:alert(1)" }]);
  const rows = await db.admin("select user_id, display_name, avatar_url from public.profiles where user_id in ($1, $2) order by display_name", [id, bare]);
  assert.deepEqual(rows, [
    { user_id: id, display_name: "Aria", avatar_url: "https://cdn.discordapp.com/avatars/1/a.png" },
    { user_id: bare, display_name: "Aventureiro", avatar_url: null },
  ]);
});
