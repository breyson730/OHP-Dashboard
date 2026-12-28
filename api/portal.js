
const crypto=require('crypto');
const zlib=require('zlib');
const dashboard=require('./dashboard-data');
const GUILD='1573774213909712980', ROLE='1573774214329139363';
const cookie='ohp_session', stateCookie='ohp_state';
function sign(obj){const v=Buffer.from(JSON.stringify(obj)).toString('base64url');return v+'.'+crypto.createHmac('sha256',process.env.SESSION_SECRET).update(v).digest('base64url');}
function verify(v){try{const [p,s]=v.split('.');const expected=sign(JSON.parse(Buffer.from(p,'base64url'))).split('.')[1];if(!crypto.timingSafeEqual(Buffer.from(s),Buffer.from(expected)))return null;const d=JSON.parse(Buffer.from(p,'base64url'));return d.exp>Date.now()?d:null;}catch{return null;}}
function cookies(req){return Object.fromEntries((req.headers.cookie||'').split('; ').map(x=>{let i=x.indexOf('=');return [x.slice(0,i),x.slice(i+1)]}));}
function set(res,k,v,max=3600){res.setHeader('Set-Cookie',`${k}=${v}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${max}`);}
function go(res,url){return res.redirect(303,url);}
function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function page(title,body){return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | OHP</title><style>body{background:#171b20;color:#f3f0e9;font:16px system-ui;margin:0}main{max-width:760px;margin:6vh auto;padding:24px}h1,h2{color:#e5bc6d}a{color:#e5bc6d}label{display:block;margin:16px 0}input,textarea{display:block;width:100%;box-sizing:border-box;padding:10px;background:#252b33;color:white;border:1px solid #555}button,.btn{display:inline-block;background:#e5bc6d;color:#171b20;padding:12px 20px;border:0;border-radius:5px;text-decoration:none;font-weight:bold;cursor:pointer}li{margin:12px 0}.note{color:#aab0b8}header{border-bottom:1px solid #444;padding-bottom:15px}</style></head><body><main><header>OKLAHOMA HIGHWAY PATROL</header>${body}</main></body></html>`;}
async function discord(url,opts={}){const r=await fetch(url,opts);if(!r.ok)throw new Error('Discord '+r.status);return r.json();}
async function role(id){try{const m=await discord(`https://discord.com/api/v10/guilds/${GUILD}/members/${id}`,{headers:{Authorization:'Bot '+process.env.DISCORD_BOT_TOKEN}});return m.roles.includes(ROLE);}catch(e){if(e.message==='Discord 404')return false;throw e;}}
function ready(){return ['DISCORD_CLIENT_ID','DISCORD_CLIENT_SECRET','DISCORD_BOT_TOKEN','SESSION_SECRET'].every(k=>process.env[k]) && (process.env.SESSION_SECRET||'').length>=32;}
async function db(path,opts={}){const base=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!base||!key)throw new Error('Application storage not configured');const r=await fetch(base.replace(/\/$/,'')+'/rest/v1/'+path,{...opts,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',...(opts.headers||{})}});if(!r.ok)throw new Error('Database '+r.status);if(r.status===204)return null;return r.json();}
function field(label,name){return `<label>${label}<textarea name="${name}" required maxlength="4000"></textarea></label>`;}
function applicantPage(user,existing,error=''){return page('Recruitment',`<h1>How to Become a Trooper</h1><p>Signed in as ${esc(user.name)} · <a href="/api/portal?path=logout">Sign out</a></p><p>Begin by completing the application below. Recruitment staff will review your answers. If selected, you may be contacted for an interview, training, and evaluation. These steps are proposed and may be changed by leadership.</p><ol><li>Submit your application.</li><li>Wait for application review.</li><li>Complete an interview if selected.</li><li>Complete training and evaluation if selected.</li><li>Receive department approval and the employee role.</li></ol>${existing?`<h2>Your application</h2><p>Status: ${esc(existing.status)}</p>`:`<h2>Trooper application</h2><p class="note">Draft questions; leadership can revise them later in the code.</p>${error?`<p>${esc(error)}</p>`:''}<form method="post" action="/api/portal?path=submit"><label>Discord username<input value="${esc(user.name)}" disabled></label><label>Roblox username<input name="roblox" required maxlength="100"></label>${field('Why do you want to join OHP?','why')}${field('Why should we select you?','select')}${field('Previous law enforcement experience','experience')}${field('How active can you be?','activity')}<button>Submit Application</button></form>`}`);}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 try{
 const path=req.query.path||'', jar=cookies(req);
 if (!ready()) {
  const keys = [
    'DISCORD_CLIENT_ID',
    'DISCORD_CLIENT_SECRET',
    'DISCORD_BOT_TOKEN',
    'SESSION_SECRET'
  ];

  const missing = keys.filter(
    key => !process.env[key]
  );

  console.error(
    'OHP setup check:',
    JSON.stringify({
      missing,
      sessionLengthOK:
        (process.env.SESSION_SECRET || '').length >= 32
    })
  );

  return res.status(503).send(
    page('Setup required',
      '<h1>Portal setup required</h1>' +
      '<p>Configuration check failed. Contact the administrator.</p>'
    )
  );
}
 const base='https://ohp-dashboard.vercel.app', callback=base+'/api/auth/callback/discord';
 if(path==='login'){const nonce=crypto.randomBytes(24).toString('hex');set(res,stateCookie,sign({nonce,exp:Date.now()+600000}),600);const q=new URLSearchParams({client_id:process.env.DISCORD_CLIENT_ID,redirect_uri:callback,response_type:'code',scope:'identify',state:nonce});return go(res,'https://discord.com/oauth2/authorize?'+q);}
 if(path==='callback'){const st=verify(jar[stateCookie]||'');if(!st||!req.query.state||!crypto.timingSafeEqual(Buffer.from(st.nonce),Buffer.from(String(req.query.state))))return res.status(400).send('Invalid login state.');set(res,stateCookie,'',0);const form=new URLSearchParams({client_id:process.env.DISCORD_CLIENT_ID,client_secret:process.env.DISCORD_CLIENT_SECRET,grant_type:'authorization_code',code:String(req.query.code||''),redirect_uri:callback});const token=await discord('https://discord.com/api/v10/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:form});const u=await discord('https://discord.com/api/v10/users/@me',{headers:{Authorization:'Bearer '+token.access_token}});set(res,cookie,sign({id:u.id,name:u.global_name||u.username,exp:Date.now()+86400000}),86400);return go(res,'/api/portal');}
 if(path==='logout'){set(res,cookie,'',0);return go(res,'/');}
 const user=verify(jar[cookie]||'');
 if(!user)return res.status(200).send(page('Employee Sign In','<h1>Personnel & Recruitment Portal</h1><p>Everyone must sign in with Discord to continue.</p><a class="btn" href="/api/auth/login">Sign in with Discord</a>'));
 const employee=await role(user.id);
 if(path==='dashboard'){if(!employee)return go(res,'/recruitment');return res.type('html').send(zlib.gunzipSync(Buffer.from(dashboard,'base64')).toString());}
 if(employee)return go(res,'/dashboard');
 if(path==='submit'){if(req.method!=='POST')return res.status(405).send('Method not allowed');const b=req.body||{};const fields=['roblox','why','select','experience','activity'];if(fields.some(k=>typeof b[k]!=='string'||!b[k].trim()||b[k].length>4000))return res.status(400).send(applicantPage(user,null,'Please complete all fields.'));const existing=await db('ohp_applications?discord_id=eq.'+encodeURIComponent(user.id)+'&select=status');if(existing.length)return go(res,'/recruitment');await db('ohp_applications',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({discord_id:user.id,discord_name:user.name,answers:Object.fromEntries(fields.map(k=>[k,b[k]]))})});return go(res,'/recruitment');}
 let existing=null;try{const rows=await db('ohp_applications?discord_id=eq.'+encodeURIComponent(user.id)+'&select=status');existing=rows[0]||null;}catch(e){return res.status(503).send(page('Recruitment','<h1>How to Become a Trooper</h1><p>1. Submit an application. 2. Wait for review. 3. Interview if selected. 4. Training and evaluation. 5. Department approval.</p><p>Applications are temporarily unavailable until storage is configured.</p><a href="/api/portal?path=logout">Sign out</a>'));}
 return res.send(applicantPage(user,existing));
 }catch(e){console.error(e.message);return res.status(503).send(page('Service unavailable','<h1>Service temporarily unavailable</h1><p>Please try again later or contact department leadership.</p>'));}
};
