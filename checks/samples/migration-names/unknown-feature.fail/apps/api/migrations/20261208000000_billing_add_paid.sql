SET lock_timeout = '1s';
SET statement_timeout = '5s';
ALTER TABLE invoices ADD COLUMN paid boolean NOT NULL DEFAULT false;
