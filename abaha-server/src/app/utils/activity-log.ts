import type { Request } from "express";
import type { Prisma } from "../../generated/prisma/client.js";
import { logger } from "../config/logger.js";
import { prisma } from "../config/prisma.js";

export interface ActivityEntry {
  action: string;
  entityType: string;
  entityId?: string | null;
  entityLabel?: string | null;
  details?: Prisma.InputJsonValue;
}

/**
 * Records an admin action. Never throws: a failed audit write is logged but
 * must not undo the change the user just made.
 */
export async function logActivity(req: Request, entry: ActivityEntry): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: req.user?.id ?? null,
        userName: req.user?.name?.slice(0, 100) ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        entityLabel: entry.entityLabel?.slice(0, 500) ?? null,
        details: entry.details,
        ipAddress: req.ip?.slice(0, 64) ?? null,
      },
    });
  } catch (error) {
    logger.error({ err: error, entry }, "Failed to write activity log");
  }
}

/** Same as logActivity but for background jobs (no request / no user). */
export async function logSystemActivity(entry: ActivityEntry): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userName: "System",
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        entityLabel: entry.entityLabel?.slice(0, 500) ?? null,
        details: entry.details,
      },
    });
  } catch (error) {
    logger.error({ err: error, entry }, "Failed to write activity log");
  }
}
