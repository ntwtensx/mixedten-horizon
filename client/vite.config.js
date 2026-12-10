import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function resolveCommitHash() {
  const envHash =
    process.env.RENDER_GIT_COMMIT ||
    process.env.GIT_COMMIT ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    '';
  if (envHash) return envHash.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
      .slice(0, 7);
  } catch {
    return 'local';
  }
}

function createVersionPlugin(buildInfo) {
  return {
    name: 'emit-version-json',
    writeBundle(options) {
      const outDir = options?.dir || path.resolve(process.cwd(), 'dist');
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(
        path.join(outDir, 'version.json'),
        JSON.stringify(buildInfo, null, 2),
        'utf8'
      );
    }
  };
}

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';
  const commit = resolveCommitHash();
  const builtAt = new Date().toISOString();
  const buildId = isBuild ? `${commit}-${Date.now().toString(36)}` : 'dev-local';
  const buildInfo = { buildId, commit, builtAt };

  return {
    plugins: [react(), ...(isBuild ? [createVersionPlugin(buildInfo)] : [])],
    define: {
      __APP_BUILD_ID__: JSON.stringify(buildId),
      __APP_COMMIT__: JSON.stringify(commit),
      __APP_BUILT_AT__: JSON.stringify(builtAt)
    },
    server: {
      port: 5173,
      proxy: {
        '/api': 'http://localhost:3001',
        '/health': 'http://localhost:3001',
        '/socket.io': {
          target: 'http://localhost:3001',
          ws: true
        }
      }
    }
  };
});
