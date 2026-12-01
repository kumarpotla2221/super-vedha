import fs from 'node:fs/promises';import {parse} from 'dotenv';import WebSocket from 'ws';import {GeminiProvider} from '../backend/dist/src/services/gemini.js';import {defaults} from '../backend/dist/shared/index.js';
const env=parse(await fs.readFile('backend/.env')),provider=new GeminiProvider({apiKey:env.GEMINI_API_KEY,textModel:env.GEMINI_TEXT_MODEL,liveModel:env.GEMINI_LIVE_MODEL,apiVersion:env.GEMINI_API_VERSION});
const credential=await provider.live({preferences:defaults,mode:'Free Talk',topic:'A short English conversation',previousMistakes:[]});
const socket=new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.'+credential.apiVersion+'.GenerativeService.BidiGenerateContentConstrained?access_token='+encodeURIComponent(credential.token));
let audioBytes=0,transcript='',timer;const {responseModalities,speechConfig,systemInstruction,...rest}=credential.setup;
try{await new Promise((resolve,reject)=>{
 timer=setTimeout(()=>reject(new Error('Client protocol audio test timed out.')),30000);
 socket.on('open',()=>socket.send(JSON.stringify({setup:{...rest,model:'models/'+credential.model,generationConfig:{responseModalities,speechConfig},systemInstruction:{parts:[{text:systemInstruction}]}}})));
 socket.on('message',async bytes=>{try{const data=JSON.parse(bytes.toString());if(data.error){reject(new Error('Live protocol returned status '+data.error.code));return;}
  if(data.setupComplete){const wav=await fs.readFile('artifacts/test-voice.wav');const pcm=wav.subarray(44);for(let i=0;i<pcm.length;i+=3200){if(socket.readyState!==WebSocket.OPEN)break;socket.send(JSON.stringify({realtimeInput:{audio:{data:pcm.subarray(i,i+3200).toString('base64'),mimeType:'audio/pcm;rate=16000'}}}));await new Promise(r=>setTimeout(r,100));}if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify({realtimeInput:{audioStreamEnd:true}}));}
  const content=data.serverContent;if(content?.inputTranscription?.text)transcript+=content.inputTranscription.text;
  for(const part of content?.modelTurn?.parts??[])if(part.inlineData?.data)audioBytes+=Buffer.from(part.inlineData.data,'base64').length;
  if(content?.turnComplete){if(audioBytes>0&&transcript.toLowerCase().includes('brooklyn'))resolve();else reject(new Error('Expected recognized fixture speech and PCM reply.'));}
 }catch(e){reject(e);}});
 socket.on('error',()=>reject(new Error('Live protocol connection failed.')));
 });
 console.log('PASS: Android client WebSocket setup, streamed PCM input, live transcription, and streamed PCM reply.');
 const file='artifacts/provider-verification.json',report=JSON.parse(await fs.readFile(file));report.results.push({name:'Android client protocol with streamed microphone-format PCM and transcription',passed:true});report.checkedAt=new Date().toISOString();await fs.writeFile(file,JSON.stringify(report,null,2));
}finally{clearTimeout(timer);socket.close();}
