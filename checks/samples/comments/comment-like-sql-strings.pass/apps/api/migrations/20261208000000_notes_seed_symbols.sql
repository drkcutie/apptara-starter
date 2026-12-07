SET lock_timeout = '1s';
SET statement_timeout = '5s';
INSERT INTO notes (title, body) VALUES ('-- not a comment', 'it''s /* fine */');
INSERT INTO notes (title, body) VALUES (E'escaped \' -- still text', "weird -- name");
CREATE FUNCTION notes_greeting() RETURNS text AS $body$ SELECT '-- text'; /* text */ $body$ LANGUAGE sql;
SELECT $$ -- inside $$, 1 - -1;
