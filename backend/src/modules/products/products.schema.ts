import { z } from "zod";

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    sku: z.string().min(1),
    category: z.string().optional().nullable(),
    unitPrice: z.number().nonnegative(),
    currentStock: z.number().int().nonnegative().default(0),
    minStockAlertQty: z.number().int().nonnegative().default(0),
    location: z.string().optional().nullable(),
  }),
});

export const updateProductSchema = z.object({
  body: createProductSchema.shape.body.partial(),
  params: z.object({ id: z.string().uuid() }),
});

export const stockMovementSchema = z.object({
  body: z.object({
    quantity: z.number().int().positive(),
    movementType: z.enum(["IN", "OUT"]),
    reason: z.string().optional().nullable(),
  }),
  params: z.object({ id: z.string().uuid() }),
});
