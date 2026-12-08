# Aula++ 2.0 — Plataforma académica de cursos

Universidad Cuauhtémoc · Ingeniería de Software · Proyecto Aula++

## 1. Inicio rápido (Windows)

1. Descomprime el ZIP completo en una carpeta. No ejecutes el archivo desde el ZIP.
2. Instala Node.js **22.13 o posterior** (preferiblemente una versión LTS compatible).
3. Haz doble clic en `Iniciar AulaPP.bat`. Deja abierta la ventana del servidor.
4. Abre `http://127.0.0.1:4173` en Chrome o Edge.

No es necesario instalar npm ni una base de datos aparte. SQLite forma parte de Node.js y las bibliotecas necesarias se incluyen en `vendor`. Para iniciar manualmente, abre una terminal en la carpeta y ejecuta `node server.js`. Para detener, pulsa Ctrl+C. La carpeta `data` se crea automáticamente y conserva los cambios. No la borres si quieres conservar el avance.

## 2. Cuentas de prueba

Todas utilizan la contraseña `AulaDemo2026!`. La pantalla de inicio de sesión permite rellenar las credenciales con un clic.

| Rol | Correo |
|---|---|
| Alumno | alumno@aula.test |
| Instructor | instructor@aula.test |
| Institución | institucion@aula.test |
| Administrador | admin@aula.test |

Solo usar datos ficticios. Las cuatro cuentas de ejemplo tienen acceso al perfil indicado. El administrador no se puede crear por registro público. Los enlaces de verificación y recuperación se muestran en la interfaz en modo de demostración, no se envían por email real.

## 3. Demostración recomendada

- Entra como alumno y elige Fundamentos de Python (gratis). Completa cada lección y responde su pregunta. Puedes equivocarte y volver a intentar. El servidor emite el certificado únicamente al completar todas las lecciones y aprobar todas las evaluaciones. Descarga el PDF y verifica el folio desde la portada. El QR contiene la URL de verificación; en localhost solo funciona desde el equipo donde se ejecuta la página.
- Selecciona un curso de pago y confirma el pago simulado. No se solicitan tarjetas ni se hace ningún cargo. Desde Mi cuenta descarga el comprobante de prueba y solicita una factura de demostración (sin CFDI real).
- Entra como instructor y crea un curso con al menos un módulo. Cada módulo incluye texto original, una pregunta con tres opciones y, opcionalmente, enlace de YouTube/MP4/PDF o carga de archivos PDF, MP4 y WebM de hasta 25 MB. Los cursos con alumnos no se pueden modificar para conservar su avance.
- Entra como institución y contrata un plan simulado. La cuenta Alumno Demo está vinculada desde el inicio. Puedes generar una invitación para otro correo: el alumno debe iniciar sesión y aceptarla. Exporta el reporte CSV compatible con Excel o usa Imprimir / guardar PDF.
- Entra como administrador para suspender/reactivar cursos y usuarios, consultar bitácora, pagos, distribución, solicitudes de factura y liquidaciones. La suspensión cierra las sesiones del usuario.

## 4. Arquitectura

Se conserva Node.js + SQLite del prototipo entregado. Separamos interfaz, autenticación, módulos de aplicación, contenido, persistencia y generación de certificados sin exigir instalaciones adicionales. No es una migración a React/NestJS/PostgreSQL/Redis; esos componentes siguen siendo parte de la arquitectura objetivo de la Actividad 4. El código de la demo utiliza API HTTP JSON, consultas preparadas, bcrypt de costo 12, cookies HttpOnly y control de acceso por rol.

- `server.js`: servidor HTTP, autenticación, base de datos, respaldo.
- `platform.js`: cursos, evaluaciones, pagos, licencias, permisos, reportes, media y administración.
- `certificate.js`: creación del PDF y QR con biblioteca incluida.
- `contenido.js`: ocho cursos introductorios con contenido textual original y tres módulos cada uno.
- `dist/`: interfaz HTML/CSS/JavaScript adaptable.
- `tests/smoke.js`: pruebas integradas HTTP con base temporal.
- `data/`: SQLite, archivos subidos y respaldos locales diarios (últimos siete, mientras el servidor esté en ejecución).
- `REQUISITOS.md`: alcance y trazabilidad, incluyendo lo pendiente.

## 5. Pruebas

Ejecuta `npm test` o `node tests/smoke.js`. El script inicia una instancia aislada en el puerto 4279 y crea una base temporal. No modifica tus usuarios ni cursos. Incluye autenticación, permisos, inscripción, evaluaciones, certificación, carga de PDF, pagos, distribución, licencia, invitación, moderación y recuperación.

## 6. Publicación privada en internet (opcional)

Esta versión no está desplegada ni preparada para operar comercialmente. Puedes presentar una demostración privada mediante un servidor de Node.js 22 o un contenedor con disco persistente y un proxy HTTPS. No publiques datos reales ni compartas las credenciales de las cuentas de demostración fuera de la audiencia autorizada.

Variables:
- `PORT`: puerto interno (por defecto 4173).
- `HOST`: `0.0.0.0` para contenedor o servidor remoto. En este caso el sistema exige contraseña de acceso y URL HTTPS.
- `PUBLIC_URL`: URL pública HTTPS exacta, sin barra final (configurada después de contratar/elegir alojamiento).
- `DEMO_ACCESS_PASSWORD`: clave privada larga, al menos 16 caracteres, diferente de las de prueba. El navegador solicita usuario `aula` y esta clave antes de mostrar la aplicación.
- `AULA_DATA_DIR`: ruta de almacenamiento persistente para la BD, archivos y respaldos.

