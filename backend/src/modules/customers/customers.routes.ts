import { Router } from "express";
import { Role } from "@prisma/client";
import {
  createCustomer,
  listCustomers,
  getCustomer,
  updateCustomer,
  addFollowUpNote,
} from "./customers.controller";
import {
  createCustomerSchema,
  updateCustomerSchema,
  addFollowUpNoteSchema,
} from "./customers.schema";
import { validate } from "../../middleware/validate";
import { authenticate, authorize } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

// Admin + Sales own the CRM; Warehouse/Accounts get read access for context
// (e.g. checking who a challan is for).
const CRM_WRITE = [Role.ADMIN, Role.SALES];
const ALL_ROLES = [Role.ADMIN, Role.SALES, Role.WAREHOUSE, Role.ACCOUNTS];

router.post("/", authorize(...CRM_WRITE), validate(createCustomerSchema), createCustomer);
router.get("/", authorize(...ALL_ROLES), listCustomers);
router.get("/:id", authorize(...ALL_ROLES), getCustomer);
router.patch(
  "/:id",
  authorize(...CRM_WRITE),
  validate(updateCustomerSchema),
  updateCustomer
);
router.post(
  "/:id/notes",
  authorize(...CRM_WRITE),
  validate(addFollowUpNoteSchema),
  addFollowUpNote
);

export default router;
