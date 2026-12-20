import type { Response } from "express";

/**
 * Live connections for the editorial chat (Server-Sent Events), kept in this
 * process's memory. A user can have several (one per open tab); they count as
 * online while at least one is open.
 *
 * This works for one API process, which is how the API runs. Running several
 * instances behind a load balancer would need a shared pub/sub (e.g. Redis)
 * in place of the maps below.
 */

const connections = new Map<string, Set<Response>>();
const offlineTimers = new Map<string, NodeJS.Timeout>();

/** A tab reload or a quick network blip shouldn't flash "offline" to the other side. */
const OFFLINE_GRACE_MS = 6_000;

type PresenceListener = (userId: string, online: boolean) => void;
let presenceListener: PresenceListener | null = null;

export function onPresenceChange(listener: PresenceListener) {
  presenceListener = listener;
}

function write(res: Response, event: string, data: unknown) {
  if (res.writableEnded) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export function isOnline(userId: string) {
  return (connections.get(userId)?.size ?? 0) > 0;
}

/** Sends an event to every open connection of these users. */
export function publish(userIds: Iterable<string>, event: string, data: unknown) {
  for (const id of new Set(userIds)) {
    for (const res of connections.get(id) ?? []) write(res, event, data);
  }
}

/** Registers a connection; returns the function that removes it. */
export function connect(userId: string, res: Response) {
  const pending = offlineTimers.get(userId);
  if (pending) {
    clearTimeout(pending);
    offlineTimers.delete(userId);
  }
  const wasOnline = isOnline(userId);
  const set = connections.get(userId) ?? new Set<Response>();
  set.add(res);
  connections.set(userId, set);
  if (!wasOnline && !pending) presenceListener?.(userId, true);

  return () => {
    const current = connections.get(userId);
    if (!current) return;
    current.delete(res);
    if (current.size > 0) return;
    connections.delete(userId);
    offlineTimers.set(
      userId,
      setTimeout(() => {
        offlineTimers.delete(userId);
        if (!isOnline(userId)) presenceListener?.(userId, false);
      }, OFFLINE_GRACE_MS),
    );
  };
}

/** Ends every stream (on shutdown, so the server can close promptly). */
export function closeAll() {
  for (const timer of offlineTimers.values()) clearTimeout(timer);
  offlineTimers.clear();
  for (const set of connections.values()) for (const res of set) res.end();
  connections.clear();
}
