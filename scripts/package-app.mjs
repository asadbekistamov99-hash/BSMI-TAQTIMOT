import {build} from 'esbuild';
import {cpSync,copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const out=process.argv[2];
if(!out || existsSync(out)) throw new Error('Provide a new output directory');
if(!existsSync('dist/index.html')) throw new Error('Run npm run build first');
mkdirSync(out,{recursive:true});
const result=await build({
  entryPoints:['server.ts'],outfile:join(out,'server.cjs'),format:'cjs',platform:'node',
  bundle:true,external:['vite'],metafile:true,target:'node24',
  banner:{js:"process.env.NODE_ENV='production';process.chdir(__dirname);"},
  define:{"process.env.NODE_ENV":'"production"'},
  plugins:[{name:'loopback',setup(api){
    api.onLoad({filter:/[/\\]server\.ts$/},({path})=>{
      if(path!==join(process.cwd(),'server.ts')) return;
      const source=readFileSync(path,'utf8');
      if(!source.includes("listen(PORT, '0.0.0.0'")) throw new Error('Check listener configuration');
      return {contents:source.replaceAll("listen(PORT, '0.0.0.0'","listen(PORT, '127.0.0.1'"),loader:'ts'};
    });
  }}]
});
cpSync('dist',join(out,'dist'),{recursive:true});
for(const file of ['firebase-applet-config.json','firestore.rules','firestore.indexes.json','storage.rules'])
  copyFileSync(file,join(out,file));
copyFileSync('docs/BSMI-APP-UZ.md',join(out,'START-UZ.md'));
const licenses=[];
const packages=new Set(Object.keys(result.metafile.inputs).map(file=>file.match(/^(node_modules\/(?:@[^/]+\/)?[^/]+)/)?.[1]).filter(Boolean));
for(const name of Object.keys(JSON.parse(readFileSync('package.json','utf8')).dependencies)) packages.add('node_modules/'+name);
for(const dir of packages){
  const file=['LICENSE','LICENSE.md','LICENSE.txt','LICENSE-MIT','License','LICENSE-MIT.txt'].map(f=>join(dir,f)).find(existsSync);
  if(file) licenses.push(dir+'\n'+readFileSync(file,'utf8'));
}
writeFileSync(join(out,'LICENSES.txt'),licenses.join('\n\n'));
console.log(out);
