import { createInterface } from "node:readline/promises";
import { hash } from "argon2";
import { pool } from "../db/pool.js";

// Script-level guard only: it stops an accidental weak password from being
// stored. The API never enforces a length policy on login.
const MIN_PASSWORD_LENGTH = 8;

async function resolveValue(question: string, fromEnv: string | undefined): Promise<string> {
  const envValue = fromEnv?.trim();
  if (envValue) {
    return envValue;
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

async function seedAdmin(): Promise<void> {
  const email = (
    await resolveValue("Admin e-mail: ", process.env.ADMIN_EMAIL)
  ).toLowerCase();
  const password = await resolveValue(
    "Admin password (min 8 characters): ",
    process.env.ADMIN_PASSWORD,
  );

  if (!email.includes("@")) {
    throw new Error("A valid e-mail is required.");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  const passwordHash = await hash(password);
  // Upsert: running the script again rotates the password for that e-mail.
  const result = await pool.query<{ id: string; email: string }>(
    `INSERT INTO admins (email, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
     RETURNING id, email`,
    [email, passwordHash],
  );

  const admin = result.rows[0];
  console.log(`admin ready: ${admin?.email} (${admin?.id})`);
}

seedAdmin()
  .then(async () => {
    await pool.end();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await pool.end();
    process.exit(1);
  });
