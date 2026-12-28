'use strict';
// Operator tool, never the public endpoint. Requires deliberate local invocation and approved credentials.
const fs=require('node:fs');
const {randomBytes}=require('node:crypto');
const C=require('./contract.cjs');
async function main(){
 const args=process.argv.slice(2);
 if(args.length!==3||args[0]!=='--apply'||args[1]!=='--out')throw Error('Not applied. Usage: node provision-owner.cjs --apply --out <new-private-file>');
 const file=args[2],base=process.env.MP_LINK_BASE||'https://mesa-pirata.web.app/';
 const url=new URL(base);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error('Invalid link base');
 if(!process.env.MP_DATABASE_URL)throw Error('MP_DATABASE_URL missing');
 // Reserve a new local file without overwriting anything. On Windows, restrict folder ACL first.
 const fd=fs.openSync(file,'wx',0o600);
 let minted=false;
 try{
  const {initializeApp,applicationDefault}=require('firebase-admin/app');
  const {getDatabase}=require('firebase-admin/database');
  const app=initializeApp({credential:applicationDefault(),databaseURL:process.env.MP_DATABASE_URL},'operator-provision-owner');
  const uid='mp-link-'+randomBytes(16).toString('hex');
  const inv=C.makeInvite({uid,role:'owner'});
  const ref=getDatabase(app).ref('forjaNaval');
  const tx=await ref.transaction(root=>{
   const state=root||{};
   if(typeof state!=='object'||state.ownerLinkUid||state.linkInvites?.[inv.digest]||state.access?.[uid])return;
   return {...state,ownerLinkUid:uid,linkInvites:{...(state.linkInvites||{}),[inv.digest]:inv.record}};
  },undefined,false);
  if(!tx.committed)throw Error('Owner already exists or state invalid');
  minted=true;
  url.hash='convite='+inv.secret;
  fs.writeFileSync(fd,url.href+'\n','utf8');fs.fsyncSync(fd);
  process.stdout.write('Owner link created in the configured private file. No secret printed.\n');
 }catch{
  // Don't output SDK errors or DB paths. A failed write after commit requires operator recovery.
  process.stderr.write(minted?'Provisioned but private file write failed; revoke this owner principal via authorized operator before retrying.\n':'No owner provisioning confirmed; confirm database state before retrying; empty output file may remain.\n');
  process.exitCode=1;
 }finally{fs.closeSync(fd)}
}
main().catch(()=>{process.stderr.write('Not applied: invalid parameters or private output file could not be opened.\n');process.exitCode=1});
