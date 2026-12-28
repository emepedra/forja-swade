'use strict';
// Operator-only: preserves UID, creates random private master password once. Never called by function.
const fs=require('node:fs'),{randomBytes}=require('node:crypto'),C=require('./contract.cjs');
async function main(){
 const args=process.argv.slice(2);
 if(args.length!==3||args[0]!=='--apply'||args[1]!=='--out'||!process.env.MP_DATABASE_URL||!C.ownerUid(process.env.MP_EXPECTED_OWNER_UID))throw Error('Not applied');
 const fd=fs.openSync(args[2],'wx',0o600);let committed=false;
 try{
  const {initializeApp,applicationDefault}=require('firebase-admin/app'),{getDatabase}=require('firebase-admin/database');
  const app=initializeApp({credential:applicationDefault(),databaseURL:process.env.MP_DATABASE_URL},'operator-master-password');
  const ref=getDatabase(app).ref('forjaNaval');
  const password=randomBytes(24).toString('base64url'),hash=await C.hashPassword(password);
  const tx=await ref.transaction(root=>{
   if(!root||root.ownerLinkUid!==process.env.MP_EXPECTED_OWNER_UID||root.profileMasterPassword!=null)return;
   return {...root,profileMasterPassword:hash};
  },undefined,false);
  if(!tx.committed)throw Error('Owner differed or password already configured');
  committed=true;fs.writeFileSync(fd,password+'\n','utf8');fs.fsyncSync(fd);
  process.stdout.write('Master password created in private file; owner unchanged.\n');
 }catch{
  process.stderr.write(committed?'Hash committed but private output failed; reconcile before retrying.\n':'No master password provisioning confirmed; verify state before retrying.\n');process.exitCode=1;
 }finally{fs.closeSync(fd)}
}
main().catch(()=>{process.stderr.write('Not applied; invalid configuration or private output file not openable.\n');process.exitCode=1});
