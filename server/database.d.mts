import type { IncomingMessage, ServerResponse } from "node:http";
export function createApiRouter(): (
  req: IncomingMessage,
  res: ServerResponse,
  next: (error?: unknown) => void,
) => void;
