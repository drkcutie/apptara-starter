-- external: https://www.postgresql.org/docs/current/sql-altertable.html
SET lock_timeout = '1s';
SET statement_timeout = '5s';
ALTER TABLE notes ADD COLUMN pinned boolean NOT NULL DEFAULT false;
