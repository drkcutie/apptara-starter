-- external: https://www.postgresql.org/docs/current/sql-altertable.html
ALTER TABLE notes ADD COLUMN pinned boolean NOT NULL DEFAULT false;
