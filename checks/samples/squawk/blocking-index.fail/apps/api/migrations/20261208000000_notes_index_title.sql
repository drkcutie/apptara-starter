SET lock_timeout = '1s';
SET statement_timeout = '5s';
CREATE INDEX notes_title_idx ON notes (title);
