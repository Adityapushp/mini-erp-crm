import { Router } from "express";
import { Role } from "@prisma/client";
import {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  recordStockMovement,
} from "./products.controller";
import {
  createProductSchema,
  updateProductSchema,
  stockMovementSchema,
} from "./products.schema";
import { validate } from "../../middleware/validate";
import { authenticate, authorize } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

// Admin + Warehouse manage inventory; everyone can read (Sales needs stock
// levels when building a challan, Accounts needs pricing).
const INVENTORY_WRITE = [Role.ADMIN, Role.WAREHOUSE];
const ALL_ROLES = [Role.ADMIN, Role.SALES, Role.WAREHOUSE, Role.ACCOUNTS];

router.post("/", authorize(...INVENTORY_WRITE), validate(createProductSchema), createProduct);
router.get("/", authorize(...ALL_ROLES), listProducts);
router.get("/:id", authorize(...ALL_ROLES), getProduct);
router.patch(
  "/:id",
  authorize(...INVENTORY_WRITE),
  validate(updateProductSchema),
  updateProduct
);
router.post(
  "/:id/stock-movements",
  authorize(...INVENTORY_WRITE),
  validate(stockMovementSchema),
  recordStockMovement
);

export default router;
