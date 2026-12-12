// Test harness: creates a throwaway database, applies the Supabase shim and every migration,
// and runs queries as a specific authenticated user (or as anon) the way PostgREST does.
import { readdir, readFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(here, "../../migrations");
const shimFile = path.resolve(here, "supabase-shim.sql");

const adminUrl = process.env.DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5432/postgres";

function withDatabase(url, database) {
  const parsed = new URL(url);
  parsed.pathname = "/" + database;
  return parsed.toString();
}

export async function createTestDatabase() {
  const name = "vtt_test_" + randomBytes(6).toString("hex");
  const admin = new pg.Client({ connectionString: adminUrl });
  await admin.connect();
  await admin.query(`create database ${name}`);
  await admin.end();

  const pool = new pg.Pool({ connectionString: withDatabase(adminUrl, name), max: 8 });
  await pool.query(await readFile(shimFile, "utf8"));
  const files = (await readdir(migrationsDir)).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    try {
      await pool.query(await readFile(path.join(migrationsDir, file), "utf8"));
    } catch (error) {
      error.message = `${file}: ${error.message}`;
      throw error;
    }
  }

  return new TestDatabase(name, pool);
}

class TestDatabase {
  constructor(name, pool) {
    this.name = name;
    this.pool = pool;
  }

  async close() {
    await this.pool.end();
    const admin = new pg.Client({ connectionString: adminUrl });
    await admin.connect();
    await admin.query(`drop database if exists ${this.name} with (force)`);
    await admin.end();
  }

  /** Creates an auth user (and, through the trigger, its profile). Returns the user id. */
  async createUser(displayName) {
    const result = await this.pool.query(
      "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
      [`${randomUUID()}@example.test`, { display_name: displayName }],
    );
    return result.rows[0].id;
  }

  /** Runs SQL as the database owner, bypassing RLS. Only for test setup and inspection. */
  async admin(sql, params = []) {
    return (await this.pool.query(sql, params)).rows;
  }

  /** Opens a dedicated connection in a transaction acting as the user (null means anon). */
  async session(userId) {
    const client = await this.pool.connect();
    await client.query("begin");
    await impersonate(client, userId);
    return new Session(client);
  }

  /** Runs one query as the user in its own transaction. */
  async as(userId, sql, params = []) {
    const session = await this.session(userId);
    try {
      const rows = await session.query(sql, params);
      await session.commit();
      return rows;
    } catch (error) {
      await session.rollback();
      throw error;
    }
  }

  /** Calls public.<name>(...) as the user with named arguments, returning the scalar result. */
  async rpc(userId, name, args = {}) {
    const session = await this.session(userId);
    try {
      const value = await session.rpc(name, args);
      await session.commit();
      return value;
    } catch (error) {
      await session.rollback();
      throw error;
    }
  }
}

async function impersonate(client, userId) {
  if (userId === null) {
    await client.query("set local role anon");
    await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: "anon" })]);
  } else {
    await client.query("set local role authenticated");
    await client.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify({ sub: userId, role: "authenticated" }),
    ]);
  }
}

class Session {
  constructor(client) {
    this.client = client;
  }

  async query(sql, params = []) {
    return (await this.client.query(sql, params)).rows;
  }

  async rpc(name, args = {}) {
    const keys = Object.keys(args);
    const list = keys.map((key, index) => `${key} => $${index + 1}`).join(", ");
    const rows = await this.query(
      `select public.${name}(${list}) as value`,
      keys.map((key) => args[key]),
    );
    return rows[0].value;
  }

  async commit() {
    try {
      await this.client.query("commit");
    } finally {
      this.client.release();
    }
  }

  async rollback() {
    try {
      await this.client.query("rollback");
    } finally {
      this.client.release();
    }
  }
}

/** Builds a GM, a player with a character, a token for that character and a scene. */
export async function seedCampaign(db, { ruleset = "dnd5e-2014" } = {}) {
  const gm = await db.createUser("Game Master");
  const player = await db.createUser("Player One");
  const campaignId = await db.rpc(gm, "create_campaign", { p_name: "Lost Mine", p_ruleset_id: ruleset });
  await db.rpc(gm, "invite_campaign_member", { p_campaign_id: campaignId, p_user_id: player });
  await db.rpc(player, "accept_campaign_invitation", { p_campaign_id: campaignId });
  const characterId = await db.rpc(player, "create_character", {
    p_campaign_id: campaignId,
    p_name: "Aria",
    p_ruleset_id: ruleset,
    p_rules_data: { level: 1 },
  });
  const sceneId = await db.rpc(gm, "create_scene", {
    p_campaign_id: campaignId,
    p_name: "Cave entrance",
    p_width: 20,
    p_height: 10,
  });
  const placed = await db.rpc(gm, "place_token", {
    p_campaign_id: campaignId,
    p_scene_id: sceneId,
    p_name: "Aria",
    p_x: 1,
    p_y: 1,
    p_character_id: characterId,
  });
  return { gm, player, campaignId, characterId, sceneId, tokenId: placed.tokenId };
}

/** Asserts that a promise rejects with a database error whose message is the stable code. */
export async function rejectsWithCode(promise, code) {
  try {
    await promise;
  } catch (error) {
    if (error.message === code) return;
    throw new Error(`Expected ${code}, received: ${error.message}`);
  }
  throw new Error(`Expected ${code}, but the call succeeded.`);
}

export const PERMISSION_DENIED = "42501";

/** Asserts that a promise rejects with a PostgreSQL permission or RLS error. */
export async function rejectsWithPermissionError(promise) {
  try {
    await promise;
  } catch (error) {
    if (error.code === PERMISSION_DENIED) return;
    throw new Error(`Expected permission denied, received ${error.code}: ${error.message}`);
  }
  throw new Error("Expected permission denied, but the call succeeded.");
}
