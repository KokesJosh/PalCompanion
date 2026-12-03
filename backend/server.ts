import express from "express";
import type { ErrorRequestHandler } from "express";
import { fileURLToPath } from "node:url";
import { getFilters, pool, searchPals } from "./pals.ts";

const app = express();
const port = Number(process.env.PORT ?? 3000);

// URLs carry strings. Each dropdown can supply one positive MySQL INT or be blank.
function isOptionalId(value: unknown): value is string | undefined {
  return value === undefined || value === "" ||
    (typeof value === "string" && /^[1-9]\d{0,9}$/.test(value) && Number(value) <= 2147483647);
}

app.get("/api/filters", async (_req, res) => {
  res.json(await getFilters());
});

app.get("/api/pals", async (req, res) => {
  const { name = "", number: paldeckNumber = "", typeId, suitabilityId } = req.query;
  if (typeof name !== "string" || typeof paldeckNumber !== "string") {
    res.status(400).json({ error: "Use a single text value for the name and Paldeck number." });
    return;
  }
  if (!isOptionalId(typeId) || !isOptionalId(suitabilityId)) {
    res.status(400).json({ error: "Use one value per filter and a positive integer for each selected ID." });
    return;
  }

  const pals = await searchPals({
    name: name.trim(),
    paldeckNumber: paldeckNumber.trim().toUpperCase(),
    typeId: typeId ? Number(typeId) : undefined,
    suitabilityId: suitabilityId ? Number(suitabilityId) : undefined,
  });
  res.json(pals);
});

// Only files in frontend/ can be requested by the browser.
const frontendPath = fileURLToPath(new URL("../frontend/", import.meta.url));
app.use(express.static(frontendPath));

// Express 5 forwards errors from async route handlers here.
const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  console.error(error.message);
  res.status(500).json({ error: "Could not complete the request. Check the server terminal." });
};
app.use(handleError);

try {
  // Catch incorrect credentials or a stopped database before announcing the URL.
  await pool.query("SELECT 1");
  const server = app.listen(port, "127.0.0.1");
  server.once("listening", () => {
    console.log(`Open http://127.0.0.1:${port}`);
  });
  server.once("error", (error) => {
    console.error("Could not start the web server:", error.message);
    void pool.end();
    process.exitCode = 1;
  });
} catch (error) {
  console.error("Startup failed. Check MySQL and your .env settings.", error);
  await pool.end();
  process.exitCode = 1;
}
