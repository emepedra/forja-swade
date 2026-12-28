// Somente para o Auth Emulator: JWT sem assinatura real não funciona no Firebase de produção.
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function customToken(uid,claim=true){const n=Math.floor(Date.now()/1000);return b64({alg:'none',typ:'JWT'})+'.'+b64({iss:'fake@demo-forja-naval.iam.gserviceaccount.com',sub:'fake@demo-forja-naval.iam.gserviceaccount.com',aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',iat:n,exp:n+3600,uid,claims:{mesaPirataLink:claim}})+'.fixture'}
module.exports={customToken};
