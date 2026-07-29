import { Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { getPagination, buildPaginatedResponse } from "../../utils/pagination";

export async function createProduct(req: Request, res: Response) {
  const existing = await prisma.product.findUnique({ where: { sku: req.body.sku } });
  if (existing) throw ApiError.conflict("A product with this SKU already exists");

  const product = await prisma.product.create({ data: req.body });
  res.status(201).json(product);
}

export async function listProducts(req: Request, res: Response) {
  const { page, limit, skip } = getPagination(req);
  const search = String(req.query.search ?? "").trim();
  const lowStockOnly = req.query.lowStock === "true";

  const where = {
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { sku: { contains: search, mode: "insensitive" as const } },
            { category: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [allMatching, total] = await Promise.all([
    prisma.product.findMany({ where, skip, take: limit, orderBy: { name: "asc" } }),
    prisma.product.count({ where }),
  ]);

  // Low-stock filter applied post-fetch since it compares two columns
  // (currentStock vs minStockAlertQty), which Prisma can't do in a `where`.
  const data = lowStockOnly
    ? allMatching.filter((p) => p.currentStock <= p.minStockAlertQty)
    : allMatching;

  res.json(buildPaginatedResponse(data, total, page, limit));
}

export async function getProduct(req: Request, res: Response) {
  const product = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: { stockMovements: { orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!product) throw ApiError.notFound("Product not found");
  res.json(product);
}

export async function updateProduct(req: Request, res: Response) {
  const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!existing) throw ApiError.notFound("Product not found");

  if (req.body.sku && req.body.sku !== existing.sku) {
    const skuTaken = await prisma.product.findUnique({ where: { sku: req.body.sku } });
    if (skuTaken) throw ApiError.conflict("A product with this SKU already exists");
  }

  const product = await prisma.product.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(product);
}

// Records a stock movement (IN/OUT) and atomically updates currentStock.
// Stock is never allowed to go negative.
export async function recordStockMovement(req: Request, res: Response) {
  const { quantity, movementType, reason } = req.body;
  const productId = req.params.id;

  const result = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product) throw ApiError.notFound("Product not found");

    const delta = movementType === "IN" ? quantity : -quantity;
    const newStock = product.currentStock + delta;

    if (newStock < 0) {
      throw ApiError.badRequest(
        `Insufficient stock: current stock is ${product.currentStock}, cannot remove ${quantity}`
      );
    }

    const movement = await tx.stockMovement.create({
      data: {
        productId,
        quantity,
        movementType,
        reason,
        createdById: req.user!.userId,
      },
    });

    const updatedProduct = await tx.product.update({
      where: { id: productId },
      data: { currentStock: newStock },
    });

    return { movement, product: updatedProduct };
  });

  res.status(201).json(result);
}
