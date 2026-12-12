import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const destination=path.resolve(root,'github-upload');
if(path.dirname(destination)!==root||path.basename(destination)!=='github-upload')throw new Error('Unsafe package directory');
await fs.rm(destination,{recursive:true,force:true});await fs.mkdir(destination,{recursive:true});
const generated=JSON.parse(await fs.readFile(path.join(root,'.generated.json'),'utf8'));
const files=[...generated,'.generated.json','.gitignore','package.json','package-lock.json','site.config.json','style.css','site.js','favicon.svg','README.md'];
for(const file of files){await fs.mkdir(path.dirname(path.join(destination,file)),{recursive:true});await fs.copyFile(path.join(root,file),path.join(destination,file));}
for(const directory of ['.github','assets','content','templates','scripts','tests'])await fs.cp(path.join(root,directory),path.join(destination,directory),{recursive:true});
console.log('Ready to upload: github-upload/ (upload its contents, not the outer folder).');
