import { test, expect } from 'bun:test';
import { esServicioCobrado, totalServicios, resumenMecanicos } from './stats.ts';

const item = (nombre, precio, cantidad = 1, precioEditado) => ({ nombre, precio, cantidad, precioEditado });
const ficha = (tecnico, estado, repuestos = []) => ({ tecnico, estado, repuestos });

test('total por servicio excluye piezas y respeta cantidad, precio editado y servicio gratuito', () => {
  const f = ficha('JORGE', 'ENTREGADA', [item('servicio tecnico 4', 20000, 2, 25000), item('BUJÍA', 5000), item('SERVICIO DE SOLDADURA', 7000), item('SERVICIO TECNICO GRATUITO 6 MESES', 0), item('PROTECTOR SALVAMANO MS 361', 10000)]);
  expect(totalServicios(f)).toBe(57000);
  expect(esServicioCobrado(item('Mantención', 1))).toBe(true);
  expect(esServicioCobrado(item('flete furgon', 1))).toBe(true);
});

test('cada ficha cuenta una vez, separando reparación, espera, listas y entregadas', () => {
  const fichas = [ficha(' jorge ', 'TALLER'), ficha('JORGE', 'LISTO'), ficha('JORGE', 'ESPERA_REPUESTO'), ficha('JORGE', 'ENTREGADA'), ficha('JEAN', 'ENTREGADA'), ficha('', 'TALLER')];
  const resumen = resumenMecanicos(fichas, []);
  const jorge = resumen.find(r => r.mecanico === 'JORGE');
  expect([jorge.fichasHistorico, jorge.entregadas, jorge.enTaller, jorge.enReparacion, jorge.esperaRepuesto, jorge.listas]).toEqual([4, 1, 3, 1, 1, 1]);
  expect(resumen.reduce((s, r) => s + r.fichasHistorico, 0)).toBe(6);
  expect(resumen.find(r => r.mecanico === 'SIN MECÁNICO ASIGNADO').fichasHistorico).toBe(1);
});

test('total de servicio histórico no se limita al mes seleccionado', () => {
  const antigua = ficha('JEAN', 'ENTREGADA', [item('SERVICIO TECNICO 1', 20000)]);
  const actual = ficha('JEAN', 'LISTO', [item('SERVICIO TECNICO 2', 30000), item('FILTRO', 4000)]);
  const [r] = resumenMecanicos([antigua, actual], [actual]);
  expect([r.totalServicio, r.totalHistorico, r.totalMes, r.fichasMes]).toEqual([50000, 54000, 34000, 1]);
});