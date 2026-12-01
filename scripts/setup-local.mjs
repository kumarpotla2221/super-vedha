import fs from 'node:fs/promises';import os from 'node:os';import {randomBytes} from 'node:crypto';
async function exists(file){try{await fs.access(file);return true;}catch{return false;}}
if(!await exists('backend/.env')){const example=await fs.readFile('backend/.env.example','utf8');await fs.writeFile('backend/.env',example.replace('BACKEND_ACCESS_TOKEN=','BACKEND_ACCESS_TOKEN='+randomBytes(32).toString('hex')));console.log('Created backend/.env with a private device-pairing token. Add GEMINI_API_KEY in your editor.');}
const interfaces=Object.entries(os.networkInterfaces()).sort(([a],[b])=>Number(/wi-fi|wlan/i.test(b))-Number(/wi-fi|wlan/i.test(a)));
const ipv4=interfaces.flatMap(([,values])=>values??[]).find(v=>v.family==='IPv4'&&!v.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(v.address))?.address??'localhost';
if(!await exists('mobile/.env'))await fs.writeFile('mobile/.env','EXPO_PUBLIC_BACKEND_URL=http://'+ipv4+':8787\n');
console.log('Suggested local backend: http://'+ipv4+':8787');console.log('No existing environment files were overwritten. Pair through Profile → Connection settings.');
