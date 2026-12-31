import { defineConfig } from 'vitest/config';

// Runs the starter data generator (not a test): npm run starter -- <user-data.json>
export default defineConfig({ test: { include: ['dev/starter/*.ts'] } });
