-- Schema for the todo app's Neon Postgres database.
-- Already applied to the production branch of project broad-rain-77846516.
-- Running it again fails with "relation todos already exists".

CREATE TABLE todos (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- unique, auto-numbered
  title       TEXT        NOT NULL CHECK (length(trim(title)) > 0), -- no empty titles
  done        BOOLEAN     NOT NULL DEFAULT false,                -- new todos start unfinished
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()                 -- set when the row is inserted
);
