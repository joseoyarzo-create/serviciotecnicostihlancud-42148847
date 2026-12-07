# Verificación de WhatsApp automático

## Comprobado
- 7 pruebas de la regla de estado y 7 del envío: todas pasan con `bun run test`.
- Guardado real desde la aplicación con una cuenta de prueba: ficha sin reparación permanece TALLER y sin aviso; marcar una reparación y guardar deja LISTO, visible después de recargar.
- Un segundo guardado mantiene exactamente un aviso con el enlace PDF.
- ENTREGADA no cambia al guardar o recargar.
- No hubo errores de página durante esta prueba. Se eliminaron únicamente la ficha, aviso y cliente de prueba; el teléfono se dejó vacío para evitar enviar a un cliente real.
- Sintaxis de los tres scripts PowerShell validada con el analizador de PowerShell; sintaxis de JavaScript y compilación de la aplicación sin errores.

## Pendiente en el equipo del taller
- Ejecutar el instalador en Windows 10/11 de 64 bits, comprobar QR y código por teléfono con el número de la empresa.
- Cerrar y volver a iniciar Windows con el mismo usuario y comprobar arranque silencioso, recuperación de conexión y primer envío a un teléfono de prueba autorizado.
- Confirmar en WhatsApp y en la aplicación la fecha/hora del primer envío.
- La herramienta es no oficial: no es posible garantizar ausencia de suspensión del número.

No se publicó la aplicación ni se modificaron fichas históricas.

## Revisión del 07-12-2026
- 8 pruebas de estado y 7 de envío pasan. Un repuesto sin reparación marcada deja LISTO, también desde ESPERA_REPUESTO.
- Guardado real de prueba: TALLER sin piezas; agregar bujía 00004007000, guardar y recargar deja LISTO. Guardar dos veces conserva un solo aviso. Se eliminó exclusivamente el registro QA sin teléfono.
- Migración 0005 incluye aserciones del corte inclusivo: antes de 2026-11-20 03:00 UTC no admite avisos; desde esa hora sí (medianoche Chile).
- 26 fichas en TALLER con piezas e ingreso elegible pasaron a LISTO y generaron avisos. No se cambiaron ENTREGADAS ni anteriores al corte.
- La cola registraba 16 ENVIADO (último 06-12-2026 21:30 UTC), 1 ERROR y 26 nuevos PENDIENTE. Esto acredita envíos registrados previos, no entrega de los nuevos mensajes en teléfonos. El PC del taller debe procesarlos; no se reintentó el ERROR.
- No se publicó la nueva regla de guardado.
