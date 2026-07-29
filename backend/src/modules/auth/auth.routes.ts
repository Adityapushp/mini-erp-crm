import { Router } from "express";
import { login, register, me } from "./auth.controller";
import { loginSchema, registerSchema } from "./auth.schema";
import { validate } from "../../middleware/validate";
import { authenticate, authorize } from "../../middleware/auth";
import { Role } from "@prisma/client";

const router = Router();

router.post("/login", validate(loginSchema), login);
// Only Admins can provision new user accounts.
router.post(
  "/register",
  authenticate,
  authorize(Role.ADMIN),
  validate(registerSchema),
  register
);
router.get("/me", authenticate, me);

export default router;
