import fs from 'node:fs/promises';import {parse} from 'dotenv';import {GoogleGenAI} from '@google/genai';import {GeminiProvider} from '../backend/dist/src/services/gemini.js';import {defaults} from '../backend/dist/shared/index.js';
const env=parse(await fs.readFile('backend/.env'));if(!env.GEMINI_API_KEY)throw new Error('Configure backend/.env first.');
const provider=new GeminiProvider({apiKey:env.GEMINI_API_KEY,textModel:env.GEMINI_TEXT_MODEL??'gemini-3.5-flash-lite',liveModel:env.GEMINI_LIVE_MODEL??'gemini-3.8-live',apiVersion:env.GEMINI_API_VERSION??'v1beta'});
const context={preferences:defaults,mode:'Guided Learning',topic:'Past-tense conversation practice',previousMistakes:[]};
const messages=[{role:'user',text:'Yesterday I go to office. I work on a website.'}];const results=[];let live;
async function check(name,fn){try{await fn();results.push({name,passed:true});console.log('PASS:',name);}catch(e){results.push({name,passed:false,status:e.status??null});const detail=String(e.message??'').replaceAll(env.GEMINI_API_KEY,'[redacted]').slice(0,400);console.log('FAIL:',name,'status',e.status??'unknown',detail);}}
await check('validated bilingual text feedback',async()=>{const r=await provider.chat({...context,messages});if(!r.reply||!r.correctedSentence)throw new Error('Expected a reply and a meaningful correction for the supplied test sentence.');});
await check('Telugu translation and teaching',async()=>{const r=await provider.translate('నేను ఈ రోజు ఆఫీసుకి కొంచెం ఆలస్యంగా వస్తాను.',context);if(!r.natural||!r.teluguExplanation)throw new Error('Missing bilingual translation fields.');});
await check('personalized lesson generation',async()=>{const r=await provider.lesson(context);if(!r.title||r.answer>=r.options.length)throw new Error('Invalid generated lesson.');});
await check('transcript session analysis',async()=>{const r=await provider.summary({...context,messages:[...messages,{role:'model',text:'Yesterday I went to the office. What did you work on?'},{role:'user',text:'I built the contact page and tested it on my phone.'}]});if(!r.nextLesson||!r.positives.length)throw new Error('Missing useful session feedback.');});
await check('short-lived constrained Live credential',async()=>{live=await provider.live(context);if(!live.token||!live.expiresAt)throw new Error('No scoped credential.');});
if(live)await check('real Live connection and streamed PCM reply',async()=>{
 const ai=new GoogleGenAI({apiKey:live.token,httpOptions:{apiVersion:live.apiVersion}});
 let resolve,reject,timer;const response=new Promise((ok,fail)=>{resolve=ok;reject=fail;});let audioBytes=0;
 const session=await ai.live.connect({model:live.model,config:live.setup,callbacks:{onmessage:message=>{for(const p of message.serverContent?.modelTurn?.parts??[])if(p.inlineData?.data)audioBytes+=Buffer.from(p.inlineData.data,'base64').length;if(message.serverContent?.turnComplete){if(audioBytes>0)resolve();else reject(new Error('No audio received.'));}},onerror:()=>reject(new Error('Live connection error.'))}});
 timer=setTimeout(()=>reject(new Error('Live reply timed out.')),25000);
 try{session.sendClientContent({turns:[{role:'user',parts:[{text:'Say a short hello and ask me one English practice question.'}]}],turnComplete:true});await response;}finally{clearTimeout(timer);session.close();}
});
await fs.writeFile('artifacts/provider-verification.json',JSON.stringify({checkedAt:new Date().toISOString(),textModel:env.GEMINI_TEXT_MODEL,liveModel:env.GEMINI_LIVE_MODEL,results},null,2));if(results.some(r=>!r.passed))process.exitCode=1;