Ejemplo Docker (requiere tener Docker y un proxy HTTPS ya configurado):

```sh
docker build -t aulapp-demo .
docker run --name aulapp -p 127.0.0.1:4173:4173 --env-file .env -v aulapp-data:/app/data aulapp-demo
```

Copia `.env.example` a `.env`, establece una contraseña privada y sustituye la URL de ejemplo por tu dominio HTTPS. Configura el proxy para enviar al puerto 4173 local. No expongas el puerto HTTP directamente. El contenedor no incluye un dominio ni certificado TLS. No uses `NODE_ENV=production`: la demo bloquea ese modo para evitar confundirla con un producto comercial.

## 7. Respaldo y recuperación

La aplicación toma una copia coherente de la BD y copia los archivos multimedia al iniciar y una vez por día de ejecución. Conserva siete respaldos locales. Para restaurar: detén el servidor, conserva una copia de la carpeta `data`, reemplaza `data/aulapp.sqlite` y `data/media` por la copia del respaldo seleccionado y reinicia. Un respaldo local no protege contra pérdida del disco; para producción debe guardarse fuera del servidor y probarse su recuperación.

## 8. Límites importantes

Pagos, facturas, correo y porcentajes de reparto son simulados. Los porcentajes y precios de licencias son ejemplos académicos configurados en código, no acuerdos comerciales. Las evaluaciones tienen una pregunta por módulo y umbral de 70% fijo. Los cursos iniciales son pequeñas lecciones textuales, no un catálogo de videos profesionales; la plataforma admite videos externos o archivos propios. La disponibilidad 99.9%, carga con 50,000 usuarios, cumplimiento WCAG y privacidad legal requieren auditoría y pruebas adicionales. La publicación comercial requiere correo real, pasarela, PAC, almacenamiento profesional, revisión de seguridad, políticas y despliegue formal. No se garantiza la cobertura de pruebas del 70% de la SRS.

## Simulador de tarjeta (2.1)
Desde una cuenta de alumno, abre un curso de pago sin inscripción ni licencia activa y pulsa Inscribirme. También está disponible al contratar una licencia desde el panel institucional. La ventana muestra una tarjeta ficticia, el importe y tres escenarios: aprobado, rechazado y fondos insuficientes. Los campos de tarjeta son de solo lectura; no se solicitan, envían ni almacenan datos bancarios. Solo la aprobación ejecuta la operación de demostración existente. El comprobante se encuentra en Mi cuenta. Para probar otro resultado con un curso ya comprado, usa otro curso de pago o una cuenta nueva. No existe conexión con un banco ni una pasarela real.

## Versión 2.2
Interfaz de pago azul con tarjeta ficticia y certificado PDF horizontal rediseñado, con folio y QR dinámicos. No se utilizan firmas manuscritas ficticias ni datos bancarios reales.

## Versión 2.3: correo y datos del certificado

En Mi aprendizaje o Mi cuenta, el alumno guarda su nombre completo para el certificado. Si termina un curso antes de guardar los datos, puede emitirlo después. El nombre queda fijado al emitir el folio. El PDF se envía automáticamente al correo confirmado, y puede reenviarse desde Mi aprendizaje.

El pago muestra primero Confirmar pago y después los tres resultados de simulación. Solo el resultado aprobado registra una compra.

### Correo real (opcional)

Por defecto, la confirmación de registro y el certificado adjunto se guardan como mensajes `.eml` en `data/correo` (no se envían por internet). Para enviar correo real:

1. Ejecuta `npm install` en la carpeta AulaPP para instalar Nodemailer.
2. Copia `.env.example` a `.env`. Configura SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS y SMTP_FROM con los datos de un proveedor SMTP autorizado. No uses ni compartas contraseñas personales; usa credenciales específicas del servicio. No subas `.env` al repositorio.
3. Opcionalmente configura ADMIN_NOTIFY_EMAIL para recibir un aviso de cada alta de cuenta. El alumno siempre recibe su propio mensaje de confirmación.
4. Reinicia el servidor. Los enlaces locales solo funcionan en la computadora del servidor. Para confirmar desde otros dispositivos se necesita PUBLIC_URL HTTPS y un despliegue accesible; mantén las protecciones de demostración descritas arriba.
5. Si falla un correo, usa Reenviar confirmación (con correo y contraseña en la pantalla de acceso) o Enviar al correo en Mi aprendizaje. El enlace de confirmación vence a los 30 minutos.

El envío SMTP real requiere una cuenta de correo configurada y no está comprobado con un proveedor externo. Protege la carpeta data, pues contiene datos personales y mensajes de confirmación.

## Corrección 2.4
Con el servidor cerrado, copia tu archivo .env y carpeta data de la versión anterior a esta carpeta. Si no tienes .env, copia .env.example y configura SMTP_PASS. Añade MAIL_MODE=real. Ejecuta Probar correo.bat para instalar Nodemailer si falta, verificar SMTP y enviar una prueba al administrador. Después ejecuta Iniciar AulaPP.bat. Usa una cuenta real de alumno, no alumno@aula.test. El certificado se puede reenviar desde Mi aprendizaje y la pantalla del curso. Los enlaces localhost funcionan únicamente en el equipo servidor. No distribuyas .env ni data.
