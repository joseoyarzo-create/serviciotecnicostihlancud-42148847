// Programa local: envía los avisos "Listo para retirar" pendientes por WhatsApp Web.
import pkg from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import { createClient } from '@supabase/supabase-js';
const { Client, LocalAuth } = pkg;

const URL = 'https://bpqqjqeygpqjpykiagtj.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJwcXFqcWV5Z3BxanB5a2lhZ3RqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3MTA5MTYsImV4cCI6MjA4MzI4NjkxNn0.tLTvKyE-C81cTEMj96PVchYl_sZHHycTFWeEn5LHflc';
const USUARIO = process.env.BOT_USUARIO, CLAVE = process.env.BOT_CLAVE;
const MAX_DIARIO = Number(process.env.BOT_MAX_DIARIO || 40);
if (!USUARIO || !CLAVE) { console.error('Falta BOT_USUARIO o BOT_CLAVE'); process.exit(1); }

const db = createClient(URL, KEY);
const espera = (ms) => new Promise(r => setTimeout(r, ms));
const hoy = () => new Date().toISOString().slice(0, 10);
let enviadosHoy = 0, dia = hoy();

function normalizar(tel) {
  const d = String(tel || '').replace(/\D/g, '');
  if (d.startsWith('56') && d.length === 11) return d;
  if (d.startsWith('9') && d.length === 9) return '56' + d;
  if (d.length === 8) return '569' + d;
  return null;
}

async function login() {
  const { error } = await db.auth.signInWithPassword({ email: `${USUARIO.toLowerCase()}@taller.local`, password: CLAVE });
  if (error) throw new Error('No se pudo iniciar sesión en la app: ' + error.message);
}

const wa = new Client({ authStrategy: new LocalAuth({ dataPath: './sesion' }), puppeteer: { headless: true } });
wa.on('qr', (qr) => { console.log('Escanee este código con el WhatsApp del local (Dispositivos vinculados):'); qrcode.generate(qr, { small: true }); });
wa.on('disconnected', (r) => { console.error('WhatsApp desconectado:', r); process.exit(1); });

async function ciclo() {
  if (dia !== hoy()) { dia = hoy(); enviadosHoy = 0; }
  const { data: cfg } = await db.from('configuracion').select('valor').eq('id', 'whatsapp_bot_activo').maybeSingle();
  if (cfg && cfg.valor === false) return;
  if (enviadosHoy >= MAX_DIARIO) return;
  const { data: avisos, error } = await db.from('avisos_whatsapp').select('*').eq('estado', 'PENDIENTE').order('created_at').limit(5);
  if (error) { console.error(error.message); if (/JWT/i.test(error.message)) await login(); return; }
  for (const a of avisos || []) {
    // Reserva el aviso para no enviarlo dos veces
    const { data: tomado } = await db.from('avisos_whatsapp').update({ estado: 'ENVIANDO', intentos: (a.intentos || 0) + 1 }).eq('id', a.id).eq('estado', 'PENDIENTE').select('id');
    if (!tomado?.length) continue;
    try {
      const num = normalizar(a.telefono);
      if (!num) throw new Error('Teléfono inválido o vacío');
      const id = await wa.getNumberId(num);
      if (!id) throw new Error('El número no tiene WhatsApp');
      await wa.sendMessage(id._serialized, a.mensaje);
      const ahora = new Date().toISOString();
      await db.from('avisos_whatsapp').update({ estado: 'ENVIADO', enviado_at: ahora, error: null }).eq('id', a.id);
      await db.from('fichas').update({ whatsapp_notificado: true, whatsapp_notificado_at: ahora }).eq('id', a.ficha_id);
      enviadosHoy++;
      console.log(`Enviado a ${a.cliente_nombre}`);
    } catch (e) {
      await db.from('avisos_whatsapp').update({ estado: 'ERROR', error: String(e.message || e).slice(0, 200) }).eq('id', a.id);
      console.error(`Error con ${a.cliente_nombre}:`, e.message);
    }
    await espera(30000 + Math.random() * 60000); // pausa 30–90 s entre mensajes
    if (enviadosHoy >= MAX_DIARIO) break;
  }
}

wa.on('ready', async () => {
  console.log('WhatsApp listo. Revisando avisos cada minuto…');
  // Avisos que quedaron a medias si el programa se cerró
  await db.from('avisos_whatsapp').update({ estado: 'PENDIENTE' }).eq('estado', 'ENVIANDO');
  for (;;) { try { await ciclo(); } catch (e) { console.error(e.message); } await espera(60000); }
});

await login();
wa.initialize();
