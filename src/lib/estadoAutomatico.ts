import type { EstadoFicha, RepuestoFicha, ServicioItem } from '@/types';

// Las filas predefinidas sin trabajo realizado no cuentan como servicios agregados.
export function estadoAlGuardar(
  estado: EstadoFicha,
  repuestos: RepuestoFicha[],
  servicios: ServicioItem[],
): EstadoFicha {
  if (estado === 'LISTO' || estado === 'ENTREGADA') return estado;
  const reparacionRealizada = servicios.some(s => s.reparacion === true);
  const tieneTrabajo = repuestos.length > 0 || reparacionRealizada;
  return tieneTrabajo && reparacionRealizada ? 'LISTO' : estado;
}