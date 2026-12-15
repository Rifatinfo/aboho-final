import { z } from "zod";

/**
 * The body format of the earlier block editor: a list of typed blocks with a
 * small markdown subset inside text (**bold**, *italic*, [label](url)).
 * Bodies are now rich-text documents (content-doc.ts); this format is still
 * accepted on input and converted when read, so older content keeps working.
 */
const text = (max = 20_000) => z.string().max(max);
const blockId = z.string().min(1).max(64);

export const contentBlockSchema = z.discriminatedUnion("type", [
  z.object({ id: blockId, type: z.literal("paragraph"), text: text() }),
  z.object({ id: blockId, type: z.literal("heading"), level: z.union([z.literal(2), z.literal(3)]), text: text(500) }),
  z.object({ id: blockId, type: z.literal("quote"), text: text(5000), cite: text(300).optional() }),
  z.object({
    id: blockId,
    type: z.literal("list"),
    ordered: z.boolean(),
    items: z.array(text(2000)).max(200),
  }),
  z.object({
    id: blockId,
    type: z.literal("image"),
    imageId: z.uuid("Pick an image from the media library"),
    caption: text(1000).optional(),
    alt: text(500).optional(),
  }),
  z.object({ id: blockId, type: z.literal("embed"), url: z.url().max(1000), caption: text(1000).optional() }),
  z.object({ id: blockId, type: z.literal("divider") }),
]);

export const legacyBodySchema = z.array(contentBlockSchema).max(500);

export type ContentBlock = z.infer<typeof contentBlockSchema>;
