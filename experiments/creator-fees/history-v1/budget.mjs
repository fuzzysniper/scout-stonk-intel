import {LIMITS} from './acquire.mjs';
export class ReadBudget {
 constructor(clock=()=>Date.now()){this.clock=clock;this.started=clock();this.calls=0;this.bytes=0;this.active=false;this.last=-Infinity;}
 reserve(){
  if(this.active)throw Error('Concurrent read denied');
  if(this.calls>=LIMITS.maxCalls||this.clock()-this.started>=LIMITS.maxMillis)throw Error('Read budget exhausted');
  this.calls++;this.active=true;const delay=Math.max(0,LIMITS.minInterval-(this.clock()-this.last));this.last=this.clock()+delay;return delay;
 }
 addBytes(n){this.bytes+=n;if(this.bytes>LIMITS.maxBytes)throw Error('Response byte cap exceeded');}
 finish(){this.active=false;}
 checkTime(){if(this.clock()-this.started>=LIMITS.maxMillis)throw Error('Wall-clock cap exceeded');}
}
// Preserve unsafe integral JSON tokens as decimal strings before JSON.parse; no numeric rounding.
export function parseLossless(text){
 let output='',i=0,inString=false,escaped=false;
 while(i<text.length){
  const c=text[i];
  if(inString){output+=c;i++;if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')inString=false;continue;}
  if(c==='"'){inString=true;output+=c;i++;continue;}
  if(c==='-'||/\d/.test(c)){
   const match=text.slice(i).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);if(!match)throw Error('Invalid JSON number');
   const value=match[0];
   output+=/^-?\d+$/.test(value)&&!Number.isSafeInteger(Number(value))?JSON.stringify(value):value;
   i+=value.length;continue;
  }
  output+=c;i++;
 }
 return JSON.parse(output);
}
