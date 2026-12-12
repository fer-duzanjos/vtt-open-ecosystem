import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createTestDatabase, seedCampaign } from "./support/database.mjs";

let db;
before(async () => {
  db = await createTestDatabase();
});
after(async () => {
  await db?.close();
});

function move(seed, overrides = {}) {
  return {
    p_command_id: randomUUID(),
    p_campaign_id: seed.campaignId,
    p_scene_id: seed.sceneId,
    p_token_id: seed.tokenId,
    p_expected_token_revision: 0,
    p_x: 5,
    p_y: 6,
    ...overrides,
  };
}

async function tokenState(tokenId) {
  const [row] = await db.admin(
    `select t.x, t.y, t.revision::int as token_revision, s.revision::int as scene_revision,
            (select count(*)::int from public.scene_events e where e.scene_id = t.scene_id) as events
     from public.tokens t join public.scenes s on s.id = t.scene_id where t.id = $1`,
    [tokenId],
  );
  return row;
}

test("a player moves their own token and the move is recorded exactly once", async () => {
  const seed = await seedCampaign(db);
  const before = await tokenState(seed.tokenId);
  const result = await db.rpc(seed.player, "move_token", move(seed));
  assert.equal(result.status, "accepted");
  assert.equal(result.replayed, false);
  assert.equal(result.tokenRevision, 1);
  assert.equal(result.sceneRevision, before.scene_revision + 1);

  assert.deepEqual(await tokenState(seed.tokenId), {
    x: 5, y: 6, token_revision: 1, scene_revision: before.scene_revision + 1, events: before.events + 1,
  });
  const [event] = await db.as(seed.player, "select event_type, actor_user_id, revision, payload from public.scene_events where id = $1", [result.eventId]);
  assert.deepEqual(event, {
    event_type: "token.moved",
    actor_user_id: seed.player,
    revision: String(result.sceneRevision),
    payload: { tokenId: seed.tokenId, x: 5, y: 6, tokenRevision: 1, sceneRevision: result.sceneRevision },
  });
});

test("the GM can move any token, including GM-run characters and independent tokens", async () => {
  const seed = await seedCampaign(db);
  const independent = await db.rpc(seed.gm, "place_token", {
    p_campaign_id: seed.campaignId, p_scene_id: seed.sceneId, p_name: "Boulder", p_x: 10, p_y: 2, p_width: 2, p_height: 2,
  });
  assert.equal((await db.rpc(seed.gm, "move_token", move(seed))).status, "accepted");
  const result = await db.rpc(seed.gm, "move_token", move(seed, { p_token_id: independent.tokenId, p_x: 18, p_y: 8 }));
  assert.equal(result.status, "accepted");
});

