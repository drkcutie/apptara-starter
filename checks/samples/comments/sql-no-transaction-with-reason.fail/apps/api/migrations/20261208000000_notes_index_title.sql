-- no-transaction because the table is large
CREATE INDEX CONCURRENTLY notes_title_idx ON notes (title);
