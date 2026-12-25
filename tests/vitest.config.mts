import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Server files import these; outside Next.js they need stand-ins.
export default defineConfig({
  // Closing a week judges every member, so files must not run at the same time.
  test: { fileParallelism: false },
  resolve: {
    alias: [
      { find: "server-only", replacement: at("./empty.ts") },
      { find: /^@\//, replacement: at("../") },
    ],
  },
});
