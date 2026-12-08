const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
module.exports=function(DATA){
 const real=process.env.MAIL_MODE==='real'||!!process.env.SMTP_HOST;
 const configured=real;
 const missing=['SMTP_HOST','SMTP_USER','SMTP_PASS'].filter(k=>!String(process.env[k]||'').trim());
 function transport(){if(missing.length)throw Object.assign(new Error('Faltan variables SMTP'),{code:'CONFIG'});const port=Number(process.env.SMTP_PORT||587);return require('nodemailer').createTransport({host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:port!==465,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS.replace(/\s/g,'')},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000});}
 function status(){if(!real)return 'local';if(missing.length)return 'Faltan '+missing.join(', ');try{require.resolve('nodemailer');return 'SMTP configurado (entrega pendiente de comprobar)'}catch{return 'Falta Nodemailer: ejecuta npm install'}}
 async function verify(){if(!real)throw Object.assign(new Error('Modo local'),{code:'CONFIG'});await transport().verify();}
 const dir=path.join(DATA,'correo');
 async function deliver({to,subject,text,attachment}){
  if(configured){try{if(/\.test$/i.test(to))throw Object.assign(new Error('Correo de demostración, usa una cuenta real'),{code:'DEMO_ADDRESS'});const client=transport();await client.sendMail({from:process.env.SMTP_FROM||process.env.SMTP_USER,to,subject,text,attachments:attachment?[{filename:attachment.filename,content:attachment.content,contentType:'application/pdf'}]:[]});return 'sent'}catch(e){console.error('Correo no entregado:',e.code||'SMTP');return 'failed'}}
  fs.mkdirSync(dir,{recursive:true,mode:0o700});const boundary='aula-'+crypto.randomUUID();const enc=s=>Buffer.from(s).toString('base64');const wrap=s=>s.match(/.{1,76}/g)?.join('\r\n')||'';let msg=`From: Aula++ <demo@aula.test>\r\nTo: ${to}\r\nSubject: =?UTF-8?B?${enc(subject)}?=\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary="${boundary}"\r\n\r\n--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrap(enc(text))}\r\n`;if(attachment)msg+=`--${boundary}\r\nContent-Type: application/pdf\r\nContent-Disposition: attachment; filename="${attachment.filename}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrap(attachment.content.toString('base64'))}\r\n`;msg+=`--${boundary}--\r\n`;fs.writeFileSync(path.join(dir,Date.now()+'-'+crypto.randomUUID()+'.eml'),msg,{mode:0o600});return 'local';
 }
 return {configured,deliver,status,verify};
};
