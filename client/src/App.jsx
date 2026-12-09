import { useEffect, useState } from 'react'
import * as api from './api.js'
import Header from './components/Header.jsx'
import TodoForm from './components/TodoForm.jsx'
import TodoList from './components/TodoList.jsx'
import './App.css'

function App() {
  // STATE: App still owns the todos (Header, TodoForm and TodoList all need
  // them). What changed is where they come from: the API, not sample data.
  // The list starts empty because the data arrives a moment after the first
  // render.
  const [todos, setTodos] = useState([])
  // Two more pieces of state, so the screen can show what's going on:
  const [loading, setLoading] = useState(true) // still waiting for the first load?
  const [error, setError] = useState(null) // message to show if a request failed

  /*
    useEffect: "after React draws the screen, also do this."

    A component function must only CALCULATE what to show. It runs on every
    render, often many times. Fetching data there would send a request on every
    render, and each response would set state, which renders again, which
    fetches again: an endless loop.

    useEffect takes the side effect (talking to the server) out of rendering:
      1. React calls App() and draws the screen (an empty list + "Loading…").
      2. AFTER that, React runs the function passed to useEffect.
      3. The fetch finishes and calls setTodos, so React re-renders with data.

    The second argument, [], is the "dependency array". React re-runs the
    effect only when a value in that array changes. An empty array means
    "nothing to watch", so it runs once, when App first appears.

    The function we return is the CLEANUP. React calls it when App is removed
    from the screen. In development, <StrictMode> (in main.jsx) also mounts
    the component, cleans it up and mounts it again on purpose, to expose
    effects that forget to clean up. So the effect runs twice in dev and sends
    two requests. The `ignore` flag makes the first, cancelled run throw its
    result away instead of setting state with it.
  */
  useEffect(() => {
    let ignore = false

    api
      .getTodos()
      .then((data) => {
        if (!ignore) setTodos(data)
      })
      .catch((err) => {
        if (!ignore) setError(`Could not load todos: ${err.message}`)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true // cleanup: ignore whatever this run's request returns
    }
  }, [])

  // Each handler below follows the same pattern: ask the server first, then
  // update state with what the server sent back. The server is the source of
  // truth. For example, the new todo's id comes from Postgres.
  //
  // These use setTodos(prev => ...) instead of setTodos(todos ...). By the
  // time an `await` finishes, `todos` may be out of date (say, two adds in
  // quick succession), but `prev` is always the latest list.

  async function addTodo(title) {
    try {
      const newTodo = await api.createTodo(title)
      setTodos((prev) => [...prev, newTodo])
      setError(null)
      return true // tells TodoForm it's safe to clear the input
    } catch (err) {
      setError(`Could not add todo: ${err.message}`)
      return false // keep the typed text so the user can try again
    }
  }

  async function toggleTodo(id) {
    const todo = todos.find((t) => t.id === id)
    if (!todo) return
    try {
      const updated = await api.updateTodo(id, { done: !todo.done })
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)))
      setError(null)
    } catch (err) {
      setError(`Could not update todo: ${err.message}`)
    }
  }

  async function removeTodo(id) {
    try {
      await api.deleteTodo(id)
      setTodos((prev) => prev.filter((t) => t.id !== id))
      setError(null)
    } catch (err) {
      setError(`Could not delete todo: ${err.message}`)
    }
  }

  const remaining = todos.filter((todo) => !todo.done).length

  return (
    <main className="app">
      <Header title="My Todos" remaining={remaining} total={todos.length} />
      <TodoForm onAdd={addTodo} />

      {/* role="alert" makes screen readers announce the message. */}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {/* `condition ? a : b` in JSX: show one thing or the other. */}
      {loading ? (
        <p className="empty">Loading…</p>
      ) : (
        <TodoList todos={todos} onToggle={toggleTodo} onDelete={removeTodo} />
      )}
    </main>
  )
}

export default App
