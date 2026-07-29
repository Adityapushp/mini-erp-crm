import { z } from "zod";

const challanItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().positive(),
});

export const createChallanSchema = z.object({
  body: z.object({
    customerId: z.string().uuid(),
    items: z.array(challanItemSchema).min(1, "At least one product is required"),
    status: z.enum(["DRAFT", "CONFIRMED"]).optional().default("DRAFT"),
  }),
});

export const updateChallanStatusSchema = z.object({
  body: z.object({
    status: z.enum(["DRAFT", "CONFIRMED", "CANCELLED"]),
  }),
  params: z.object({ id: z.string().uuid() }),
});
