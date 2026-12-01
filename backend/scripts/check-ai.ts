import 'dotenv/config';
import {GoogleGenAI,Modality} from '@google/genai';
async function main(){
 const key=process.env.GEMINI_API_KEY;
 if(!key)throw new Error('Add GEMINI_API_KEY to backend/.env before running the provider check.');
 const ai=new GoogleGenAI({apiKey:key,httpOptions:{apiVersion:process.env.GEMINI_API_VERSION??'v1beta',timeout:20000}});
 const textModel=process.env.GEMINI_TEXT_MODEL??'gemini-3.5-flash-lite',liveModel=process.env.GEMINI_LIVE_MODEL??'gemini-3.8-live';
 await ai.models.generateContent({model:textModel,contents:'Reply only with OK.',config:{maxOutputTokens:32}});
 console.log('Text model request succeeded: '+textModel);
 await ai.authTokens.create({config:{uses:1,newSessionExpireTime:new Date(Date.now()+60000).toISOString(),expireTime:new Date(Date.now()+300000).toISOString(),liveConnectConstraints:{model:liveModel,config:{responseModalities:[Modality.AUDIO]}}}});
 console.log('Live credential creation succeeded: '+liveModel+'. Native device audio still needs a phone test.');
}
main().catch(error=>{const message=String(error.message??'AI provider check failed.').replaceAll(process.env.GEMINI_API_KEY??'__no_key__','[redacted]');console.error(message.slice(0,600));process.exitCode=1;});
