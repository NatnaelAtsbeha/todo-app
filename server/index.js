import cors from 'cors'
import express from 'express'
import { pool } from './db.js'

const app = express()

/*
  CORS (Cross-Origin Resource Sharing)

  When deployed, the React site and this API live at different addresses
  ("origins"), e.g. https://my-app.vercel.app and https://my-api.onrender.com.
  Browsers block a page from reading responses from another origin unless the
  server sends back a header saying that origin is allowed. The cors package
  adds that header (and answers the browser's "preflight" check before
  PATCH and DELETE requests).

  CLIENT_URL lists the allowed origins, comma-separated, with no trailing
  slash. For example: CLIENT_URL=https://my-app.vercel.app

  If CLIENT_URL is not set, we add no CORS headers at all, so only same-origin
  requests work. That's all local development needs, because Vite's proxy makes
  the API look same-origin. We do NOT fall back to allowing every origin ("*"):
  forgetting to set CLIENT_URL should fail safely, not open the API to any site.
*/
const allowedOrigins = (process.env.CLIENT_URL ?? '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, '')) // drop trailing slashes
  .filter(Boolean)

if (allowedOrigins.length > 0) {
  app.use(cors({ origin: allowedOrigins }))
}

// Parse JSON request bodies, so `req.body` is an object in POST and PATCH.
app.use(express.json())

/*
  WHY PARAMETERIZED QUERIES MATTER

  Every query below uses placeholders ($1, $2, ...) and passes the values in a
  separate array:

      pool.query('SELECT * FROM todos WHERE id = $1', [id])

  The tempting alternative is to glue user input into the SQL string:

      pool.query(`DELETE FROM todos WHERE id = ${req.params.id}`)   // DON'T

  If someone sends the id `1 OR 1=1`, that string becomes
      DELETE FROM todos WHERE id = 1 OR 1=1
  which deletes EVERY todo. This attack is called SQL injection. The input
  stopped being data and became part of the command.

  With placeholders, pg sends the SQL and the values to Postgres separately.
  Postgres reads the SQL first, then treats each value strictly as data, so
  `1 OR 1=1` is just a weird value that matches nothing. Never build SQL by
  combining strings with user input, even input you think you validated.
*/

// The largest value a Postgres INTEGER can hold (our `id` column type).
const MAX_INT = 2147483647

// Turns the `:id` from the URL (always a string) into a valid id, or null.
function parseId(raw) {
  const id = Number(raw)
  return Number.isInteger(id) && id > 0 && id <= MAX_INT ? id : null
}

function isValidTitle(title) {
  return typeof title === 'string' && title.trim().length > 0
}

// GET /api/health: lets the hosting platform check that the server is up.
// It deliberately does NOT query the database. Render calls it every few
// seconds, and a query each time would keep Neon's database awake around the
// clock, using up the free plan's compute hours.
app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

// GET /api/todos: list every todo, oldest first.
app.get('/api/todos', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, title, done, created_at FROM todos ORDER BY created_at, id',
  )
  res.json(rows)
})

// POST /api/todos: create a todo. Body: { "title": "Buy milk" }
app.post('/api/todos', async (req, res) => {
  const { title } = req.body ?? {}
  if (!isValidTitle(title)) {
    return res.status(400).json({ error: 'title must be a non-empty string' })
  }

  // RETURNING sends back the new row, including the id and created_at that
  // Postgres generated, so the client doesn't need a second request.
  const { rows } = await pool.query(
    'INSERT INTO todos (title) VALUES ($1) RETURNING id, title, done, created_at',
    [title.trim()],
  )
  res.status(201).json(rows[0]) // 201 = "Created"
})

// PATCH /api/todos/:id: change some fields. Body: { "done": true } and/or
// { "title": "..." }. PATCH (unlike PUT) means "update only what I send".
app.patch('/api/todos/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) {
    return res.status(400).json({ error: 'id must be a positive integer' })
  }

  const { title, done } = req.body ?? {}
  if (title === undefined && done === undefined) {
    return res.status(400).json({ error: 'send title and/or done' })
  }
  if (title !== undefined && !isValidTitle(title)) {
    return res.status(400).json({ error: 'title must be a non-empty string' })
  }
  if (done !== undefined && typeof done !== 'boolean') {
    return res.status(400).json({ error: 'done must be true or false' })
  }

  // COALESCE($1, title) means "use $1, but if it's NULL keep the current
  // title". Fields the client didn't send become null and stay unchanged.
  const { rows } = await pool.query(
    `UPDATE todos
        SET title = COALESCE($1, title),
            done  = COALESCE($2, done)
      WHERE id = $3
      RETURNING id, title, done, created_at`,
    [title?.trim() ?? null, done ?? null, id],
  )

  if (rows.length === 0) {
    return res.status(404).json({ error: 'todo not found' })
  }
  res.json(rows[0])
})

// DELETE /api/todos/:id: remove a todo.
app.delete('/api/todos/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) {
    return res.status(400).json({ error: 'id must be a positive integer' })
  }

  const { rowCount } = await pool.query('DELETE FROM todos WHERE id = $1', [id])
  if (rowCount === 0) {
    return res.status(404).json({ error: 'todo not found' })
  }
  res.status(204).end() // 204 = "No Content": it worked, nothing to send back
})

// Error handler: Express sends any error here, including a failed database
// query (Express 5 catches errors thrown in async handlers for us).
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // Malformed JSON body, e.g. a missing quote. The client's fault, so 400.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'request body is not valid JSON' })
  }
  // Log the details on the server, but send the client a generic message.
  // Raw database errors can reveal table names and other internals.
  console.error(err)
  res.status(500).json({ error: 'something went wrong' })
})

// Hosting platforms choose the port and pass it in as PORT, so we must use it.
// 3001 is only the fallback for running on your own computer.
const port = Number(process.env.PORT) || 3001
app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`)
})
