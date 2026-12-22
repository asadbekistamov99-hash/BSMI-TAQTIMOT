import {build} from 'esbuild';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {styles,javascript} from '../pilot/assets.ts';
const output='build/portable';
const result=await build({
  entryPoints:['pilot/server.ts'],outfile:output+'/bsmi-pilot.cjs',platform:'node',
  format:'cjs',target:'node22',bundle:true,metafile:true,
  plugins:[{name:'inline-pilot',setup(builder){
    builder.onLoad({filter:/pilot[/\\]assets\.ts$/},()=>({
      contents:'export const styles='+JSON.stringify(styles)+',javascript='+JSON.stringify(javascript)
    }));
  }}]
});
const packages=new Set(['react','react-dom','react-router','react-router-dom','scheduler','tailwindcss']);
for(const file of Object.keys(result.metafile.inputs)){
  const dir=file.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1];
  if(dir) packages.add(dir);
}
const licenses=[];
for(const name of packages){
  const path=['LICENSE','LICENSE.md','LICENSE.txt','LICENSE-MIT','License'].map(f=>'node_modules/'+name+'/'+f).find(existsSync);
  if(path) licenses.push(name+'\n'+readFileSync(path,'utf8'));
}
writeFileSync(output+'/LICENSES.txt',licenses.join('\n\n'));
