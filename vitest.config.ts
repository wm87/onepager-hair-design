import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    // Die Gegenprobe rechnet Monate voller Termine nach; auf ausgelasteten Rechnern dauert das.
    testTimeout: 30_000,
  },
});
