import { Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { getPagination, buildPaginatedResponse } from "../../utils/pagination";
import { generateChallanNumber } from "./challanNumber";

// Creates a challan. If status is CONFIRMED at creation time, stock is
// reduced immediately inside the same transaction; if any product has
// insufficient stock, the whole creation is rolled back and a 400 is
// returned (partial challans are never persisted).
export async function createChallan(req: Request, res: Response) {
  const { customerId, items, status } = req.body as {
    customerId: string;
    items: { productId: string; quantity: number }[];
    status: "DRAFT" | "CONFIRMED";
  };

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw ApiError.notFound("Customer not found");

  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({ where: { id: { in: productIds } } });
  if (products.length !== productIds.length) {
    throw ApiError.badRequest("One or more products were not found");
  }
  const productMap = new Map(products.map((p) => [p.id, p]));

  if (status === "CONFIRMED") {
    for (const item of items) {
      const product = productMap.get(item.productId)!;
      if (product.currentStock < item.quantity) {
        throw ApiError.badRequest(
          `Insufficient stock for "${product.name}": available ${product.currentStock}, requested ${item.quantity}`
        );
      }
    }
  }

  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
  const challanNumber = await generateChallanNumber();

  const challan = await prisma.$transaction(async (tx) => {
    const created = await tx.challan.create({
      data: {
        challanNumber,
        customerId,
        status,
        totalQuantity,
        createdById: req.user!.userId,
        items: {
          create: items.map((i) => {
            const product = productMap.get(i.productId)!;
            return {
              productId: i.productId,
              quantity: i.quantity,
              productNameSnapshot: product.name,
              productSkuSnapshot: product.sku,
              unitPriceSnapshot: product.unitPrice,
            };
          }),
        },
      },
      include: { items: true },
    });

    if (status === "CONFIRMED") {
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { decrement: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: item.quantity,
            movementType: "OUT",
            reason: `Sales challan ${challanNumber}`,
            createdById: req.user!.userId,
          },
        });
      }
    }

    return created;
  });

  res.status(201).json(challan);
}

export async function listChallans(req: Request, res: Response) {
  const { page, limit, skip } = getPagination(req);
  const status = req.query.status ? String(req.query.status) : undefined;
  const customerId = req.query.customerId ? String(req.query.customerId) : undefined;

  const where = {
    ...(status ? { status: status as any } : {}),
    ...(customerId ? { customerId } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.challan.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: { customer: true, items: true },
    }),
    prisma.challan.count({ where }),
  ]);

  res.json(buildPaginatedResponse(data, total, page, limit));
}

export async function getChallan(req: Request, res: Response) {
  const challan = await prisma.challan.findUnique({
    where: { id: req.params.id },
    include: { customer: true, items: true, createdBy: true },
  });
  if (!challan) throw ApiError.notFound("Challan not found");
  res.json(challan);
}

// Transitions: DRAFT -> CONFIRMED (reduces stock), DRAFT/CONFIRMED -> CANCELLED
// (restocks if it had been confirmed). CONFIRMED challans cannot be edited,
// only confirmed->cancelled.
export async function updateChallanStatus(req: Request, res: Response) {
  const { status: newStatus } = req.body as { status: "DRAFT" | "CONFIRMED" | "CANCELLED" };
  const challanId = req.params.id;

  const result = await prisma.$transaction(async (tx) => {
    const challan = await tx.challan.findUnique({
      where: { id: challanId },
      include: { items: true },
    });
    if (!challan) throw ApiError.notFound("Challan not found");

    if (challan.status === "CANCELLED") {
      throw ApiError.badRequest("Cannot change status of a cancelled challan");
    }

    if (challan.status === "DRAFT" && newStatus === "CONFIRMED") {
      for (const item of challan.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product || product.currentStock < item.quantity) {
          throw ApiError.badRequest(
            `Insufficient stock for "${item.productNameSnapshot}": available ${
              product?.currentStock ?? 0
            }, requested ${item.quantity}`
          );
        }
      }
      for (const item of challan.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { decrement: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: item.quantity,
            movementType: "OUT",
            reason: `Sales challan ${challan.challanNumber} confirmed`,
            createdById: req.user!.userId,
          },
        });
      }
    }

    if (challan.status === "CONFIRMED" && newStatus === "CANCELLED") {
      // Restock everything that was deducted on confirmation.
      for (const item of challan.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { increment: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: item.quantity,
            movementType: "IN",
            reason: `Sales challan ${challan.challanNumber} cancelled — stock reversed`,
            createdById: req.user!.userId,
          },
        });
      }
    }

    return tx.challan.update({
      where: { id: challanId },
      data: { status: newStatus },
      include: { items: true, customer: true },
    });
  });

  res.json(result);
}
