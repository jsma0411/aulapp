const path=require('node:path');
process.loadEnvFile(path.join(__dirname,'.env'));
const mail=require('./mail')(path.join(__dirname,'data'));
(async()=>{console.log(mail.status());await mail.verify();console.log('Autenticacion SMTP correcta.');const result=await mail.deliver({to:process.env.ADMIN_NOTIFY_EMAIL||process.env.SMTP_USER,subject:'Prueba de correo Aula++',text:'El servidor Aula++ ha enviado este correo de prueba.'});if(result!=='sent')throw Error('El mensaje no fue aceptado por SMTP');console.log('Mensaje aceptado por Gmail. Revisa la bandeja de entrada y spam.');})().catch(e=>{console.error('Error de correo:',e.code||'ENVIO');console.error('Revisa .env, la contrasena de aplicacion y la conexion.');process.exitCode=1;});
