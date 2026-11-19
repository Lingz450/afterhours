import { config } from "zod/v4/core";

// Configure before loading Neon Auth's schemas. Its default JIT capability
// probe attempts eval even when CSP blocks it and a fallback would work.
config({ jitless: true });
