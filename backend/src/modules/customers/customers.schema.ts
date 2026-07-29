import { z } from "zod";

const customerBase = {
  name: z.string().min(2),
  mobile: z.string().min(6),
  email: z.string().email().optional().nullable(),
  businessName: z.string().optional().nullable(),
  gstNumber: z.string().optional().nullable(),
  customerType: z.enum(["RETAIL", "WHOLESALE", "DISTRIBUTOR"]),
  address: z.string().optional().nullable(),
  status: z.enum(["LEAD", "ACTIVE", "INACTIVE"]).optional(),
  followUpDate: z.string().datetime().optional().nullable(),
};

export const createCustomerSchema = z.object({
  body: z.object(customerBase),
});

export const updateCustomerSchema = z.object({
  body: z.object(customerBase).partial(),
  params: z.object({ id: z.string().uuid() }),
});

export const addFollowUpNoteSchema = z.object({
  body: z.object({ note: z.string().min(1) }),
  params: z.object({ id: z.string().uuid() }),
});
