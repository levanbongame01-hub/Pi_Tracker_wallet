const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Content-Type": "application/json; charset=utf-8"
};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:corsHeaders});
const b64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
async function randomToken(bytes=32){const a=new Uint8Array(bytes);crypto.getRandomValues(a);return b64url(a);}
async function hash(s){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}
function cleanName(s){return typeof s==="string"?s.trim().slice(0,60):"";}
function cleanAddress(s){return typeof s==="string"?s.trim().slice(0,120):"";}
async function auth(req,env){const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");if(!token)return null;const tokenHash=await hash(token);return env.DB.prepare("SELECT d.vault_id,d.id AS device_id FROM devices d JOIN vaults v ON v.id=d.vault_id WHERE d.token_hash=? AND v.active=1").bind(tokenHash).first();}
async function handle(req,env){if(req.method==="OPTIONS")return new Response(null,{headers:corsHeaders});const url=new URL(req.url);const p=url.pathname.replace(/^\/api\/v1/,"");
 if(req.method==="POST"&&p==="/vaults"){const vaultId=crypto.randomUUID(),syncCode=await randomToken(32),deviceToken=await randomToken(32),now=new Date().toISOString();await env.DB.batch([env.DB.prepare("INSERT INTO vaults(id,sync_code_hash,created_at,active) VALUES(?,?,?,1)").bind(vaultId,await hash(syncCode),now),env.DB.prepare("INSERT INTO devices(id,vault_id,token_hash,created_at) VALUES(?,?,?,?)").bind(crypto.randomUUID(),vaultId,await hash(deviceToken),now)]);return json({vaultId,syncCode,deviceToken});}
 if(req.method==="POST"&&p==="/sessions"){const body=await req.json().catch(()=>({}));if(typeof body.syncCode!=="string"||body.syncCode.length<20)return json({error:"Mã đồng bộ không hợp lệ."},400);const vault=await env.DB.prepare("SELECT id FROM vaults WHERE sync_code_hash=? AND active=1").bind(await hash(body.syncCode.trim())).first();if(!vault)return json({error:"Không tìm thấy bộ dữ liệu hoặc mã đã bị đổi."},401);const deviceToken=await randomToken(32);await env.DB.prepare("INSERT INTO devices(id,vault_id,token_hash,created_at) VALUES(?,?,?,?)").bind(crypto.randomUUID(),vault.id,await hash(deviceToken),new Date().toISOString()).run();return json({vaultId:vault.id,deviceToken});}
 const session=await auth(req,env);if(!session)return json({error:"Phiên đồng bộ hết hiệu lực. Hãy nhập lại mã đồng bộ."},401);
 if(req.method==="GET"&&p==="/wallets"){const {results}=await env.DB.prepare("SELECT id,name,address,updated_at AS updatedAt FROM wallets WHERE vault_id=? ORDER BY name COLLATE NOCASE").bind(session.vault_id).all();return json({wallets:results});}
 if(req.method==="POST"&&p==="/wallets"){const w=await req.json().catch(()=>({}));const id=typeof w.id==="string"&&w.id.length<80?w.id:crypto.randomUUID(),name=cleanName(w.name),address=cleanAddress(w.address);if(!name||!address||address.length<20)return json({error:"Tên ví hoặc địa chỉ ví không hợp lệ."},400);const now=new Date().toISOString();await env.DB.prepare("INSERT INTO wallets(id,vault_id,name,address,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,address=excluded.address,updated_at=excluded.updated_at WHERE vault_id=excluded.vault_id").bind(id,session.vault_id,name,address,now).run();return json({ok:true});}
 if(req.method==="DELETE"&&p.startsWith("/wallets/")){const id=decodeURIComponent(p.slice("/wallets/".length));await env.DB.prepare("DELETE FROM wallets WHERE id=? AND vault_id=?").bind(id,session.vault_id).run();return json({ok:true});}
 if(req.method==="POST"&&p==="/vaults/rotate"){const syncCode=await randomToken(32),now=new Date().toISOString();await env.DB.batch([env.DB.prepare("UPDATE vaults SET sync_code_hash=? WHERE id=?").bind(await hash(syncCode),session.vault_id),env.DB.prepare("DELETE FROM devices WHERE vault_id=? AND id<>?").bind(session.vault_id,session.device_id)]);return json({syncCode});}
 return json({error:"Không tìm thấy API."},404);
}
export default {async fetch(req,env){try{const url=new URL(req.url);if(url.pathname.startsWith("/api/v1/"))return await handle(req,env);return env.ASSETS.fetch(req);}catch(e){return json({error:"Lỗi máy chủ. Vui lòng thử lại."},500);}}};
