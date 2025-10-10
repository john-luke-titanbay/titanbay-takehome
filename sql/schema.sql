CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS funds (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name             text        NOT NULL,
  vintage_year     integer     NOT NULL CHECK (vintage_year BETWEEN 1900 AND 2100),
  target_size_usd  numeric(20,2) NOT NULL,
  status           text        NOT NULL CHECK (status IN ('Fundraising','Investing','Closed')),
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, vintage_year)
);

CREATE TABLE IF NOT EXISTS investors (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text        NOT NULL,
  investor_type text        NOT NULL CHECK (investor_type IN ('Individual','Institution','Family Office')),
  email         text        NOT NULL UNIQUE,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS investments (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  investor_id     uuid        NOT NULL REFERENCES investors(id) ON DELETE RESTRICT,
  fund_id         uuid        NOT NULL REFERENCES funds(id)     ON DELETE CASCADE,
  amount_usd      numeric(20,2) NOT NULL,
  investment_date date        NOT NULL,
  CONSTRAINT amount_nonnegative CHECK (amount_usd >= 0)
);

CREATE INDEX IF NOT EXISTS idx_investments_fund_id     ON investments(fund_id);
CREATE INDEX IF NOT EXISTS idx_investments_investor_id ON investments(investor_id);
