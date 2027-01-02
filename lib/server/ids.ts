import { randomUUID } from "node:crypto";

/** Creates a prefixed domain id such as `cat-<uuid>`. */
export function createDomainId(prefix: string): string {
  const cleanPrefix = prefix.trim().replace(/-+$/g, "") || "id";
  return `${cleanPrefix}-${randomUUID()}`;
}
