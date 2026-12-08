// Programa local de WhatsApp: no depende de Telegram ni de la aplicación abierta.
import pkg from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { normalizarTelefono, esperar, limiteDiario, contarEnviados, enviarAviso, registrarEnviado } from './worker.js';
const { Client, LocalAuth } = pkg;
const URL = 'https://bpqqjqeygpqjpykiagtj.supabase.co';
const KEY = 'sb_publishable_75qTCPaBVyDdZ9vg7CdZIg_LAl3ndQW';
const USUARIO = process.env.BOT_USUARIO, CLAVE = process.env.BOT_CLAVE;
const VINCULAR = process.argv.includes('--vincular');
const MAX_DIARIO = limiteDiario(process.env.BOT_MAX_DIARIO);
const base = resolve(process.env.BOT_DATOS || '.');
mkdirSync(base, { recursive: true });
const archivo = resolve(base, 'comprobantes.json');
let comprobantes = {};
if (existsSync(archivo)) comprobantes = JSON.parse(readFileSync(archivo, 'utf8'));
function guardar(datos) {
  writeFileSync(archivo + '.tmp', JSON.stringify(datos), { mode: 0o600 });
  renameSync(archivo + '.tmp', archivo);
}
if (!USUARIO || !CLAVE) { console.error('Ejecute INSTALAR_INICIO_AUTOMATICO.bat para configurar el usuario del taller.'); process.exit(1); }
const db = createClient(URL, KEY);
async function login() {
  const { error } = await db.auth.signInWithPassword({ email: `${USUARIO.trim().toLowerCase()}@taller.local`, password: CLAVE });
  if (error) throw new Error('No se pudo iniciar sesión. Revise el usuario y contraseña de la aplicación.');
}
function comprobar(r) { if (r.error) throw r.error; return r.data; }
const telefonoVincular = VINCULAR && process.env.BOT_VINCULACION === 'telefono' ? normalizarTelefono(process.env.BOT_TELEFONO) : null;
if (VINCULAR && process.env.BOT_VINCULACION === 'telefono' && !telefonoVincular) throw new Error('Ingrese el número móvil chileno del WhatsApp del taller.');
const wa = new Client({
  authStrategy: new LocalAuth({ dataPath: resolve(base, 'sesion') }),
  puppeteer: { headless: true },
  ...(telefonoVincular ? { pairWithPhoneNumber: { phoneNumber: telefonoVincular, showNotification: true, intervalMs: 180000 } } : {}),
});
wa.on('qr', qr => {
  if (!VINCULAR) { console.error('WhatsApp necesita volver a vincularse. Ejecute el instalador.'); process.exit(2); }
  console.log('En el WhatsApp de la empresa: Dispositivos vinculados > Vincular dispositivo. Escanee este QR:');
  qrcode.generate(qr, { small: true });
});
wa.on('code', code => {
  if (!VINCULAR) return;
  console.log(`CÓDIGO DE VINCULACIÓN: ${code.slice(0, 4)}-${code.slice(4)}`);
  console.log('En el celular: WhatsApp > Dispositivos vinculados > Vincular dispositivo > Vincular con número de teléfono. Introduzca el código mostrado en este PC. No se envía por SMS.');
});
wa.on('auth_failure', () => { console.error('No se pudo vincular WhatsApp. Ejecute nuevamente el instalador.'); process.exit(2); });
wa.on('disconnected', () => { console.error('WhatsApp se desconectó.'); process.exit(2); });
async function sincronizar() {
  for (const [id, r] of Object.entries(comprobantes)) {
    // Mantener comprobantes locales incluso después de sincronizar: protege reintentos y reinicios.
    const aviso = comprobar(await db.from('avisos_whatsapp').select('id, estado').eq('id', id).maybeSingle());
    if (aviso && aviso.estado !== 'ENVIADO') await registrarEnviado(db, { id, ficha_id: r.ficha_id }, r.enviado_at);
    else if (aviso) comprobar(await db.from('fichas').update({ whatsapp_notificado: true, whatsapp_notificado_at: r.enviado_at }).eq('id', r.ficha_id).eq('whatsapp_notificado', false));
  }
}
async function ciclo() {
  await sincronizar();
  const avisos = comprobar(await db.from('avisos_whatsapp').select('*').eq('estado', 'PENDIENTE').order('created_at').limit(5)) || [];
  for (const aviso of avisos) {
    // Volver a comprobar la pausa y el límite entre cada mensaje.
    const cfg = comprobar(await db.from('configuracion').select('valor').eq('id', 'whatsapp_bot_activo').maybeSingle());
    if (cfg?.valor === false) return;
    const recientes = comprobar(await db.from('avisos_whatsapp').select('id, enviado_at, error').eq('estado', 'ENVIADO').gte('enviado_at', new Date(Date.now() - 48 * 3600000).toISOString())) || [];
    if (contarEnviados(recientes, comprobantes) >= MAX_DIARIO) {
      console.log(`Límite diario alcanzado: ${MAX_DIARIO} avisos automáticos. Los confirmados a mano no cuentan. Se reanuda el siguiente día en Chile.`);
      return;
    }
    const enviado = await enviarAviso({ db, wa, aviso, comprobantes, guardar });
    if (enviado) {
      console.log('Aviso enviado y registrado.');
      await esperar(30000 + Math.random() * 60000);
    }
  }
}
wa.on('ready', async () => {
  try {
    if (VINCULAR) {
      writeFileSync(resolve(base, 'vinculado.ok'), new Date().toISOString());
      console.log('WhatsApp vinculado correctamente.');
      await wa.destroy();
      await db.auth.signOut();
      process.exit(0);
    }
    await sincronizar();
    // Una interrupción durante el envío es ambigua. Nunca reenviar automáticamente.
    comprobar(await db.from('avisos_whatsapp').update({ estado: 'ERROR', error: 'Envío interrumpido. Revise el chat de WhatsApp antes de pulsar Reintentar.' }).eq('estado', 'ENVIANDO'));
    console.log('WhatsApp listo. Avisos automáticos activos.');
    for (;;) {
      try { await ciclo(); }
      catch (e) { console.error('No se pudieron procesar los avisos:', String(e.message || e).slice(0, 160)); }
      await esperar(60000);
    }
  } catch { console.error('No se pudo recuperar la cola. Se volverá a intentar al reiniciar.'); process.exit(1); }
});
process.on('SIGTERM', async () => { await wa.destroy(); process.exit(0); });
process.on('SIGINT', async () => { await wa.destroy(); process.exit(0); });
try { await login(); await wa.initialize(); }
catch (e) { console.error(String(e.message || e).slice(0, 200)); process.exit(1); }
