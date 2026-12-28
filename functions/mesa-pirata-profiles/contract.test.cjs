'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),C=require('./contract.cjs');
const uid='mp-link-'+'1'.repeat(32),owner='legacy-owner',other='mp-link-'+'2'.repeat(32);
const session=id=>({uid:id,mesaPirataLink:true,firebase:{sign_in_provider:'custom'}});
function store(){
 const rows={[uid]:{uid,role:'player',active:true}},grants={[uid]:{role:'player'}},names={},dir={},mint=[];let ownerHash=null;
 return {rows,grants,mint,dir,names,setMaster:h=>ownerHash=h,setMasterPasswordCAS:async(uid,old,next)=>{if(uid!==owner||old!==ownerHash)return false;ownerHash=next;return true},readOwner:async()=>owner,readMasterHash:async()=>ownerHash,readRecord:async id=>rows[id]&&{...rows[id]},readGrant:async id=>grants[id],sign:async(id,claims)=>{mint.push([id,claims]);return 'fake-'+id},
 createPlayerAtomic:async({uid:id,name,key})=>{if(names[key])return {existing:names[key]};names[key]=id;rows[id]={uid:id,role:'player',active:true};dir[id]={name,active:true};grants[id]={role:'player'};return {created:id}},
 setPasswordCAS:async(id,expected,next)=>{if(!rows[id]||(rows[id].passwordHash??null)!==expected)return false;rows[id].passwordHash=next;return true},
 renamePlayerAtomic:async(id,n)=>{if(!rows[id])return {};if(names[n.key]&&names[n.key]!==id)return {existing:names[n.key]};for(const k of Object.keys(names))if(names[k]===id)delete names[k];names[n.key]=id;dir[id]={name:n.name,active:true};return {renamed:true}}
 };
}
test('name canonicalization, accents and Mestre reserved',()=>{
 a.equal(C.nameInput('  João  Silva ').key,C.nameInput('JOAO SILVA').key);a.equal(C.nameInput(' MÉSＴRE '),null);a.equal(C.nameInput('Mestre'),null);a.equal(C.nameInput(''),null);a.equal(C.nameInput('a\u202Eb'),null);
});
test('scrypt salted and timing-safe, no plaintext, malformed hash denied',async()=>{
 const p='senha-ficticia';const h1=await C.hashPassword(p),h2=await C.hashPassword(p);
 a.notEqual(h1,h2);a.equal(h1.includes(p),false);a.equal(await C.verifyPassword(p,h1),true);a.equal(await C.verifyPassword('senha-incorreta',h1),false);a.equal(await C.verifyPassword(p,'broken'),false);
});
test('Mestre never accessible without existing password and current UID',async()=>{
 const s=store();a.equal((await C.login({perfil:'mestre'},s)).status,401);s.setMaster(await C.hashPassword('mestre-seguro'));
 a.deepEqual(await C.login({perfil:'mestre'},s),{status:401,error:'password_required'});a.equal((await C.login({perfil:'mestre',senha:'incorreta-senha'},s)).status,401);
 a.equal((await C.login({perfil:'mestre',senha:'mestre-seguro'},s)).status,200);a.deepEqual(s.mint,[[owner,{mesaPirataLink:true}]]);
});
test('open player uses immutable UID on every device, own export claim stays unchanged; revoked grant denies',async()=>{
 const s=store();for(let i=0;i<2;i++)a.equal((await C.login({perfil:uid},s)).token,'fake-'+uid);
 a.deepEqual(s.mint,[[uid,{mesaPirataLink:true}],[uid,{mesaPirataLink:true}]]);delete s.grants[uid];a.equal((await C.login({perfil:uid},s)).status,401);
});
test('public create one stable profile; name duplicate and reserved names do not mint another token',async()=>{
 const s=store(),rng=n=>Buffer.alloc(n,2);
 a.equal((await C.createPlayer({nome:'Mestre'},s,{rng})).status,400);
 const r=await C.createPlayer({nome:'João'},s,{rng});a.equal(r.status,201);
 const dup=await C.createPlayer({nome:'joao'},s,{rng:n=>Buffer.alloc(n,3)});a.deepEqual(dup,{status:409,error:'profile_exists',id:r.id});
 a.equal(s.mint.length,1);a.deepEqual(C.publicProfiles({...s.dir,private:{name:'hidden',passwordHash:'x',active:true}}),[{id:'mestre',name:'Mestre'},{id:r.id,name:'João'}]);
});
test('only own session can protect open profile; protected login requires password; changing requires previous password',async()=>{
 const s=store();a.equal((await C.protect({senha:'nova-senha'},session(other),s)).status,403);a.equal((await C.protect({senha:'nova-senha',perfil:other},session(uid),s)).status,400);
 a.equal((await C.protect({senha:'nova-senha'},session(uid),s)).status,200);a.equal((await C.login({perfil:uid},s)).error,'password_required');a.equal((await C.login({perfil:uid,senha:'incorreta'},s)).status,401);a.equal((await C.login({perfil:uid,senha:'nova-senha'},s)).status,200);
 a.equal((await C.protect({senha:'outra-senha'},session(uid),s)).status,401);
 a.equal((await C.protect({senha:'outra-senha',senhaAtual:'nova-senha'},session(uid),s)).status,200);
 a.equal((await C.login({perfil:uid,senha:'nova-senha'},s)).status,401);a.equal((await C.login({perfil:uid,senha:'outra-senha'},s)).status,200);
});
test('only current master can rename/reset player; UID unchanged and no hidden fields in list',async()=>{
 const s=store();await C.protect({senha:'senha-pessoal'},session(uid),s);
 a.equal((await C.rename({perfil:uid,nome:'Novo'},session(uid),s)).status,403);a.equal((await C.resetPassword({perfil:uid},session(uid),s)).status,403);
 a.equal((await C.rename({perfil:uid,nome:'Novo'},session(owner),s)).status,200);
 a.deepEqual(C.publicProfiles(s.dir),[{id:'mestre',name:'Mestre'},{id:uid,name:'Novo'}]);
 a.equal((await C.resetPassword({perfil:uid},session(owner),s)).status,200);a.equal((await C.login({perfil:uid},s)).token,'fake-'+uid);
});

test('Mestre password changed by current owner only, old login denied, concurrent CAS wins once',async()=>{
 const s=store();await s.setMaster(await C.hashPassword('ficticio-antigo'));
 const body={senha:'ficticio-novo',senhaAtual:'ficticio-antigo'};
 a.equal((await C.alterMasterPassword(body,session(uid),s)).status,403);
 a.equal((await C.alterMasterPassword(body,{...session(owner),mesaPirataLink:false},s)).status,403);
 a.equal((await C.alterMasterPassword({senha:'ficticio-novo'},session(owner),s)).status,400);
 a.equal((await C.alterMasterPassword({...body,senhaAtual:'ficticio-incorreto'},session(owner),s)).status,401);
 const result=await Promise.all([C.alterMasterPassword(body,session(owner),s),C.alterMasterPassword({...body,senha:'ficticio-outro'},session(owner),s)]);
 a.equal(result.filter(x=>x.status===200).length,1);
 a.equal((await C.login({perfil:'mestre',senha:'ficticio-antigo'},s)).status,401);
 const winning=result[0].status===200?body.senha:'ficticio-outro';
 a.equal((await C.login({perfil:'mestre',senha:winning},s)).status,200);
});
