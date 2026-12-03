// VULNERABLE DEMO VERSION: open to SQL injection on purpose, for class only.
// Run locally against test data. Swap the safe file back in afterwards.
import mysql from "mysql2/promise";
import type { RowDataPacket } from "mysql2";

// One pool for the server process. Each query borrows a connection for its duration.
export const pool = mysql.createPool({
  host: process.env.DB_HOST ?? "127.0.0.1",
  port: Number(process.env.DB_PORT ?? 3306),
  database: process.env.DB_NAME ?? "PalCompanion",
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectionLimit: 5,
});

interface FilterOption extends RowDataPacket {
  id: number;
  name: string;
}

export async function getFilters() {
  const [types] = await pool.query<FilterOption[]>(
    "SELECT TypeID AS id, TypeName AS name FROM Types ORDER BY TypeName",
  );
  const [suitabilities] = await pool.query<FilterOption[]>(
    "SELECT SuitabilityID AS id, SuitabilityName AS name FROM WorkSuitabilities ORDER BY SuitabilityName",
  );
  return { types, suitabilities };
}

interface SearchFilters {
  name: string;
  paldeckNumber: string;
  typeId?: number;
  suitabilityId?: number;
}

interface PalRow extends RowDataPacket {
  id: number;
  paldeckNumber: string;
  name: string;
  typeName: string | null;
  workName: string | null;
  workLevel: number | null;
}

interface Pal {
  id: number;
  paldeckNumber: string;
  name: string;
  types: string[];
  work: { name: string; level: number }[];
}

export async function searchPals({ name, paldeckNumber, typeId, suitabilityId }: SearchFilters) {
  const conditions: string[] = [];

  if (name) {
    // VULNERABLE: input is pasted inside the quotes, so a ' in it ends the string.
    conditions.push(`p.Name LIKE '%${name}%'`);
  }
  if (paldeckNumber) {
    // VULNERABLE: same problem.
    conditions.push(`p.PaldeckNumber = '${paldeckNumber}'`);
  }
  if (typeId !== undefined) {
    // A dual-type Pal can match either element. The card still shows both.
    conditions.push(`EXISTS (
      SELECT 1 FROM PalTypes AS selectedType
       WHERE selectedType.PalID = p.PalID AND selectedType.TypeID = ${typeId}
    )`);
  }
  if (suitabilityId !== undefined) {
    conditions.push(`pw.SuitabilityID = ${suitabilityId}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const order = suitabilityId === undefined ? "p.Name" : "pw.Level DESC, p.Name";

  const sql = `
    SELECT p.PalID AS id, p.PaldeckNumber AS paldeckNumber, p.Name AS name,
           t.TypeName AS typeName, w.SuitabilityName AS workName, pw.Level AS workLevel
      FROM Pals AS p
      LEFT JOIN PalTypes AS pt ON pt.PalID = p.PalID
      LEFT JOIN Types AS t ON t.TypeID = pt.TypeID
      LEFT JOIN PalWorkSuitability AS pw ON pw.PalID = p.PalID
      LEFT JOIN WorkSuitabilities AS w ON w.SuitabilityID = pw.SuitabilityID
      ${where}
      ORDER BY ${order}, t.TypeName, w.SuitabilityName
  `;
  console.log(sql); // Shows the final query in the terminal during the demo.

  const [rows] = await pool.query<PalRow[]>(sql);

  // A Pal with two elements and three jobs produces six joined rows.
  // Collect each distinct element and job on a single Pal for the page.
  const pals = new Map<number, Pal>();
  for (const row of rows) {
    let pal = pals.get(row.id);
    if (!pal) {
      pal = {
        id: row.id,
        paldeckNumber: row.paldeckNumber,
        name: row.name,
        types: [],
        work: [],
      };
      pals.set(row.id, pal);
    }
    if (row.typeName !== null && !pal.types.includes(row.typeName)) {
      pal.types.push(row.typeName);
    }
    const { workName, workLevel } = row;
    if (workName !== null && workLevel !== null && !pal.work.some(job => job.name === workName)) {
      pal.work.push({ name: workName, level: workLevel });
    }
  }
  return [...pals.values()];
}
