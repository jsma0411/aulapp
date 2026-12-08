const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('./vendor/bcryptjs');

const ROOT = __dirname;
if(require('node:fs').existsSync(require('node:path').join(ROOT,'.env')))process.loadEnvFile(require('node:path').join(ROOT,'.env'));
const DIST = path.join(ROOT, 'dist');
const DATA = process.env.AULA_DATA_DIR ? path.resolve(process.env.AULA_DATA_DIR) : path.join(ROOT, 'data');
const PORT = Number(process.env.PORT || 4173);
const IS_PROD = process.env.NODE_ENV === 'production';
const HOST=process.env.HOST||'127.0.0.1';
const GATE=process.env.DEMO_ACCESS_PASSWORD||'';
if(IS_PROD)throw Error('Esta versión es académica. No está habilitada para producción comercial.');
if(!['127.0.0.1','localhost','::1'].includes(HOST)&&(!GATE||GATE.length<16||!String(process.env.PUBLIC_URL||'').startsWith('https://')))throw Error('Para una demo remota, configura DEMO_ACCESS_PASSWORD (mínimo 16 caracteres) y PUBLIC_URL HTTPS.');
fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'aulapp.sqlite'));
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS institutions(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, plan TEXT NOT NULL DEFAULT 'basico', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('alumno','instructor','admin_institucion','admin_plataforma')), institution_id INTEGER REFERENCES institutions(id), privacy_accepted_at TEXT NOT NULL, email_verified_at TEXT, failed_attempts INTEGER NOT NULL DEFAULT 0, locked_until INTEGER, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS email_verifications(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL, used_at INTEGER);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS courses(id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, level TEXT NOT NULL, instructor TEXT NOT NULL, rating REAL NOT NULL, students INTEGER NOT NULL, price TEXT NOT NULL, icon TEXT NOT NULL, cover TEXT NOT NULL, description TEXT NOT NULL, is_published INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS enrollments(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, course_id TEXT NOT NULL REFERENCES courses(id), created_at TEXT NOT NULL, UNIQUE(user_id,course_id));
CREATE TABLE IF NOT EXISTS progress(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, course_id TEXT NOT NULL REFERENCES courses(id), lesson_index INTEGER NOT NULL DEFAULT 0, completed_lessons INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY(user_id,course_id));`);

if(!db.prepare('PRAGMA table_info(users)').all().some(c=>c.name==='certificate_name'))db.exec("ALTER TABLE users ADD COLUMN certificate_name TEXT");
const mail=require('./mail')(DATA);
console.log('Correo: '+mail.status());
const now=()=>Date.now();
const iso=()=>new Date().toISOString();
const hashToken=t=>crypto.createHash('sha256').update(t).digest('hex');
const cookieName='aulapp_session';
function send(res,status,data,headers={}) { const body=JSON.stringify(data); res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':Buffer.byteLength(body),...headers}); res.end(body); }
function parseCookies(req){return Object.fromEntries((req.headers.cookie||'').split(';').map(s=>s.trim()).filter(Boolean).map(s=>{const i=s.indexOf('=');return [s.slice(0,i),s.slice(i+1)]}))}
async function body(req){let raw='';for await(const chunk of req)raw+=chunk;if(raw.length>1_000_000)throw Object.assign(new Error('La solicitud es demasiado grande.'),{status:413});try{return raw?JSON.parse(raw):{}}catch{throw Object.assign(new Error('El contenido JSON no es válido.'),{status:400})}}
function safeUser(u){return {id:u.id,name:u.name,email:u.email,role:u.role,institutionId:u.institution_id,institution:u.institution_name||null,emailVerified:!!u.email_verified_at,certificateName:u.certificate_name||null}}
function auth(req){const raw=parseCookies(req)[cookieName];if(!raw)return null;const key=hashToken(raw);db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now());const row=db.prepare('SELECT u.*, i.name AS institution_name FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN institutions i ON i.id=u.institution_id WHERE s.token_hash=? AND s.expires_at>? AND u.email_verified_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM suspensions x WHERE x.user_id=u.id)').get(key,now());return row||null}
function requireUser(req,res){const u=auth(req);if(!u)send(res,401,{error:'Inicia sesión para continuar.'});return u}
function requireRole(req,res,roles){const u=requireUser(req,res);if(!u)return null;if(!roles.includes(u.role)){send(res,403,{error:'Tu cuenta no tiene permiso para esta acción.'});return null}return u}
function cookie(value,maxAge){const secure=String(process.env.PUBLIC_URL||'').startsWith('https://')?' Secure;':'';return `${cookieName}=${encodeURIComponent(value)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge};${secure}`}
const platform=require('./platform')({db,send,body,auth,requireRole,requireUser,iso,now,hashToken,IS_PROD,DATA,mail});
async function route(req,res,url){
 if(await platform(req,res,url))return;
 if(url.pathname.match(/^\/api\/courses\/[^/]+\/progress$/))return send(res,410,{error:'Usa el nuevo módulo de aprendizaje.'});
 const p=url.pathname;
 if(req.method==='GET'&&p==='/api/health')return send(res,200,{ok:true,database:'sqlite'});
 if(req.method==='POST'&&p==='/api/auth/register'){
  const b=await body(req);const name=String(b.name||'').trim();const email=String(b.email||'').trim().toLowerCase();const password=String(b.password||'');const role=String(b.role||'alumno');const accepted=b.acceptPrivacy===true;const institutionName=String(b.institutionName||'').trim();
  if(name.length<2||name.length>120)return send(res,400,{error:'Escribe tu nombre completo.'});
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return send(res,400,{error:'Escribe un correo electrónico válido.'});
  if(password.length<8||Buffer.byteLength(password,'utf8')>72||!/[A-Z]/.test(password)||!/[a-z]/.test(password)||!/[0-9]/.test(password))return send(res,400,{error:'La contraseña requiere al menos 8 caracteres, una mayúscula, una minúscula y un número.'});
  if(!['alumno','instructor','admin_institucion'].includes(role))return send(res,400,{error:'Selecciona un tipo de cuenta válido.'});
  if(!accepted)return send(res,400,{error:'Debes aceptar el aviso de privacidad para crear tu cuenta.'});
  if(role==='admin_institucion'&&institutionName.length<2)return send(res,400,{error:'Escribe el nombre de tu institución.'});
  if(db.prepare('SELECT id FROM users WHERE email=?').get(email))return send(res,409,{error:'Este correo ya está registrado. Inicia sesión o usa otro correo.'});
  let institutionId=null;if(role==='admin_institucion'){if(db.prepare('SELECT id FROM institutions WHERE name=?').get(institutionName))return send(res,409,{error:'La institución ya existe.'});db.prepare('INSERT INTO institutions(name,created_at) VALUES(?,?)').run(institutionName,iso());institutionId=db.prepare('SELECT id FROM institutions WHERE name=?').get(institutionName).id;}
  const pwd=await bcrypt.hash(password,12);const result=db.prepare('INSERT INTO users(name,email,password_hash,role,institution_id,privacy_accepted_at,created_at) VALUES(?,?,?,?,?,?,?)').run(name,email,pwd,role,institutionId,iso(),iso());
  const token=crypto.randomBytes(32).toString('base64url');db.prepare('INSERT INTO email_verifications(token_hash,user_id,expires_at) VALUES(?,?,?)').run(hashToken(token),Number(result.lastInsertRowid),now()+30*60*1000);
  const verificationUrl=`${process.env.PUBLIC_URL||`http://127.0.0.1:${PORT}`}/api/auth/verify?token=${encodeURIComponent(token)}`;
  const delivery=await mail.deliver({to:email,subject:'Confirma tu cuenta de Aula++',text:`Hola ${name}. Confirma tu correo en este enlace (30 minutos): ${verificationUrl}\nSi no creaste esta cuenta, ignora este mensaje.`});
  if(process.env.ADMIN_NOTIFY_EMAIL)await mail.deliver({to:process.env.ADMIN_NOTIFY_EMAIL,subject:'Nuevo registro en Aula++',text:`Se creó una cuenta con correo ${email}. Pendiente de confirmación.`});
  return send(res,201,{message:delivery==='sent'?'Cuenta creada. Revisa tu correo para confirmar tu cuenta.':delivery==='local'?'Cuenta creada. Correo de prueba guardado en data/correo; confirma con el enlace local.':'Cuenta creada, pero no se pudo enviar el correo. Usa Reenviar confirmación.',email,verificationRequired:true,...(!mail.configured&&!GATE?{developmentVerificationUrl:verificationUrl}:{})});
 }
 if(req.method==='POST'&&p==='/api/auth/resend'){
  const b=await body(req),u=db.prepare('SELECT * FROM users WHERE email=?').get(String(b.email||'').trim().toLowerCase());
  if(!u||!await bcrypt.compare(String(b.password||''),u.password_hash))return send(res,401,{error:'Correo o contraseña incorrectos.'});
  if(u.email_verified_at)return send(res,400,{error:'El correo ya está confirmado.'});
  if(db.prepare('SELECT 1 FROM email_verifications WHERE user_id=? AND expires_at>?').get(u.id,now()+29*60000))return send(res,429,{error:'Espera un minuto antes de reenviar.'});
  db.prepare('DELETE FROM email_verifications WHERE user_id=?').run(u.id);const token=crypto.randomBytes(32).toString('base64url');db.prepare('INSERT INTO email_verifications(token_hash,user_id,expires_at) VALUES(?,?,?)').run(hashToken(token),u.id,now()+1800000);
  const link=`${process.env.PUBLIC_URL||`http://127.0.0.1:${PORT}`}/api/auth/verify?token=${token}`;
  const delivery=await mail.deliver({to:u.email,subject:'Confirma tu cuenta de Aula++',text:'Confirma tu cuenta (30 minutos): '+link});
  return send(res,200,{message:delivery==='sent'?'Correo enviado.':delivery==='local'?'Correo guardado en bandeja local.':'No se pudo enviar. Revisa la configuración SMTP.',...(!mail.configured&&!GATE?{developmentVerificationUrl:link}:{})});
 }
 if(req.method==='POST'&&p==='/api/profile/certificate'){const u=requireRole(req,res,['alumno']);if(!u)return;const b=await body(req);const name=String(b.name||'').normalize('NFC').trim().replace(/\s+/g,' ');if(name.length<3||name.length>120||!/^\p{L}[\p{L}\p{M} .’'-]*$/u.test(name)||name.split(' ').length<2)return send(res,400,{error:'Escribe tu nombre completo y apellidos.'});db.prepare('UPDATE users SET certificate_name=? WHERE id=?').run(name,u.id);return send(res,200,{user:safeUser({...u,certificate_name:name})});}
 if(req.method==='GET'&&p==='/api/auth/verify'){
  const token=url.searchParams.get('token')||'';const row=db.prepare('SELECT user_id,expires_at,used_at FROM email_verifications WHERE token_hash=?').get(hashToken(token));
  if(!row||row.used_at||row.expires_at<now()){res.writeHead(400,{'Content-Type':'text/html; charset=utf-8'});return res.end('<h1>El enlace venció o ya fue utilizado</h1><p>Regresa a Aula++ y solicita crear una cuenta nuevamente.</p>')}
  db.prepare('UPDATE users SET email_verified_at=? WHERE id=?').run(iso(),row.user_id);db.prepare('UPDATE email_verifications SET used_at=? WHERE token_hash=?').run(now(),hashToken(token));
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="1;url=/"><title>Correo confirmado</title><main style="font:18px system-ui;max-width:560px;margin:14vh auto;padding:2rem"><h1>Correo confirmado</h1><p>Tu cuenta de Aula++ está activa. Vuelve a la aplicación e inicia sesión.</p><a href="/">Ir a Aula++</a></main>');
 }
 if(req.method==='POST'&&p==='/api/auth/login'){
  const b=await body(req);const email=String(b.email||'').trim().toLowerCase();const user=db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if(user&&db.prepare('SELECT 1 FROM suspensions WHERE user_id=?').get(user.id))return send(res,403,{error:'Cuenta suspendida.'});
  if(!user)return send(res,401,{error:'Correo o contraseña incorrectos.'});
  if(user.locked_until&&user.locked_until>now())return send(res,423,{error:'La cuenta está bloqueada temporalmente. Inténtalo después de '+new Date(user.locked_until).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})+'.',lockedUntil:user.locked_until});
  if(!await bcrypt.compare(String(b.password||''),user.password_hash)){const fails=user.failed_attempts+1;const locked=fails>=5?now()+15*60*1000:null;db.prepare('UPDATE users SET failed_attempts=?,locked_until=? WHERE id=?').run(locked?0:fails,locked,user.id);if(locked)return send(res,423,{error:'Se alcanzaron cinco intentos fallidos. La cuenta queda bloqueada durante 15 minutos.',lockedUntil:locked});return send(res,401,{error:'Correo o contraseña incorrectos. Intentos restantes: '+(5-fails)+'.'});}
  db.prepare('UPDATE users SET failed_attempts=0,locked_until=NULL WHERE id=?').run(user.id);if(!user.email_verified_at)return send(res,403,{error:'Confirma tu correo antes de iniciar sesión. Revisa tu correo o usa Reenviar confirmación.'});
  const token=crypto.randomBytes(32).toString('base64url');db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(hashToken(token),user.id,now()+8*60*60*1000,iso());
  return send(res,200,{user:safeUser(db.prepare('SELECT u.*,i.name AS institution_name FROM users u LEFT JOIN institutions i ON i.id=u.institution_id WHERE u.id=?').get(user.id))},{'Set-Cookie':cookie(token,8*60*60)});
 }
 if(req.method==='POST'&&p==='/api/auth/logout'){const raw=parseCookies(req)[cookieName];if(raw)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hashToken(raw));return send(res,200,{ok:true},{'Set-Cookie':cookie('',0)});}
 if(req.method==='GET'&&p==='/api/auth/me'){const u=auth(req);return send(res,200,{user:u?safeUser(u):null});}
 return send(res,404,{error:'Ruta no encontrada.'});
}

const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{
 try{if(GATE){const expected=Buffer.from('Basic '+Buffer.from('aula:'+GATE).toString('base64'));const actual=Buffer.from(req.headers.authorization||'');if(actual.length!==expected.length||!crypto.timingSafeEqual(actual,expected)){res.writeHead(401,{'WWW-Authenticate':'Basic realm="Aula++ demo privada"','Content-Type':'text/plain; charset=utf-8'});res.end('Acceso privado de demostración');return;}}if(req.method==='POST'&&req.headers.origin){const expected=process.env.PUBLIC_URL||'http://'+req.headers.host;if(req.headers.origin!==new URL(expected).origin)return send(res,403,{error:'Origen no autorizado.'});}const url=new URL(req.url,`http://${req.headers.host||'localhost'}`);if(url.pathname.startsWith('/api/'))return await route(req,res,url);const requested=decodeURIComponent(url.pathname);let file;if(requested==='/'||!path.extname(requested)){file=path.join(DIST,'index.html')}else{file=path.resolve(DIST,'.'+requested);if(!file.startsWith(DIST+path.sep))return send(res,403,{error:'Acceso denegado.'})}fs.readFile(file,(err,bytes)=>{if(err){res.writeHead(404);return res.end('No encontrado')}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':'no-store'});res.end(bytes)});}catch(e){if(!e.status)console.error(e);if(!res.headersSent)send(res,e.status||500,{error:e.status?e.message:'Ocurrió un error interno.'});else res.end();}
});
function backup(){try{const folder=path.join(DATA,'backups');fs.mkdirSync(folder,{recursive:true});const day=new Date().toISOString().slice(0,10);const dest=path.join(folder,day);if(fs.existsSync(path.join(dest,'complete')))return;fs.mkdirSync(dest,{recursive:true});const snap=path.join(dest,'aulapp.sqlite');if(fs.existsSync(snap))fs.unlinkSync(snap);db.exec("VACUUM INTO '"+snap.replaceAll("'","''")+"'");if(fs.existsSync(path.join(DATA,'media')))fs.cpSync(path.join(DATA,'media'),path.join(dest,'media'),{recursive:true});fs.writeFileSync(path.join(dest,'complete'),'ok');const dirs=fs.readdirSync(folder).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).sort();for(const name of dirs.slice(0,-7))fs.rmSync(path.join(folder,name),{recursive:true,force:true});}catch(e){console.error('No se pudo crear respaldo:',e.message)}}
backup();const backupTimer=setInterval(backup,60*60*1000);backupTimer.unref();
server.listen(PORT,HOST,()=>console.log(`Aula++ disponible en http://127.0.0.1:${PORT}`));
process.on('SIGINT',()=>{db.close();server.close(()=>process.exit(0))});
process.on('SIGTERM',()=>{db.close();server.close(()=>process.exit(0))});
