import { prisma } from "../../config/prisma";

// Generates challan numbers like CH-20260729-0007.
// NOTE (documented assumption): under very high concurrent write load this
// count-based approach could theoretically produce a duplicate number in a
// tight race; the unique constraint on challanNumber would reject the
// second insert in that rare case, and the caller can retry. A DB sequence
// would be a more robust production alternative — noted as a known
// limitation in the README.
export async function generateChallanNumber(): Promise<string> {
  const today = new Date();
  const datePart = today.toISOString().slice(0, 10).replace(/-/g, "");
  const countToday = await prisma.challan.count({
    where: {
      createdAt: {
        gte: new Date(today.toISOString().slice(0, 10) + "T00:00:00.000Z"),
      },
    },
  });
  const sequence = String(countToday + 1).padStart(4, "0");
  return `CH-${datePart}-${sequence}`;
}
