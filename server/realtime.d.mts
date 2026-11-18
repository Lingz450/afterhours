import type { Server as HttpServer } from "node:http";
import type { Http2SecureServer } from "node:http2";
import type { Server, ServerOptions } from "socket.io";
export function attachRealtime(
  httpServer: HttpServer | Http2SecureServer,
  options?: Partial<ServerOptions>,
): Server;
