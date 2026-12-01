import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
// Compile the backend and shared contracts into a self-contained JS source tree.
// Third-party dependencies remain standard Node dependencies from npm ci.
const output=path.resolve('dist');
async function emit(source,destination){
 let text=await fs.readFile(source,'utf8');
 let shared=path.relative(path.dirname(destination),path.join(output,'shared/index.js')).replaceAll('\\','/');
 if(!shared.startsWith('.'))shared='./'+shared;
 text=text.replace(/(from\s+['"])@vedha\/shared(['"])/g,'$1'+shared+'$2');
 const result=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,sourceMap:true,inlineSources:true},fileName:source});
 await fs.mkdir(path.dirname(destination),{recursive:true});
 await fs.writeFile(destination,result.outputText);
 if(result.sourceMapText)await fs.writeFile(destination+'.map',result.sourceMapText);
}
async function visit(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){const source=path.join(dir,entry.name);if(entry.isDirectory())await visit(source);else if(entry.name.endsWith('.ts'))await emit(source,path.join(output,'src',path.relative('src',source).replace(/\.ts$/,'.js')));}}
await visit('src');await emit('../shared/src/index.ts',path.join(output,'shared/index.js'));console.log('Backend compiled to backend/dist/src/server.js');
