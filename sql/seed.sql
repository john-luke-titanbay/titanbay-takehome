INSERT INTO funds (name, vintage_year, target_size_usd, status)
VALUES ('Fund 1', 2024, 100000000.00, 'Fundraising')
ON CONFLICT (name, vintage_year) DO NOTHING;

INSERT INTO investors (name, investor_type, email)
VALUES ('Investor 1', 'Institution', 'investor1@example.com')
ON CONFLICT (email) DO NOTHING;

INSERT INTO investments (investor_id, fund_id, amount_usd, investment_date)
SELECT i.id, f.id, 5000000.00, DATE '2024-03-15'
FROM investors i, funds f
WHERE i.email = 'investor1@example.com'
  AND f.name = 'Fund 1'
ON CONFLICT DO NOTHING;
