import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

// Load server/.env into process.env. We give the full path (next to this
// file) instead of relying on the folder you run `node` from, so the server
// finds its .env no matter where it's started.
dotenv.config({
  path: fileURLToPath(new URL('.env', import.meta.url)),
  quiet: true,
})

if (!process.env.DATABASE_URL) {
  // Fail fast with a clear message instead of a confusing connection error later.
  throw new Error(
    'DATABASE_URL is missing. Locally, add it to server/.env. ' +
      "On a host like Render, add it in the service's Environment settings.",
  )
}

// A Pool keeps a few database connections open and reuses them.
// Opening a new connection for every request is slow (each one needs a
// network round trip and an SSL handshake), so the pool hands out an idle
// connection instead. The SSL settings come from the connection string.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
})
