// Connections and tables. Nobody else opens connections.
import postgres from "postgres";
import { createClient } from "redis";

export async function connect({ DATABASE_URL, REDIS_URL }) {
  const sql = postgres(DATABASE_URL, { max: 10, connect_timeout: 5, onnotice: () => {} });
  const redis = createClient({ url: REDIS_URL, socket: { connectTimeout: 3000 } });
  redis.on("error", () => {}); // node-redis reconnects by itself, but it wants a listener

  try {
    await sql`SELECT 1`;
  } catch {
    throw new Error("PostgreSQL does not answer");
  }
  // connect() tries again for ever, so we set a limit for the start (lesson 17).
  const tooSlow = new Promise((_, reject) => { setTimeout(() => reject(new Error("Redis does not answer")), 3000).unref(); });
  await Promise.race([redis.connect(), tooSlow]);

  return {
    sql,
    redis,
    close: async () => { await redis.close(); await sql.end(); },
  };
}

// "IF NOT EXISTS" lets this run at every start. But two servers that start in the same
// moment can both see "not there" and both try to create it, and one crashes. So the first
// one takes a lock inside PostgreSQL, and the others wait until its transaction is over.
export async function migrate(sql) {
  await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(41)`; // any number, as long as all servers use the same
    await createTables(tx);
  });
}

async function createTables(sql) {
  await sql`CREATE SCHEMA IF NOT EXISTS capstone`;
  await sql`
    CREATE TABLE IF NOT EXISTS capstone.users (
      id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name          text NOT NULL UNIQUE,
      password_hash text NOT NULL,
      created_at    timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS capstone.tasks (
      id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      title      text NOT NULL,
      status     text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'doing', 'done')),
      owner_id   integer NOT NULL REFERENCES capstone.users(id) ON DELETE CASCADE,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS tasks_owner ON capstone.tasks (owner_id)`;
}
