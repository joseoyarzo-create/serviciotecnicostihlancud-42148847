import { useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { differenceInDays } from 'date-fns';
import type { FichaTecnica } from '@/types';

const norm = (s: string) => s.toUpperCase().replace(/^D-?/, '').replace(/\D/g, '').replace(/^0+/, '');

export default function InventarioLocal({ fichas, onDone }: { fichas: FichaTecnica[]; onDone: () => void }) {
  const { toast } = useToast();
  const listas = useMemo(() => fichas.filter(f => f.estado === 'LISTO'), [fichas]);
  const protegidas = fichas.filter(f => f.estado === 'TALLER' || f.estado === 'ESPERA_REPUESTO').length;
  const [texto, setTexto] = useState('');
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const desdeTexto = (t: string) => {
    setTexto(t);
    const nums = new Set(t.split(/[\s,;]+/).map(norm).filter(Boolean));
    setMarcadas(new Set(listas.filter(f => nums.has(norm(f.numeroServicio || ''))).map(f => f.id)));
  };
  const toggle = (f: FichaTecnica, v: boolean) => {
    const s = new Set(marcadas); v ? s.add(f.id) : s.delete(f.id); setMarcadas(s);
    setTexto(listas.filter(x => s.has(x.id)).map(x => x.numeroServicio).join(', '));
  };
  const aRetirar = listas.filter(f => !marcadas.has(f.id));

  const aplicar = async () => {
    if (!aRetirar.length) return;
    if (!window.confirm(`Se mantendrán ${marcadas.size} listas en el local y ${aRetirar.length} pasarán a ENTREGADA. Las ${protegidas} en reparación no se tocan. ¿Continuar?`)) return;
    setSaving(true);
    const ahora = new Date().toISOString();
    const ids = aRetirar.map(f => f.id);
    for (let i = 0; i < ids.length; i += 200) {
      const { error } = await supabase.from('fichas').update({ cliente_direccion: 'ENTREGADA', fecha_entrega: ahora })
        .in('id', ids.slice(i, i + 200)).eq('cliente_direccion', 'LISTO');
      if (error) { setSaving(false); toast({ title: 'No se pudo actualizar', variant: 'destructive' }); return; }
    }
    setSaving(false);
    toast({ title: 'Inventario actualizado', description: `${ids.length} marcadas como entregadas.` });
    setMarcadas(new Set()); setTexto(''); onDone();
  };

  return (
    <div className="space-y-3">
      <p className="text-xs bg-white border border-orange-200 rounded-lg p-2">🛡️ {protegidas} máquinas en reparación o esperando repuesto están protegidas y no se modifican. Solo se revisan las {listas.length} listas para retirar.</p>
      <Textarea placeholder="Escriba o pegue números de ficha: 102, 105, D-000233" value={texto} onChange={e => desdeTexto(e.target.value)} />
      <div className="max-h-80 overflow-y-auto space-y-1">
        {listas.map(f => (
          <label key={f.id} className="bg-white rounded-lg px-3 py-2 flex items-center gap-2 border border-orange-200 text-sm cursor-pointer">
            <Checkbox checked={marcadas.has(f.id)} onCheckedChange={v => toggle(f, !!v)} />
            <span className="flex-1 truncate"><b>N° {f.numeroServicio}</b> · {f.cliente.nombre} · {f.modeloMaquina}</span>
            <span className="text-xs text-muted-foreground">{differenceInDays(new Date(), new Date(f.fechaReparacion || f.fechaIngreso))} días</span>
          </label>
        ))}
      </div>
      <p className="text-sm">En el local (siguen listas): <b>{marcadas.size}</b> · A marcar como retiradas: <b>{aRetirar.length}</b></p>
      <Button disabled={saving || !aRetirar.length} onClick={aplicar}>{saving ? 'Guardando…' : 'Actualizar inventario: marcar no presentes como entregadas'}</Button>
    </div>
  );
}
