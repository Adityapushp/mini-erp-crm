import { Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { getPagination, buildPaginatedResponse } from "../../utils/pagination";

export async function createCustomer(req: Request, res: Response) {
  const customer = await prisma.customer.create({ data: req.body });
  res.status(201).json(customer);
}

export async function listCustomers(req: Request, res: Response) {
  const { page, limit, skip } = getPagination(req);
  const search = String(req.query.search ?? "").trim();
  const status = req.query.status ? String(req.query.status) : undefined;

  const where = {
    ...(status ? { status: status as any } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { mobile: { contains: search, mode: "insensitive" as const } },
            { businessName: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [data, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.customer.count({ where }),
  ]);

  res.json(buildPaginatedResponse(data, total, page, limit));
}

export async function getCustomer(req: Request, res: Response) {
  const customer = await prisma.customer.findUnique({
    where: { id: req.params.id },
    include: {
      notes: { orderBy: { createdAt: "desc" } },
      challans: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!customer) throw ApiError.notFound("Customer not found");
  res.json(customer);
}

export async function updateCustomer(req: Request, res: Response) {
  const existing = await prisma.customer.findUnique({ where: { id: req.params.id } });
  if (!existing) throw ApiError.notFound("Customer not found");

  const customer = await prisma.customer.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(customer);
}

export async function addFollowUpNote(req: Request, res: Response) {
  const customer = await prisma.customer.findUnique({ where: { id: req.params.id } });
  if (!customer) throw ApiError.notFound("Customer not found");

  const note = await prisma.followUpNote.create({
    data: {
      customerId: req.params.id,
      note: req.body.note,
      createdById: req.user!.userId,
    },
  });
  res.status(201).json(note);
}
