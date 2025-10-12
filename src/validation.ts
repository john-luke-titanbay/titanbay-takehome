import { z } from "zod";

export const UUID = z.string().uuid();
export const FundStatus = z.enum(["Fundraising", "Investing", "Closed"]);

export const FundCreate = z.object({
  name: z.string().min(1),
  vintage_year: z.number().int().gte(1900).lte(2100),
  target_size_usd: z.union([z.number(), z.string()]),
  status: FundStatus,
});

export const FundUpdate = FundCreate.extend({
  id: UUID,
});

export const InvestorType = z.enum(["Individual", "Institution", "Family Office"]);

export const InvestorCreate = z.object({
  name: z.string().min(1),
  investor_type: InvestorType,
  email: z.string().email(),
});

export const InvestmentCreate = z.object({
  investor_id: UUID,
  amount_usd: z.union([z.number(), z.string()]),       
  investment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
