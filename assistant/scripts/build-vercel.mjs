import { build } from 'esbuild'
import { cp, mkdir, rm, writeFile } from 'node:fs/promises'

const output = '.vercel/output'
const functionDir = `${output}/functions/index.func`

await rm(output, { recursive: true, force: true })
await mkdir(functionDir, { recursive: true })

await build({
  entryPoints: ['src/vercel.ts'],
  outfile: `${functionDir}/api/index.mjs`,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
})

await cp('docs/rag', `${functionDir}/docs/rag`, { recursive: true })

await writeFile(
  `${functionDir}/.vc-config.json`,
  JSON.stringify(
    {
      runtime: 'nodejs24.x',
      handler: 'api/index.mjs',
      launcherType: 'Nodejs',
      shouldAddHelpers: false,
      maxDuration: 120,
    },
    null,
    2,
  ),
)

await writeFile(
  `${output}/config.json`,
  JSON.stringify(
    { version: 3, routes: [{ src: '/(.*)', dest: '/index' }] },
    null,
    2,
  ),
)
