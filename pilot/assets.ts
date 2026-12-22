import {readFileSync,readdirSync} from 'node:fs';
import {build} from 'esbuild';
const css=readdirSync('dist/assets').find(f=>/^index-.*\.css$/.test(f));
if(!css) throw new Error('Avval npm run build buyrug‘ini bajaring.');
export const styles=readFileSync('dist/assets/'+css,'utf8');
const bundle=await build({entryPoints:['pilot/client.tsx'],write:false,bundle:true,minify:true,
  define:{'process.env.NODE_ENV':'"production"'}});
export const javascript=bundle.outputFiles[0].text;
