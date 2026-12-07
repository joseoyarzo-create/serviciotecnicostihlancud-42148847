import type { EstadoFicha, RepuestoFicha, ServicioItem } from '@/types';

// Basta un repuesto agregado o una reparación marcada; los estados finales se conservan.
export function estadoAlGuardar(
  estado: EstadoFicha,
  repuestos: RepuestoFicha[],
  servicios: ServicioItem[],
): EstadoFicha {
  if (estado === 'LISTO' || estado === 'ENTREGADA') return estado;
  const reparacionRealizada = servicios.some(s => s.reparacion === true);
  if (reparacionRealizada || repuestos.length > 0) return 'LISTO';
  return estado;
}
