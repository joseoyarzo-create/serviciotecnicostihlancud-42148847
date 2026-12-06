import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoAlGuardar } from './estadoAutomatico.ts';
const pieza = { id: '1', codigo: '001', nombre: 'BUJÍA', precio: 1000, cantidad: 1 };
const servicio = { nombre: 'LIMPIEZA DEL EQUIPO', revision: true, reparacion: false };
describe('Estado al guardar la ficha', () => {
  test('repuesto y reparación realizada pasan a LISTO', () => {
    assert.equal(estadoAlGuardar('TALLER', [pieza], [{ ...servicio, reparacion: true }]), 'LISTO');
  });
  test('un servicio realizado sin repuestos pasa a LISTO', () => {
    assert.equal(estadoAlGuardar('TALLER', [], [{ ...servicio, reparacion: true }]), 'LISTO');
  });
  test('un repuesto agregado basta para pasar a LISTO', () => {
    assert.equal(estadoAlGuardar('TALLER', [pieza], [servicio]), 'LISTO');
  });
  test('en espera de repuesto, el repuesto solo no termina la ficha', () => {
    assert.equal(estadoAlGuardar('ESPERA_REPUESTO', [pieza], [servicio]), 'ESPERA_REPUESTO');
  });
  test('filas predeterminadas sin trabajo no terminan la ficha', () => {
    assert.equal(estadoAlGuardar('TALLER', [], [servicio]), 'TALLER');
  });
  test('una reparación terminada deja de esperar repuestos', () => {
    assert.equal(estadoAlGuardar('ESPERA_REPUESTO', [pieza], [{ ...servicio, reparacion: true }]), 'LISTO');
  });
  test('LISTO se conserva', () => { assert.equal(estadoAlGuardar('LISTO', [], []), 'LISTO'); });
  test('ENTREGADA nunca retrocede', () => {
    assert.equal(estadoAlGuardar('ENTREGADA', [pieza], [{ ...servicio, reparacion: true }]), 'ENTREGADA');
  });
});
