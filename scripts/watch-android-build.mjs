import {fileURLToPath} from 'node:url';
import fs from 'node:fs/promises';import path from 'node:path';import {execFile} from 'node:child_process';import {promisify} from 'node:util';import {createHash} from 'node:crypto';
const exec=promisify(execFile),root=path.resolve(fileURLToPath(new URL('..',import.meta.url))),id=process.argv[2]??'0d27590e-6c24-46f0-995a-8f5460e48405';
if(!/^[0-9a-f-]{36}$/.test(id))throw new Error('Provide an EAS build UUID.');
let cli;for(const entry of await fs.readdir(path.join(root,'.npm-cache/_npx'),{withFileTypes:true})){if(!entry.isDirectory())continue;const candidate=path.join(root,'.npm-cache/_npx',entry.name,'node_modules/eas-cli/bin/run');try{await fs.access(candidate);cli=candidate;break;}catch{}}
if(!cli)throw new Error('Run npx.cmd eas-cli@latest whoami once with the project npm cache first.');
await fs.mkdir(path.join(root,'output'),{recursive:true});await fs.mkdir(path.join(root,'artifacts'),{recursive:true});
while(true){
 try{
  const {stdout}=await exec(process.execPath,[cli,'build:view',id,'--json'],{cwd:path.join(root,'mobile'),env:{...process.env,EAS_NO_VCS:'1',EAS_PROJECT_ROOT:root},windowsHide:true,maxBuffer:2_000_000});
  const start=stdout.search(/\{\s*"id"\s*:/);if(start<0)throw new Error('Build metadata was unavailable.');const metadata=JSON.parse(stdout.slice(start));
  await fs.writeFile(path.join(root,'artifacts/android-build.json'),JSON.stringify(metadata,null,2));
  console.log(new Date().toISOString()+' Android build: '+metadata.status);
  if(metadata.status==='FINISHED'){
   const url=metadata.artifacts?.applicationArchiveUrl??metadata.artifacts?.buildUrl;if(!url)throw new Error('No APK archive URL was returned.');
   const response=await fetch(url);if(!response.ok)throw new Error('APK download failed with '+response.status);
   const bytes=Buffer.from(await response.arrayBuffer());if(bytes[0]!==80||bytes[1]!==75)throw new Error('Downloaded file is not an APK archive.');
   const file=path.join(root,'output/Super-Vedha.apk');await fs.writeFile(file,bytes);const sha256=createHash('sha256').update(bytes).digest('hex');
   await fs.writeFile(path.join(root,'output/android-build.json'),JSON.stringify({id,status:metadata.status,file:'Super-Vedha.apk',bytes:bytes.length,sha256,buildUrl:'https://expo.dev/accounts/kumarpotla/projects/super-vedha/builds/'+id},null,2));
   console.log('APK ready: '+file+' ('+bytes.length+' bytes), SHA-256 '+sha256);break;
  }
  if(['ERRORED','CANCELED'].includes(metadata.status)){console.error('Build ended: '+JSON.stringify(metadata.error??metadata.status));process.exitCode=1;break;}
 }catch(error){console.log('Build status retry: '+String(error.message).slice(0,300));}
 await new Promise(resolve=>setTimeout(resolve,40000));
}
