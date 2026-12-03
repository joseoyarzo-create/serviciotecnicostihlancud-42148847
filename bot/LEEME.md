# Programa de avisos automáticos de WhatsApp

Envía solo los avisos "Listo para retirar" que aparecen en el panel **Avisos de WhatsApp** de la app.

## Instalación (una sola vez)
1. Instale **Node.js** (versión LTS) desde https://nodejs.org
2. Copie esta carpeta `bot` al computador del local.
3. Abra una terminal dentro de la carpeta y ejecute: `npm install`

## Uso
En Windows (PowerShell):
```
$env:BOT_USUARIO="sotavento"; $env:BOT_CLAVE="(contraseña de la app)"; npm start
```
La primera vez aparece un código QR: en el teléfono del local abra WhatsApp → Dispositivos vinculados → Vincular dispositivo y escanéelo. Después no vuelve a pedirlo.

## Cuidados incluidos
- Pausa de 30 a 90 segundos entre mensajes y máximo 40 por día (cambiable con `BOT_MAX_DIARIO`).
- Solo envía avisos de "Listo para retirar", uno por ficha.
- Se puede pausar desde la app con el interruptor "Envío automático".
- Si el computador está apagado, los avisos esperan y salen al encenderlo.

**Riesgo:** usa una herramienta no oficial de WhatsApp Web. Existe una posibilidad baja de que WhatsApp suspenda el número.
