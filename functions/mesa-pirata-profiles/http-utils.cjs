'use strict';
const {createHash}=require('node:crypto');
const hash=x=>createHash('sha256').update(x).digest('hex');
function createThrottle({perSource=8,globalLimit=50,windowMs=60000,maxSources=512,now=Date.now}={}){
 let start=now(),total=0;const m=new Map();
 return source=>{const t=now();if(t-start>=windowMs||t<start){start=t;total=0;m.clear()}if(total>=globalLimit)return false;total++;const k=hash(String(source||'unknown').slice(0,128));if(!m.has(k)&&m.size>=maxSources)return false;const n=(m.get(k)||0)+1;m.set(k,n);return n<=perSource}
}
const originSet=values=>new Set(values.filter(v=>{try{const u=new URL(v);return u.origin===v&&(u.protocol==='https:'||((u.hostname==='localhost'||u.hostname==='127.0.0.1')&&u.protocol==='http:'))}catch{return false}}));
module.exports={createThrottle,originSet};
