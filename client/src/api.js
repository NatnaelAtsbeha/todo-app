// Every call to the Express API lives in this file. Components call these
// functions and never use fetch directly, so if a URL or the response format
// changes, this is the only file to update.
//
// Where is the API?
// - In development, VITE_API_URL is usually unset, so URLs start with /api.
//   Vite forwards those requests to the Express server on port 3001 (see
//   `proxy` in vite.config.js), so the browser sees one server and needs
//   no CORS.
// - In production there is no Vite server or proxy, so set VITE_API_URL to
//   the API's address (e.g. https://my-api.onrender.com) on the hosting
//   platform. The server must list this site in CLIENT_URL (CORS).
//
// import.meta.env is how Vite exposes environment variables to browser code.
// Only variables starting with VITE_ are included. That stops secrets like
// DATABASE_URL from ending up in the JavaScript sent to every visitor.
// Vite fills the value in at BUILD time, so changing it requires a rebuild.
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')
const BASE_URL = `${API_URL}/api/todos`

// Shared helper for all requests. fetch() only rejects when the network
// fails. A 400 or 500 response still "succeeds", so we check `response.ok`
// ourselves and turn error responses into thrown errors. Callers can then
// handle every kind of failure with one try/catch.
async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })

  if (!response.ok) {
    // Our server sends errors as { "error": "message" }. If the body isn't
    // JSON (for example, the server is down and the proxy answered), fall back
    // to a generic message.
    const body = await response.json().catch(() => null)
    throw new Error(body?.error ?? `Request failed (${response.status})`)
  }

  // 204 No Content (from DELETE) has no body, so there is nothing to parse.
  return response.status === 204 ? null : response.json()
}

// GET /api/todos -> array of todos
export function getTodos() {
  return request(BASE_URL)
}

// POST /api/todos -> the new todo, with the id Postgres gave it
export function createTodo(title) {
  return request(BASE_URL, {
    method: 'POST',
    body: JSON.stringify({ title }),
  })
}

// PATCH /api/todos/:id -> the updated todo. `changes` is e.g. { done: true }
export function updateTodo(id, changes) {
  return request(`${BASE_URL}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  })
}

// DELETE /api/todos/:id -> nothing
export function deleteTodo(id) {
  return request(`${BASE_URL}/${id}`, { method: 'DELETE' })
}
