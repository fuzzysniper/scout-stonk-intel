import {need} from './crypto.mjs';
/** Adapter to #327's existing createOwnerIssuer().session(), not a new login/signing system. */
export function ownerBoundary(issuer,pins,clock=Date.now){
 need(issuer&&typeof issuer.session==='function'&&pins&&typeof pins.origin==='string');
 const contexts=new WeakMap();
 return Object.freeze({async verify(request){try{
  const u=new URL(request.url);if(u.origin!==pins.origin||u.search||u.hash||request.headers.get('sec-fetch-site')!=='same-origin'||request.headers.has('authorization')||['x-owner-id','x-owner-subject','x-owner-email','purpose','sec-purpose'].some(h=>request.headers.has(h)))return null;
  if((request.method!=='GET'||request.headers.has('origin'))&&request.headers.get('origin')!==pins.origin)return null;
  const s=await issuer.session(request),t=clock();
  if(!s||request.signal.aborted||s.ownerSubject!==pins.ownerSubject||s.journalOwnerId!==pins.journalOwnerId||s.issuer!==pins.issuer||s.audience!==pins.origin||typeof s.sessionId!=='string'||!/^[A-Za-z0-9_-]{16,128}$/.test(s.sessionId)||!Number.isSafeInteger(s.authenticatedAt)||s.authenticatedAt>t||!Number.isSafeInteger(s.expiresAt)||s.expiresAt<=t||s.expiresAt-s.authenticatedAt>900000)return null;
  const cap=Object.freeze({});contexts.set(cap,{request,subject:s.journalOwnerId,session:s.sessionId,expires:s.expiresAt});return cap;
 }catch{return null;}},inspect(cap,request){const c=cap&&contexts.get(cap);return c&&c.request===request&&c.expires>clock()?c:null;}});
}
