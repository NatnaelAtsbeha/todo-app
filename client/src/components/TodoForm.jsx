import { useState } from 'react'

// PROPS: `onAdd` is a function that App passed down. TodoForm doesn't know
// how todos are stored; it just calls onAdd(text) and lets App do the rest.
function TodoForm({ onAdd }) {
  // STATE: the text currently typed in the box. This state lives here, not
  // in App, because nothing else needs it until the form is submitted.
  // Keep state as low in the tree as possible and lift it only when needed.
  const [text, setText] = useState('')

  async function handleSubmit(event) {
    // Forms normally reload the page on submit. We prevent that because
    // React handles the update in the browser.
    event.preventDefault()

    const trimmed = text.trim()
    if (!trimmed) return // ignore empty or whitespace-only input

    // Hand the new text up to App, which saves it through the API. onAdd
    // returns true if the save worked. We only clear the box then, so a
    // failed save doesn't throw away what the user typed.
    const saved = await onAdd(trimmed)
    if (saved) setText('')
  }

  return (
    <form className="todo-form" onSubmit={handleSubmit}>
      {/*
        A "controlled input": React state is the single source of truth.
        - value={text} makes the box always show the current state.
        - onChange runs on every keystroke and stores the new text in state.
        Typing -> setText -> re-render -> box shows the new text.
      */}
      <input
        type="text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="What needs doing?"
        aria-label="New todo"
      />
      <button type="submit">Add</button>
    </form>
  )
}

export default TodoForm
