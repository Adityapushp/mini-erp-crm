import { Router } from "express";
import { Role } from "@prisma/client";
import {
  createChallan,
  listChallans,
  getChallan,
  updateChallanStatus,
} from "./challans.controller";
import { createChallanSchema, updateChallanStatusSchema } from "./challans.schema";
import { validate } from "../../middleware/validate";
import { authenticate, authorize } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

// Sales creates/confirms challans; Warehouse/Accounts need read access for
// fulfillment and billing; Admin can do everything.
const CHALLAN_WRITE = [Role.ADMIN, Role.SALES];
const ALL_ROLES = [Role.ADMIN, Role.SALES, Role.WAREHOUSE, Role.ACCOUNTS];

router.post("/", authorize(...CHALLAN_WRITE), validate(createChallanSchema), createChallan);
router.get("/", authorize(...ALL_ROLES), listChallans);
router.get("/:id", authorize(...ALL_ROLES), getChallan);
router.patch(
  "/:id/status",
  authorize(...CHALLAN_WRITE),
  validate(updateChallanStatusSchema),
  updateChallanStatus
);

export default router;
