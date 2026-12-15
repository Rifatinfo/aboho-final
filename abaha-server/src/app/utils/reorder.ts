import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { AppError } from "../errors/app-error.js";

/**
 * Saves the order of many rows with one statement. One update per row would
 * take seconds on a remote database.
 */
export async function saveOrder(table: "categories" | "page_sections" | "page_routes", items: { id: string; order: number }[]) {
  const updated = await prisma.$executeRaw`
    UPDATE ${Prisma.raw(`"${table}"`)} AS t SET "order" = v."order"
    FROM unnest(${items.map((i) => i.id)}::uuid[], ${items.map((i) => i.order)}::int[]) AS v("id", "order")
    WHERE t."id" = v."id"`;
  if (updated < items.length) throw AppError.notFound("Some of these items no longer exist. Reload and try again.");
}
