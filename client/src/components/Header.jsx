// A component is a function that receives one object, its PROPS, and returns
// JSX. `{ title, remaining, total }` pulls those three values out of the
// props object. App passed them in as <Header title="..." remaining={...} />.
//
// Header has no state of its own. It only displays what it is given, so
// whenever App's todos change, App re-renders and Header gets new numbers.
function Header({ title, remaining, total }) {
  return (
    <header className="header">
      <h1>{title}</h1>
      <p>
        {remaining} of {total} left to do
      </p>
    </header>
  )
}

export default Header
