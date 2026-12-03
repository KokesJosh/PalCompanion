# PalCompanion

Search the supplied Pal catalog by name, elemental type, work suitability, or any combination of the three. A work search ranks Pals by their recorded level. A blank search shows the full catalog.

## Run it locally

Install Node.js 24 LTS or newer with npm. You also need access to a running MySQL server. The steps below use PowerShell and the MySQL command-line client. Start in the extracted `CS4347` folder, where `package.json` lives.

### 1. Load the database once

If your team already has a populated `PalCompanion` database, go straight to step 2 and use its connection details.

```powershell
cd database
mysql --local-infile=1 -u root -p
```

Use a setup account that can create the database and load the CSVs. Enter the following at the `mysql>` prompt. Starting the client inside `database` lets it find the seven CSVs by their filenames.

```sql
SOURCE create.sql
SOURCE load.sql
SELECT COUNT(*) AS palCount FROM Pals;
```

The supplied dataset should give **288**. The schema script uses `IF NOT EXISTS`. The loader expects the Windows line endings present in the supplied files. If MySQL reports that local loading is disabled, both the client and the server must permit `LOCAL INFILE` during import. On a local server you administer, inspect the server setting with `SHOW GLOBAL VARIABLES LIKE 'local_infile';`. If it is off, enable it for the import using `SET GLOBAL local_infile = ON;`, then restore it with `SET GLOBAL local_infile = OFF;` afterward. A course-managed server may have its own import procedure. [MySQL import reference](https://dev.mysql.com/doc/refman/8.4/en/load-data.html)

Type `exit` at the MySQL prompt. Then return to the project root in PowerShell.

```powershell
cd ..
```

### 2. Configure your connection

```powershell
Copy-Item .env.example .env
```

Open `.env` in your editor. Replace `DB_USER` and `DB_PASSWORD` with credentials for a MySQL account that can read the project tables. For a local database the defaults are `DB_HOST=127.0.0.1`, `DB_PORT=3306`, and `DB_NAME=PalCompanion`. If you use a shared database, enter its host, port, and name. Keep your filled-in `.env` on your machine.

### 3. Start the app

```powershell
npm install
npm run check
npm start
```

Open **http://127.0.0.1:3000** in your browser. Stop the server with Ctrl+C. During development, `npm run dev` restarts it when you edit the backend. Refresh the browser to pick up HTML, CSS, or browser JavaScript edits.

## What each part does

| Location | Responsibility |
| --- | --- |
| `backend/server.ts` | The HTTP entry point. It registers the two routes, validates query parameters, serves the frontend directory, and handles request errors. It checks the database connection before printing the local URL. |
| `backend/pals.ts` | Owns the MySQL connection pool and SQL. `getFilters()` reads the lookup tables. `searchPals()` joins the tables and returns one object per Pal. |
| `frontend/index.html` and `style.css` | Your form, result-card template, and styling. The option labels come from the API, so they match the database. |
| `frontend/script.js` | Runs in the browser. It sends HTTP requests, updates the result cards, and shows loading, empty-result, and error messages. |
| `database/` | Holds the schema, the one-time loader, and all seven CSVs. The running app reads the populated MySQL tables. `Pals` holds each Pal, `Types` and `WorkSuitabilities` name the choices, and the two linking tables connect a Pal to its elements and jobs. `ActiveSkills` and `PalSkills` hold moves and the levels at which Pals learn them. |
| `.env.example` and `.gitignore` | Provide a configuration template and keep local credentials and installed packages out of commits. |
| `package.json` and `tsconfig.json` | Declare dependencies, start commands, and type-checking settings. Node runs the TypeScript source directly. `npm run check` runs the TypeScript compiler. |
| `.gitattributes` | Keeps the CSV line endings consistent with the MySQL loader when teammates check out the project. |

## Why it is structured this way

**One server, two protocols.** Express listens for HTTP on port 3000 by default. That same Node process is a MySQL client, typically connecting to port 3306. If you think in sockets, the browser initiates one connection to the web server, and the web server borrows a separate connection from the database pool. Serving the page and API together lets the browser call a relative URL such as `/api/pals`. Credentials stay in the server process.

**Two backend files.** Changes to URLs or HTTP status codes belong in `server.ts`. Changes to filtering or ranking belong in `pals.ts`. Plain SQL keeps the joins visible, and the pool reuses connections across searches.

**One card per Pal.** A Pal with two elements and three jobs can yield six joined rows. A TypeScript `Map` keyed by `PalID` collects each distinct element and job into one result. The `LEFT JOIN`s preserve Pals with missing relationships, so Astralym still appears in a name search even though it has no listed job.

**Filter behavior.** Name matching is case-insensitive and accepts a literal substring. The element filter uses `EXISTS`, so selecting either element of a dual-type Pal still displays both. Selecting a job includes only Pals with that job and sorts the results by level, highest first. With the work dropdown left on **All Suitabilities**, cards list every recorded job and the results sort by Pal name.

A page showing a database error after startup means the server terminal is the place to look for the underlying MySQL message. If the startup check fails with “Access denied” or “Unknown database”, check the account, password, and database name in `.env`. If the connection is refused, check that the MySQL service is running at the configured host and port.
