// PROPS: one todo object plus the two functions that can change it.
// TodoItem never changes `todo` directly (props are read-only). When the
// user clicks, it calls onToggle or onDelete with the todo's id. App updates
// its state, React re-renders, and this item receives an updated `todo`.
// Data flows down through props; changes flow up through function calls.
function TodoItem({ todo, onToggle, onDelete }) {
  return (
    <li className={todo.done ? 'todo-item done' : 'todo-item'}>
      <label>
        <input
          type="checkbox"
          checked={todo.done}
          onChange={() => onToggle(todo.id)}
        />
        <span>{todo.title}</span>
      </label>
      <button
        type="button"
        className="delete"
        onClick={() => onDelete(todo.id)}
        aria-label={`Delete "${todo.title}"`}
      >
        ✕
      </button>
    </li>
  )
}

export default TodoItem
