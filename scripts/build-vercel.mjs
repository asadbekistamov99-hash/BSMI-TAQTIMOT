import {randomBytes} from 'node:crypto';
import {build} from 'esbuild';
await build({
  entryPoints:['server/vercel.ts'],
  outfile:'build/vercel.cjs',
  bundle:true,
  platform:'node',
  format:'cjs',
  target:'node22',
  external:['vite'],
  // Generate once per private function bundle, never in the public Vite build.
  // Every cold start of this deployment must use the same session key.
  define:{__BSMI_DEPLOYMENT_KEY__:JSON.stringify(randomBytes(32).toString('base64url')),
    'process.env.NODE_ENV':'"production"','process.env.VERCEL':'"1"'}
});
