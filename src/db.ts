import { Pool, types, QueryResult, QueryResultRow } from "pg";
import { env } from "./env.js";

types.setTypeParser(1700, (val) => val);
types.setTypeParser(1082, (val) => val);

export const pool = new Pool({ connectionString: env.DATABASE_URL });

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: any[]
): Promise<QueryResult<T>> {
  const start = Date.now();
  const result = await pool.query<T>(text, params);
  const ms = Date.now() - start;
  console.log("sql", { text, ms, rows: result.rowCount });
  return result;
}
