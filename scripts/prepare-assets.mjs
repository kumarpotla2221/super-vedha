import fs from 'node:fs/promises';import path from 'node:path';import sharp from 'sharp';
const dir=path.resolve('mobile/assets');await fs.mkdir(dir,{recursive:true});
const mark='<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg"><rect width="1024" height="1024" rx="220" fill="#F9F8F4"/><path d="M240 280 L457 727 Q477 773 502 724 L710 280" stroke="#4338CA" stroke-width="88" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M699 461v155m119-245v335" stroke="#4338CA" stroke-width="48" stroke-linecap="round"/></svg>';
await fs.writeFile(path.join(dir,'logo.svg'),mark);
await sharp(Buffer.from(mark)).png().toFile(path.join(dir,'icon.png'));
await sharp(Buffer.from(mark)).resize(256).png().toFile(path.join(dir,'splash-icon.png'));
await sharp(Buffer.from(mark)).resize(64).png().toFile(path.join(dir,'favicon.png'));
await sharp(path.join(dir,'vedha-source.png')).resize({width:800,withoutEnlargement:true}).jpeg({quality:88,mozjpeg:true}).toFile(path.join(dir,'vedha.jpg'));
const photos={office:'photo-1497366754035-f200968a6e72',restaurant:'photo-1517248135467-4c7edcad34c4',airport:'photo-1436491865332-7a61a109cc05',city:'photo-1449824913935-59a10b8d2000'};
for(const [name,id] of Object.entries(photos)){const destination=path.join(dir,name+'.jpg');try{await fs.access(destination);continue;}catch{}const r=await fetch('https://images.unsplash.com/'+id+'?w=800&q=85&fit=crop');if(!r.ok)throw new Error('Could not download '+name);await sharp(Buffer.from(await r.arrayBuffer())).resize(800,540,{fit:'cover'}).jpeg({quality:83,mozjpeg:true}).toFile(destination);}
console.log('Prepared original icon, Vedha portrait, and four offline scenario photographs.');
