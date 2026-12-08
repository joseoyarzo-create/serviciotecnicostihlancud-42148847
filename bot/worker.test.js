import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarTelefono, diaChile, limiteDiario, contarEnviados, enviarAviso } from './worker.js';

test('normaliza los tres formatos de teléfono móvil chileno', () => {
  for (const n of ['+56 9 1234 5678', '912345678', '12345678']) assert.equal(normalizarTelefono(n), '56912345678');
  assert.equal(normalizarTelefono('123'), null);
});
test('límite diario por defecto: 40 mensajes', () => {
  assert.equal(limiteDiario(undefined), 40);
  assert.equal(limiteDiario('no'), 40);
  assert.equal(limiteDiario(0), 40);
  assert.equal(limiteDiario('12'), 12);
  assert.equal(limiteDiario(80), 40);
});
test('confirmaciones manuales no consumen los 40 avisos automáticos', () => {
  const enviado_at = '2026-12-08T15:00:00Z';
  const automaticos = Array.from({ length: 39 }, (_, i) => ({ id: String(i), enviado_at, error: null }));
  const manuales = Array.from({ length: 25 }, (_, i) => ({ id: 'manual' + i, enviado_at, error: 'Confirmado a mano' }));
  assert.equal(contarEnviados([...automaticos, ...manuales], {}, '2026-12-08'), 39);
  assert.equal(contarEnviados([...automaticos, ...manuales], { ultimo: { enviado_at } }, '2026-12-08'), 40);
});
test('comprobante automático sigue contando aunque la web confirme el mismo aviso', () => {
  const enviado_at = '2026-12-08T15:00:00Z';
  assert.equal(contarEnviados([{ id: 'a', enviado_at, error: 'Confirmado a mano' }], { a: { enviado_at } }, '2026-12-08'), 1);
});
test('reiniciar el bot no reinicia el límite de envíos del día', () => {
  const enviado_at = '2026-12-05T01:00:00Z';
  assert.equal(diaChile(new Date(enviado_at)), '2026-12-04');
  assert.equal(contarEnviados([{ id: 'a', enviado_at }], { a: { enviado_at }, b: { enviado_at } }, '2026-12-04'), 2);
});
function fakeDb({ reservado = true, falloNube = false } = {}) {
  const writes = [];
  return { writes, from(table) {
    let patch;
    const query = { update(v) { patch = v; writes.push({ table, patch }); return query; }, eq() { return query; },
      select() { return Promise.resolve({ data: reservado ? [{ id: 'a' }] : [], error: null }); },
      then(resolve, reject) { return Promise.resolve({ data: null, error: falloNube && patch.estado === 'ENVIADO' ? new Error('sin conexión') : null }).then(resolve, reject); } };
    return query;
  } };
}
const aviso = { id: 'a', ficha_id: 'f', telefono: '912345678', mensaje: 'Equipo listo', intentos: 0 };
test('envía el mensaje preparado y registra fecha en aviso y ficha', async () => {
  const db = fakeDb(); const comprobantes = {}; let guardado = false; let enviado;
  const wa = { getNumberId: async n => ({ _serialized: n + '@c.us' }), sendMessage: async (id, msg) => { enviado = [id, msg]; return {}; } };
  assert.equal(await enviarAviso({ db, wa, aviso, comprobantes, guardar: () => { guardado = true; } }), true);
  assert.deepEqual(enviado, ['56912345678@c.us', 'Equipo listo']);
  assert.equal(guardado, true);
  const ficha = db.writes.find(w => w.table === 'fichas');
  assert.equal(ficha.patch.whatsapp_notificado, true);
  assert.equal(ficha.patch.whatsapp_notificado_at, comprobantes.a.enviado_at);
});
test('una reserva perdida impide enviar dos veces', async () => {
  let envios = 0;
  await enviarAviso({ db: fakeDb({ reservado: false }), wa: { sendMessage: async () => { envios++; } }, aviso, comprobantes: {}, guardar() {} });
  assert.equal(envios, 0);
});
test('un fallo de nube después del envío no produce un duplicado al reintentar', async () => {
  const comprobantes = {}; let envios = 0;
  const wa = { getNumberId: async () => ({ _serialized: 'n' }), sendMessage: async () => { envios++; return {}; } };
  await assert.rejects(enviarAviso({ db: fakeDb({ falloNube: true }), wa, aviso, comprobantes, guardar() {} }));
  await enviarAviso({ db: fakeDb(), wa, aviso, comprobantes, guardar() {} });
  assert.equal(envios, 1);
});
test('fallo de WhatsApp queda en ERROR y no registra envío en la ficha', async () => {
  const db = fakeDb();
  await enviarAviso({ db, wa: { getNumberId: async () => null }, aviso, comprobantes: {}, guardar() {} });
  assert.equal(db.writes.at(-1).patch.estado, 'ERROR');
  assert.equal(db.writes.some(w => w.table === 'fichas'), false);
});
