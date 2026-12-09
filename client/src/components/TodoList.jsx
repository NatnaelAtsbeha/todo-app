import TodoItem from './TodoItem.jsx'

// PROPS: the array of todos plus two functions, all from App.
// TodoList doesn't use onToggle or onDelete itself; it passes them down to
// each TodoItem. Passing props through a middle component is normal.
function TodoList({ todos, onToggle, onDelete }) {
  if (todos.length === 0) {
    return <p className="empty">Nothing to do. Add a todo above!</p>
  }

  return (
    <ul className="todo-list">
      {/*
        .map() turns each todo object into a <TodoItem> element.
        `key` is a special prop React uses to track which item is which
        between renders, for example when one is deleted from the middle.
        It must be unique and stable, so we use the todo's id, not its
        position in the array.
      */}
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      ))}
    </ul>
  )
}

export default TodoList
