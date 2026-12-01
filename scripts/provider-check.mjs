import fs from 'node:fs';import {parse} from 'dotenv';import {GoogleGenAI} from '@google/genai';
const env=parse(fs.readFileSync('backend/.env'));const key=env.GEMINI_API_KEY??'';
console.log('Local AI credential present: '+Boolean(key));
if(!key){console.log('Provider requests not run: configure a valid Gemini key.');process.exit(0);}
try{const ai=new GoogleGenAI({apiKey:key,httpOptions:{apiVersion:env.GEMINI_API_VERSION??'v1beta',timeout:20000}});await ai.models.generateContent({model:env.GEMINI_TEXT_MODEL??'gemini-3.5-flash-lite',contents:'Reply only with OK.',config:{maxOutputTokens:32}});console.log('PASS: real Gemini text request succeeded.');}catch(e){console.log('Provider check did not succeed. HTTP status: '+(e.status??'network/unavailable')+'. Credential contents are not logged.');}
