// Reglas de envío aisladas para probarlas sin contactar WhatsApp.
export const esperar = ms => new Promise(resolve => setTimeout(resolve, ms));
export function normalizarTelefono(tel) {
  const d = String(tel || '').replace(/\D/g, '');
  if (/^569\d{8}$/.test(d)) return d;
  if (/^9\d{8}$/.test(d)) return '56' + d;
  if (/^\d{8}$/.test(d)) return '569' + d;
  return null;
}
export function diaChile(fecha = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(fecha);
}
export function limiteDiario(valor) {
  const n = Number(valor ?? 40);
  return Number.isInteger(n) && n > 0 ? Math.min(n, 40) : 40;
}
export function contarEnviados(registros, comprobantes, dia = diaChile()) {
  const ids = new Set(registros.filter(r => r.error !== 'Confirmado a mano' && r.enviado_at && diaChile(new Date(r.enviado_at)) === dia).map(r => r.id));
  for (const [id, r] of Object.entries(comprobantes)) {
    if (diaChile(new Date(r.enviado_at)) === dia) ids.add(id);
  }
  return ids.size;
}
function comprobar(result) { if (result.error) throw result.error; return result.data; }
export async function registrarEnviado(db, aviso, enviado_at) {
  comprobar(await db.from('avisos_whatsapp').update({ estado: 'ENVIADO', enviado_at, error: null }).eq('id', aviso.id));
  comprobar(await db.from('fichas').update({ whatsapp_notificado: true, whatsapp_notificado_at: enviado_at }).eq('id', aviso.ficha_id));
}
export async function enviarAviso({ db, wa, aviso, comprobantes, guardar }) {
  const previo = comprobantes[aviso.id];
  if (previo) {
    await registrarEnviado(db, aviso, previo.enviado_at);
    return false; // WhatsApp ya aceptó este mensaje; solo sincronizar, nunca reenviarlo.
  }
  const num = normalizarTelefono(aviso.telefono);
  if (!num) {
    comprobar(await db.from('avisos_whatsapp').update({ estado: 'ERROR', error: 'Teléfono móvil chileno inválido o vacío' }).eq('id', aviso.id).eq('estado', 'PENDIENTE'));
    return false;
  }
  const reservado = comprobar(await db.from('avisos_whatsapp').update({ estado: 'ENVIANDO', intentos: (aviso.intentos || 0) + 1 }).eq('id', aviso.id).eq('estado', 'PENDIENTE').select('id'));
  if (!reservado?.length) return false;
  let aceptado = false;
  try {
    const id = await wa.getNumberId(num);
    if (!id) throw new Error('El número no tiene WhatsApp');
    const mensaje = await wa.sendMessage(id._serialized, aviso.mensaje);
    aceptado = true;
    const enviado_at = new Date().toISOString();
    comprobantes[aviso.id] = { ficha_id: aviso.ficha_id, enviado_at, mensaje_id: mensaje?.id?._serialized ?? null };
    guardar(comprobantes); // Guardar localmente antes de sincronizar con la nube.
    await registrarEnviado(db, aviso, enviado_at);
    return true;
  } catch (error) {
    if (aceptado) throw error; // No convertir un envío aceptado en un error reintentable.
    comprobar(await db.from('avisos_whatsapp').update({ estado: 'ERROR', error: 'Revise el chat antes de reintentar: ' + String(error.message || error).slice(0, 150) }).eq('id', aviso.id));
    return false;
  }
}
