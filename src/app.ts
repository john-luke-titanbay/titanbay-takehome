import express from "express";
import { query } from "./db.js";
import { FundCreate, FundUpdate, InvestorCreate, InvestmentCreate, UUID } from "./validation.js";


const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/funds", async (_req, res) => {
  try {
    const { rows } = await query(
      "SELECT * FROM funds ORDER BY created_at DESC;"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

app.post("/funds", async (req, res) => {
  const parsed = FundCreate.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid body", details: parsed.error.flatten() });
  }

  const { name, vintage_year } = parsed.data;
  const target = parsed.data.target_size_usd;
  const targetStr = typeof target === "number" ? target.toFixed(2) : target;

  try {
    const { rows } = await query(
      `INSERT INTO funds (name, vintage_year, target_size_usd, status)
       VALUES ($1, $2, $3, $4)
       RETURNING *;`,
      [name, vintage_year, targetStr, parsed.data.status]
    );
    return res.status(201).json(rows[0]);
  } catch (err: any) {
    if (err?.code === "23505") {
      return res.status(409).json({ error: "Fund with same name and vintage_year already exists" });
    }
    console.error(err);
    return res.status(500).json({ error: "Database error" });
  }
});

app.get("/funds/:id", async (req, res) => {
  const id = String(req.params.id);
  try {
    UUID.parse(id);
  } catch {
    return res.status(400).json({ error: "Invalid id (must be UUID)" });
  }

  try {
    const { rows } = await query("SELECT * FROM funds WHERE id = $1;", [id]);
    if (!rows[0]) return res.status(404).json({ error: "Fund not found" });
    return res.json(rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Database error" });
  }
});



app.put("/funds", async (req, res) => {
  const parsed = FundUpdate.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid body", details: parsed.error.flatten() });
  }

  const { id, name, vintage_year, status } = parsed.data;
  const target = parsed.data.target_size_usd;
  const targetStr = typeof target === "number" ? target.toFixed(2) : target;

  try {
    const { rows } = await query(
      `UPDATE funds
       SET name = $2,
           vintage_year = $3,
           target_size_usd = $4,
           status = $5
       WHERE id = $1
       RETURNING *;`,
      [id, name, vintage_year, targetStr, status]
    );
    if (!rows[0]) return res.status(404).json({ error: "Fund not found" });
    return res.json(rows[0]);
  } catch (err: any) {
    if (err?.code === "23505") {
      return res.status(409).json({ error: "Fund with same name and vintage_year already exists" });
    }
    console.error(err);
    return res.status(500).json({ error: "Database error" });
  }
});


app.get("/investors", async (_req, res) => {
  try {
    const { rows } = await query(
      "SELECT * FROM investors ORDER BY created_at DESC;"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

app.post("/investors", async (req, res) => {
  const parsed = InvestorCreate.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid body", details: parsed.error.flatten() });
  }

  const { name, investor_type, email } = parsed.data;

  try {
    const { rows } = await query(
      `INSERT INTO investors (name, investor_type, email)
       VALUES ($1, $2, $3)
       RETURNING *;`,
      [name, investor_type, email]
    );
    return res.status(201).json(rows[0]);
  } catch (err: any) {
    if (err?.code === "23505") {
      return res.status(409).json({ error: "Investor with this email already exists" });
    }
    console.error(err);
    return res.status(500).json({ error: "Database error" });
  }
});


app.get("/funds/:fund_id/investments", async (req, res) => {
  const fund_id = String(req.params.fund_id);
  try { UUID.parse(fund_id); } catch { return res.status(400).json({ error: "Invalid fund_id (UUID)" }); }

  const fund = await query("SELECT 1 FROM funds WHERE id=$1", [fund_id]);
  if (!fund.rows[0]) return res.status(404).json({ error: "Fund not found" });

  try {
    const { rows } = await query(
      `SELECT id, investor_id, fund_id, amount_usd, investment_date
       FROM investments
       WHERE fund_id=$1
       ORDER BY investment_date DESC`,
      [fund_id]
    );
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Database error" });
  }
});

app.post("/funds/:fund_id/investments", async (req, res) => {
  const fund_id = String(req.params.fund_id);
  try { UUID.parse(fund_id); } catch { return res.status(400).json({ error: "Invalid fund_id (UUID)" }); }

  const parsed = InvestmentCreate.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid body", details: parsed.error.flatten() });
  }

  const { investor_id } = parsed.data;
  const amt = parsed.data.amount_usd;
  const amountStr = typeof amt === "number" ? amt.toFixed(2) : amt;
  const date = parsed.data.investment_date; // YYYY-MM-DD

  const [fund, investor] = await Promise.all([
    query("SELECT 1 FROM funds WHERE id=$1", [fund_id]),
    query("SELECT 1 FROM investors WHERE id=$1", [investor_id]),
  ]);
  if (!fund.rows[0])    return res.status(404).json({ error: "Fund not found" });
  if (!investor.rows[0])return res.status(404).json({ error: "Investor not found" });

  try {
    const { rows } = await query(
      `INSERT INTO investments (investor_id, fund_id, amount_usd, investment_date)
       VALUES ($1, $2, $3, $4)
       RETURNING id, investor_id, fund_id, amount_usd, investment_date`,
      [investor_id, fund_id, amountStr, date]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Database error" });
  }
});


if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
}

export { app };
