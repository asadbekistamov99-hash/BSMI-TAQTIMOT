import {build} from 'esbuild';
await build({
  entryPoints:['server/vercel.ts'],
  outfile:'build/vercel.cjs',
  bundle:true,
  platform:'node',
  format:'cjs',
  target:'node22',
  external:['vite'],
  define:{'process.env.NODE_ENV':'"production"','process.env.VERCEL':'"1"'}
});
