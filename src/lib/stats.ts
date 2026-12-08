import type { FichaTecnica, RepuestoFicha } from '@/types';

// Los servicios facturados son ítems de la tabla de repuestos, no las casillas de revisión.
export function esServicioCobrado(item: Pick<RepuestoFicha, 'nombre'>): boolean {
  const nombre = item.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
  return /^(SERVICIO(?:\b|\d)|MANTENCION\b|MANTENIMIENTO\b|MANO DE OBRA\b|FLETE\b|SOLDADURA\b)/.test(nombre);
}

export const totalFicha = (f: FichaTecnica) =>
  f.repuestos.reduce((s, r) => s + (r.precioEditado ?? r.precio) * r.cantidad, 0);

export const totalServicios = (f: FichaTecnica) =>
  f.repuestos.filter(esServicioCobrado).reduce((s, r) => s + (r.precioEditado ?? r.precio) * r.cantidad, 0);

export function contarEstados(fichas: FichaTecnica[]) {
  const entregadas = fichas.filter(f => f.estado === 'ENTREGADA').length;
  return {
    fichasHistorico: fichas.length,
    entregadas,
    enTaller: fichas.length - entregadas,
    enReparacion: fichas.filter(f => f.estado === 'TALLER').length,
    esperaRepuesto: fichas.filter(f => f.estado === 'ESPERA_REPUESTO').length,
    listas: fichas.filter(f => f.estado === 'LISTO').length,
  };
}

export function resumenMecanicos(fichas: FichaTecnica[], monthlyFichas: FichaTecnica[]) {
  const nombre = (f: FichaTecnica) => (f.tecnico || '').trim().toUpperCase() || 'SIN MECÁNICO ASIGNADO';
  return [...new Set(fichas.map(nombre))].sort().map(mecanico => {
    const historicas = fichas.filter(f => nombre(f) === mecanico);
    const mes = monthlyFichas.filter(f => nombre(f) === mecanico);
    return {
      mecanico,
      totalHistorico: historicas.reduce((s, f) => s + totalFicha(f), 0),
      totalServicio: historicas.reduce((s, f) => s + totalServicios(f), 0),
      totalMes: mes.reduce((s, f) => s + totalFicha(f), 0),
      fichasMes: mes.length,
      ...contarEstados(historicas),
    };
  });
}