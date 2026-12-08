# Matriz de trazabilidad — Aula++ 2.0

Base: SRS Actividad 3, Backlog/MVP Actividad 2 y diseño Actividad 4. Estado de la implementación académica, no de una plataforma en producción.

| ID | Requisito | Implementación / alcance |
|---|---|---|
| RF-01 | Registro | Funcional: 3 roles registrables, consentimiento, contraseña robusta, verificación mediante enlace local. |
| RF-02 | Inicio de sesión | Funcional: sesión y bloqueo tras cinco fallos. |
| RF-03 | Recuperación | Funcional en demo: token de un uso con caducidad de 30 minutos, revocación de sesiones; correo real pendiente. |
| RF-04 | Publicación | Funcional: crear/editar cursos sin inscritos, módulos, texto, video y PDF por enlace o archivo. |
| RF-05 | Catálogo | Funcional: búsqueda, filtros de categoría, nivel y precio. |
| RF-06 | Inscripción | Funcional con cobro simulado: cursos gratis, licencia activa y compra individual. |
| RF-07 | Progreso | Funcional: avance persistente por módulo/lección. |
| RF-08 | Evaluaciones | Parcial: una pregunta con tres opciones por módulo, calificación en servidor y umbral fijo 70%; umbral configurable pendiente. |
| RF-09 | Certificado | Funcional: PDF, folio único, QR, condicionado a todas las lecciones y evaluaciones. |
| RF-10 | Verificación | Funcional: página pública dentro de la demo mediante folio o QR. |
| RF-11 | Pago y facturación | Simulado: pago, comprobante PDF y solicitud de factura sin valor fiscal. Pasarela/PAC reales pendientes. |
| RF-12 | Licencias | Funcional en demo: Básico/Estándar/Premium, renovación, cambio, invitación y límites de 500/2000/ilimitado. |
| RF-13 | Distribución | Simulado: distribución por pago, porcentajes de ejemplo y liquidación de instructor registrada. |
| RF-14 | Reportes | Funcional parcial: reporte institucional, CSV compatible con Excel, impresión a PDF. XLSX nativo pendiente. |
| RF-15 | Notificaciones | Parcial: avisos locales por inscripción, pago, certificado y próximo vencimiento al consultar Mi cuenta. Correo transaccional y tareas programadas reales pendientes. |
| RF-16 | Moderación | Funcional: suspensión y reactivación de cursos/usuarios, registro de acciones. |

## Requisitos no funcionales

| ID | Estado |
|---|---|
| RNF-01 | Sin medición formal de rendimiento a 10 Mbps. |
| RNF-02 | Emisión y descarga probadas, sin benchmark formal de 5 segundos. |
| RNF-03 | Disponibilidad 99.9% no acreditada; requiere infraestructura. |
| RNF-04 | bcrypt costo 12 implementado. |
| RNF-05 | No almacena tarjetas; HTTPS requerido para demo remota, TLS depende del proxy. |
| RNF-06 | Control de acceso por rol y propiedad; pruebas integradas incluidas. |
| RNF-07 | Aviso y consentimiento de demo; revisión legal y flujo formal ARCO pendientes. |
| RNF-08 | Flujo de inscripción corto; estudio con usuarios pendiente. |
| RNF-09 | CSS responsivo; pruebas exhaustivas en navegadores pendientes. |
| RNF-10 | Escalado a 50 mil alumnos no probado; migración a infraestructura objetivo pendiente. |
| RNF-11 | Respaldos locales diarios mientras se ejecuta el servidor; RPO/RTO y copia remota no acreditados. |
| RNF-12 | Pruebas integradas y documentación incluidas; porcentaje de cobertura no medido. |
| RNF-13 | Etiquetas, navegación, contraste y diseño adaptativo; auditoría WCAG AA pendiente. |
