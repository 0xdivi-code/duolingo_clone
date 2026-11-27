// Applies scripts/seed.sql to the new Supabase project via the Supabase REST API.
// Requires SUPABASE_PAT in the environment (never commit it).
//
//   SUPABASE_PAT=sbp_... node scripts/apply-seed.mjs
//
// The project ref is not secret; the query is sent as a JSON body by
// node:https directly, so PostgreSQL receives the exact bytes with no
// intermediate shell quoting.
import { readFileSync } from "node:fs";
import { request } from "node:https";

const PROJECT_REF = process.env.SUPABASE_PROJECT_REF ?? "lyawtqcgaphygcapkjgi";
const PAT = process.env.SUPABASE_PAT;
if (!PAT) {
  console.error("SUPABASE_PAT is required");
  process.exit(1);
}

const sql = readFileSync(new URL("./seed.sql", import.meta.url), "utf8");
console.log(`applying ${sql.length} chars of SQL to ${PROJECT_REF}`);

const body = JSON.stringify({ query: sql });
const req = request(
  {
    hostname: "api.supabase.com",
    path: `/v1/projects/${PROJECT_REF}/database/query`,
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAT}`,
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(body),
    },
  },
  (res) => {
    let data = "";
    res.on("data", (c) => (data += c));
    res.on("end", () => {
      console.log(`HTTP ${res.statusCode}`);
      console.log(data.slice(0, 2000));
      process.exit(res.statusCode >= 200 && res.statusCode < 300 ? 0 : 1);
    });
  },
);
req.on("error", (e) => {
  console.error("request failed:", e.message);
  process.exit(1);
});
req.write(body);
req.end();
