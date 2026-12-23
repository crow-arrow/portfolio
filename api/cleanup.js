import { neon } from "@neondatabase/serverless";

// The privacy policy promises that statistics are deleted after 12 months.
// Vercel calls this once a week (see vercel.json). It only removes old rows,
// so an extra call does no harm.
export const OLD_CLICKS = `
  DELETE FROM clicks
  WHERE "timestamp"::timestamptz < now() - interval '12 months'
     OR visitor_id IN (
       SELECT id FROM visitors WHERE visit_start::timestamptz < now() - interval '12 months'
     )`;
export const OLD_VISITS = `
  DELETE FROM visitors
  WHERE visit_start::timestamptz < now() - interval '12 months'`;

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const sql = neon(process.env.DATABASE_URL, { fullResults: true });
    const [clicks, visits] = await sql.transaction([sql(OLD_CLICKS), sql(OLD_VISITS)]);
    console.log(`Statistics cleanup: ${visits.rowCount} visits and ${clicks.rowCount} clicks deleted`);
    return res.status(200).json({ message: "Old statistics deleted" });
  } catch (error) {
    console.error("Error deleting old statistics:", error);
    return res.status(500).json({ message: "Error deleting old statistics" });
  }
}
