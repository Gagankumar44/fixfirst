import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@shared": path.resolve(__dirname, "shared"),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "server",
          environment: "node",
          include: ["server/test/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "client",
          environment: "jsdom",
          environmentOptions: {
            jsdom: {
              url: "http://localhost:5173/",
            },
          },
          setupFiles: ["client/test/setup.ts"],
          include: ["client/test/**/*.test.{ts,tsx}"],
        },
      },
    ],
  },
});
