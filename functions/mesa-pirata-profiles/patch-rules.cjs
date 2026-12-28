'use strict';
const fs=require('fs'),f='naval/database.rules.json',d=JSON.parse(fs.readFileSync(f)),n=d.rules.forjaNaval;
const reader="auth != null && auth.uid === '__mesa_pirata_link_issuer' && auth.token.firebase.sign_in_provider === 'custom' && auth.token.mesaPirataIssuer === true && auth.token.mesaPirataLink !== true && auth.token.mesaPirataProfileWriter !== true";
const writer="auth != null && auth.uid === '__mesa_pirata_profile_writer' && auth.token.firebase.sign_in_provider === 'custom' && auth.token.mesaPirataProfileWriter === true && auth.token.mesaPirataLink !== true && auth.token.mesaPirataIssuer !== true";
const prefix="$uid.matches(/^mp-link-[a-f0-9]{32}$/)";
const account="root.child('forjaNaval/profileAuth/records').child($uid)";
const dir="root.child('forjaNaval/profileAuth/directory').child($uid)";
const exactNew="newData.exists() && newData.child('role').val() === 'player' && newData.child('email').val() === '' && newData.child('name').val() === "+dir+".child('name').val()";
const create="!data.exists() && ("+exactNew+") && "+account+".child('uid').val() === $uid && "+account+".child('role').val() === 'player' && "+account+".child('active').val() === false && "+account+".child('pendingGrant').val() === true";
const rename="data.exists() && data.child('role').val() === 'player' && data.child('email').val() === '' && ("+exactNew+") && "+account+".child('active').val() === true";
const grantWrite="("+writer+") && "+prefix+" && (("+create+") || ("+rename+"))";
const a=n.access['$uid'];
a['.read']='('+a['.read']+') || (('+reader+' || '+writer+') && '+prefix+')';
a['.write']='('+a['.write']+') || ('+grantWrite+')';
a['.validate']='('+a['.validate']+') || (('+grantWrite+') && newData.hasChildren(["name","email","role"]))';
n.ownerLinkUid['.read']=reader;
n.profileMasterPassword={'.read':'('+reader+') || ('+writer+')','.write':'('+writer+') && data.exists() && newData.exists() && newData.isString() && newData.val().matches(/^scrypt[$]v1[$][A-Za-z0-9_-]{22}[$][A-Za-z0-9_-]{43}$/)','.validate':'newData.isString() && newData.val().matches(/^scrypt[$]v1[$][A-Za-z0-9_-]{22}[$][A-Za-z0-9_-]{43}$/)'};
n.profileAuth={
 '.read':writer,'.write':writer,
 directory:{'.read':reader,'$uid':{
  '.validate':prefix+" && newData.hasChildren(['name','active'])",
  name:{'.validate':"newData.isString() && newData.val().length >= 1 && newData.val().length <= 120"},
  active:{'.validate':"newData.isBoolean()"},
  '$other':{'.validate':false}
 }},
 records:{'$uid':{
  '.read':'('+reader+') && '+prefix,
  '.validate':prefix+" && newData.hasChildren(['uid','role','active'])",
  uid:{'.validate':"newData.val() === $uid"},
  role:{'.validate':"newData.val() === 'player'"},
  active:{'.validate':"newData.isBoolean()"},
  pendingGrant:{'.validate':"newData.val() === true"},
  passwordHash:{'.validate':"newData.isString() && newData.val().length <= 110"},
  '$other':{'.validate':false}
 }},
 names:{'$key':{'.validate':"$key.matches(/^[a-f0-9]{64}$/) && newData.isString() && newData.val().matches(/^mp-link-[a-f0-9]{32}$/)"}},
 '$other':{'.validate':false}
};
fs.writeFileSync(f,JSON.stringify(d,null,2)+'\n');
