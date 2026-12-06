import type { EstadoFicha, RepuestoFicha, ServicioItem } from '@/types';

// Desde TALLER basta un repuesto agregado o una reparación marcada para pasar a LISTO.
// En ESPERA_REPUESTO el repuesto puede estar solo encargado, así que exige reparación marcada.
export function estadoAlGuardar(
  estado: EstadoFicha,
  repuestos: RepuestoFicha[],
  servicios: ServicioItem[],
): EstadoFicha {
  if (estado === 'LISTO' || estado === 'ENTREGADA') return estado;
  const reparacionRealizada = servicios.some(s => s.reparacion === true);
  if (reparacionRealizada) return 'LISTO';
  if (estado === 'TALLER' && repuestos.length > 0) return 'LISTO';
  return estado;
}