test("a player cannot move tokens they do not control", async () => {
  const seed = await seedCampaign(db);
  const other = await db.createUser("Player Two");
  await db.rpc(seed.gm, "invite_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: other });
  await db.rpc(other, "accept_campaign_invitation", { p_campaign_id: seed.campaignId });
  const independent = await db.rpc(seed.gm, "place_token", {
    p_campaign_id: seed.campaignId, p_scene_id: seed.sceneId, p_name: "Goblin", p_x: 10, p_y: 2,
  });

  const before = await tokenState(seed.tokenId);
  assert.deepEqual(await db.rpc(other, "move_token", move(seed)), { status: "rejected", code: "FORBIDDEN" });
  assert.deepEqual(
    await db.rpc(seed.player, "move_token", move(seed, { p_token_id: independent.tokenId })),
    { status: "rejected", code: "FORBIDDEN" },
  );
  assert.deepEqual(await tokenState(seed.tokenId), before);
});

test("non-members, suspended members and anonymous callers cannot move tokens", async () => {
  const seed = await seedCampaign(db);
  const outsider = await db.createUser("Outsider");
  assert.deepEqual(await db.rpc(outsider, "move_token", move(seed)), { status: "rejected", code: "NOT_A_MEMBER" });

  await db.rpc(seed.gm, "suspend_campaign_member", { p_campaign_id: seed.campaignId, p_user_id: seed.player });
  assert.deepEqual(await db.rpc(seed.player, "move_token", move(seed)), { status: "rejected", code: "NOT_A_MEMBER" });

  await assert.rejects(db.rpc(null, "move_token", move(seed)), { code: "42501" });
  assert.equal((await tokenState(seed.tokenId)).token_revision, 0);
});

test("ids from another campaign are reported as not found", async () => {
  const first = await seedCampaign(db);
  const second = await seedCampaign(db);
  assert.deepEqual(
    await db.rpc(first.gm, "move_token", move(first, { p_token_id: second.tokenId })),
    { status: "rejected", code: "TOKEN_NOT_FOUND" },
  );
  assert.deepEqual(
    await db.rpc(first.gm, "move_token", move(first, { p_scene_id: second.sceneId, p_token_id: second.tokenId })),
    { status: "rejected", code: "SCENE_NOT_FOUND" },
  );
  assert.equal((await tokenState(second.tokenId)).token_revision, 0);
});

test("a stale token revision conflicts, reports current revisions and writes nothing", async () => {
  const seed = await seedCampaign(db);
  const first = await db.rpc(seed.player, "move_token", move(seed));
  const before = await tokenState(seed.tokenId);
  const stale = await db.rpc(seed.player, "move_token", move(seed, { p_x: 7 }));
  assert.deepEqual(stale, {
    status: "rejected", code: "REVISION_CONFLICT", tokenRevision: 1, sceneRevision: first.sceneRevision,
  });
  assert.deepEqual(await tokenState(seed.tokenId), before);
});

test("an expected scene revision, when given, rejects moves after any other scene change", async () => {
  const seed = await seedCampaign(db);
  const [{ revision }] = await db.admin("select revision::int from public.scenes where id = $1", [seed.sceneId]);
  await db.rpc(seed.gm, "place_token", { p_campaign_id: seed.campaignId, p_scene_id: seed.sceneId, p_name: "Torch", p_x: 0, p_y: 0 });

  const strict = await db.rpc(seed.player, "move_token", move(seed, { p_expected_scene_revision: revision }));
  assert.equal(strict.code, "REVISION_CONFLICT");
  const relaxed = await db.rpc(seed.player, "move_token", move(seed));
  assert.equal(relaxed.status, "accepted");
});

test("retrying a command id returns the original result without moving twice", async () => {
  const seed = await seedCampaign(db);
  const command = move(seed);
  const first = await db.rpc(seed.player, "move_token", command);
  const afterFirst = await tokenState(seed.tokenId);

  const retry = await db.rpc(seed.player, "move_token", { ...command, p_x: 12 });
  assert.deepEqual(retry, { ...first, replayed: true });
  assert.deepEqual(await tokenState(seed.tokenId), afterFirst);

  const reusedForAnotherToken = await db.rpc(seed.gm, "place_token", {
    p_campaign_id: seed.campaignId, p_scene_id: seed.sceneId, p_name: "Lamp", p_x: 0, p_y: 0,
  });
  const misuse = await db.rpc(seed.player, "move_token", { ...command, p_token_id: reusedForAnotherToken.tokenId });
  assert.deepEqual(misuse, { status: "rejected", code: "INVALID_COMMAND" });
});

test("destinations must keep the whole token footprint inside the scene", async () => {
  const seed = await seedCampaign(db);
  const before = await tokenState(seed.tokenId);
  for (const [x, y] of [[-1, 0], [0, -0.5], [19.5, 0], [0, 9.01], [20, 10], ["NaN", 1], ["Infinity", 1], [1, "-Infinity"], [null, 1]]) {
    const result = await db.rpc(seed.player, "move_token", move(seed, { p_x: x, p_y: y }));
    assert.deepEqual(result, { status: "rejected", code: "INVALID_DESTINATION" }, `${x},${y}`);
  }
  assert.deepEqual(await tokenState(seed.tokenId), before);
  assert.equal((await db.rpc(seed.player, "move_token", move(seed, { p_x: 19, p_y: 9 }))).status, "accepted");
});

test("commands without an id or expected token revision are rejected", async () => {
  const seed = await seedCampaign(db);
  assert.equal((await db.rpc(seed.player, "move_token", move(seed, { p_command_id: null }))).code, "INVALID_COMMAND");
  assert.equal((await db.rpc(seed.player, "move_token", move(seed, { p_expected_token_revision: null }))).code, "INVALID_COMMAND");
});

test("two concurrent moves from the same revision cannot both commit", async () => {
  const seed = await seedCampaign(db);
  const before = await tokenState(seed.tokenId);
  const first = await db.session(seed.player);
  const second = await db.session(seed.gm);
  try {
    const accepted = await first.rpc("move_token", move(seed, { p_x: 3 }));
    assert.equal(accepted.status, "accepted");

    // The second move blocks on the scene lock held by the first transaction.
    let settled = false;
    const pending = second.rpc("move_token", move(seed, { p_x: 4 })).finally(() => {
      settled = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(settled, false, "second move should wait for the first transaction");

    await first.commit();
    const rejected = await pending;
    await second.commit();
    assert.equal(rejected.code, "REVISION_CONFLICT");
    assert.equal(rejected.tokenRevision, 1);
  } catch (error) {
    await first.rollback().catch(() => {});
    await second.rollback().catch(() => {});
    throw error;
  }
  assert.deepEqual(await tokenState(seed.tokenId), {
    x: 3, y: 6, token_revision: 1, scene_revision: before.scene_revision + 1, events: before.events + 1,
  });
});

test("a move rolled back with its transaction leaves no token change or event", async () => {
  const seed = await seedCampaign(db);
  const before = await tokenState(seed.tokenId);
  const session = await db.session(seed.player);
  assert.equal((await session.rpc("move_token", move(seed))).status, "accepted");
  await session.rollback();
  assert.deepEqual(await tokenState(seed.tokenId), before);
});

test("hidden tokens and their events stay invisible to players", async () => {
  const seed = await seedCampaign(db);
  const hidden = await db.rpc(seed.gm, "place_token", {
    p_campaign_id: seed.campaignId, p_scene_id: seed.sceneId, p_name: "Ambusher", p_x: 15, p_y: 5,
    p_visible_to_players: false,
  });
  const gmMove = await db.rpc(seed.gm, "move_token", move(seed, { p_token_id: hidden.tokenId, p_x: 14 }));
  assert.equal(gmMove.status, "accepted");

  const playerSnapshot = await db.rpc(seed.player, "get_scene_snapshot", { p_scene_id: seed.sceneId });
  assert.deepEqual(playerSnapshot.tokens.map((token) => token.name), ["Aria"]);
  assert.equal(playerSnapshot.scene.revision, gmMove.sceneRevision);
  const gmSnapshot = await db.rpc(seed.gm, "get_scene_snapshot", { p_scene_id: seed.sceneId });
  assert.deepEqual(gmSnapshot.tokens.map((token) => token.name).sort(), ["Ambusher", "Aria"]);

  const playerEvents = await db.as(seed.player, "select payload from public.scene_events where scene_id = $1", [seed.sceneId]);
  assert.ok(playerEvents.every((event) => event.payload.tokenId !== hidden.tokenId), "hidden token leaked through events");
  assert.equal((await db.as(seed.player, "select * from public.tokens where id = $1", [hidden.tokenId])).length, 0);

  assert.deepEqual(
    await db.rpc(seed.player, "move_token", move(seed, { p_token_id: hidden.tokenId, p_expected_token_revision: 1 })),
    { status: "rejected", code: "TOKEN_NOT_FOUND" },
  );
});

test("a snapshot gives the canonical revision a reconnecting client resumes from", async () => {
  const seed = await seedCampaign(db);
  const first = await db.rpc(seed.player, "move_token", move(seed));
  const second = await db.rpc(seed.player, "move_token", move(seed, { p_expected_token_revision: 1, p_x: 8 }));

  const snapshot = await db.rpc(seed.player, "get_scene_snapshot", { p_scene_id: seed.sceneId });
  assert.equal(snapshot.scene.revision, second.sceneRevision);
  assert.deepEqual(
    snapshot.tokens.map(({ id, x, y, revision }) => ({ id, x, y, revision })),
    [{ id: seed.tokenId, x: 8, y: 6, revision: 2 }],
  );

  const missed = await db.as(
    seed.player,
    "select revision::int, payload from public.scene_events where scene_id = $1 and revision > $2 order by revision",
    [seed.sceneId, first.sceneRevision - 1],
  );
  assert.deepEqual(missed.map((event) => event.revision), [first.sceneRevision, second.sceneRevision]);
});
