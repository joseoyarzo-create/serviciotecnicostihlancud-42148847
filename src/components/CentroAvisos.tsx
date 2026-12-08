import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Bell, ChevronDown, ChevronUp, RotateCcw, Edit, Send, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface Aviso {
  id: string; ficha_id: string; cliente_nombre: string; telefono: string; modelo: string;
  mensaje: string; estado: string; error: string | null; enviado_at: string | null; created_at: string;
}

const ESTADO_TXT: Record<string, string> = { PENDIENTE: 'En cola', ENVIANDO: 'Enviando…', ENVIADO: 'Enviado', ERROR: 'Error' };

export default function CentroAvisos({ recordatorios, totalRecordatorios, inventario }: { recordatorios: ReactNode; totalRecordatorios: number; inventario?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [botActivo, setBotActivo] = useState(true);
  const [manualAbierto, setManualAbierto] = useState<string | null>(null);
  const { toast } = useToast();

  const cargar = useCallback(async () => {
    const { data } = await supabase.from('avisos_whatsapp').select('*').order('created_at', { ascending: false }).limit(50);
    setAvisos((data as Aviso[]) || []);
    const { data: cfg } = await supabase.from('configuracion').select('valor').eq('id', 'whatsapp_bot_activo').maybeSingle();
    setBotActivo(cfg?.valor ?? true);
  }, []);

  useEffect(() => { cargar(); const t = setInterval(cargar, 30000); return () => clearInterval(t); }, [cargar]);

  const reintentar = async (id: string) => {
    const { error } = await supabase.from('avisos_whatsapp').update({ estado: 'PENDIENTE', error: null }).eq('id', id).eq('estado', 'ERROR');
    if (error) { toast({ title: 'No se pudo reintentar', variant: 'destructive' }); return; }
    cargar();
  };
  const toggleBot = async (v: boolean) => {
    setBotActivo(v);
    const { error } = await supabase.from('configuracion').upsert({ id: 'whatsapp_bot_activo', valor: v });
    if (error) { setBotActivo(!v); toast({ title: 'No se pudo cambiar el envío automático', variant: 'destructive' }); }
  };
  const abrirManual = (a: Aviso) => {
    window.open(buildWhatsAppUrl(a.telefono, a.mensaje), '_blank', 'noopener,noreferrer');
    setManualAbierto(a.id);
  };
  const marcarManual = async (a: Aviso) => {
    const ahora = new Date().toISOString();
    const { data, error } = await supabase.from('avisos_whatsapp').update({ estado: 'ENVIADO', enviado_at: ahora, error: 'Confirmado a mano' }).eq('id', a.id).in('estado', ['PENDIENTE', 'ERROR']).select('id');
    if (error || !data?.length) { toast({ title: 'No se pudo confirmar', description: 'El aviso puede estar enviándose. Actualice y revise el chat.', variant: 'destructive' }); cargar(); return; }
    const { error: fichaError } = await supabase.from('fichas').update({ whatsapp_notificado: true, whatsapp_notificado_at: ahora }).eq('id', a.ficha_id);
    if (fichaError) toast({ title: 'Envío confirmado', description: 'No se pudo actualizar la fecha en la ficha.', variant: 'destructive' });
    setManualAbierto(null);
    cargar();
  };

  const porAvisar = avisos.filter(a => a.estado !== 'ENVIADO').length;
  const visibles = avisos.filter(a => a.estado !== 'ENVIADO' || (a.enviado_at && Date.now() - new Date(a.enviado_at).getTime() < 3 * 86400000));
  if (!inventario && porAvisar === 0 && totalRecordatorios === 0 && visibles.length === 0) return null;

  return (
    <section className="mb-8 animate-fade-in">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center justify-between rounded-xl border-2 border-orange-300 bg-orange-50 px-4 py-3 text-left hover:bg-orange-100 transition-colors">
        <div className="flex items-center gap-2 flex-wrap">
          <Bell className="h-5 w-5 text-orange-600" />
          <span className="text-base font-bold text-orange-800">Avisos de WhatsApp</span>
          <span className="bg-orange-500 text-white text-xs font-bold rounded-full px-2 py-0.5">{porAvisar} por avisar · {totalRecordatorios} recordatorios</span>
        </div>
        {open ? <ChevronUp className="h-5 w-5 text-orange-600" /> : <ChevronDown className="h-5 w-5 text-orange-600" />}
      </button>
      {open && (
        <div className="border-2 border-t-0 border-orange-300 rounded-b-xl bg-orange-50 p-3">
          <Tabs defaultValue="listos">
            <TabsList>
              <TabsTrigger value="listos">Listos para retirar ({porAvisar})</TabsTrigger>
              <TabsTrigger value="recordatorios">Sin retirar +7 días ({totalRecordatorios})</TabsTrigger>
              {inventario && <TabsTrigger value="inventario">Inventario en local</TabsTrigger>}
            </TabsList>
            <TabsContent value="listos" className="space-y-2">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Switch checked={botActivo} onCheckedChange={toggleBot} /> Envío automático {botActivo ? 'activado' : 'pausado'} (programa del computador del local)
              </label>
              {visibles.length === 0 && <p className="text-sm text-muted-foreground p-2">No hay avisos.</p>}
              {visibles.map(a => (
                <div key={a.id} className="bg-white rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center gap-2 border border-orange-200">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{a.cliente_nombre}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.modelo} · {a.telefono || 'sin teléfono'} · <b>{ESTADO_TXT[a.estado] ?? a.estado}</b>
                      {a.enviado_at && ` ${format(new Date(a.enviado_at), "d MMM HH:mm", { locale: es })}`}
                      {a.estado === 'ERROR' && a.error && <span className="text-destructive"> — {a.error}</span>}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {a.estado === 'ERROR' && <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => reintentar(a.id)}><RotateCcw className="h-3.5 w-3.5" />Reintentar</Button>}
                    {(a.estado === 'PENDIENTE' || a.estado === 'ERROR') && a.telefono && <Button size="sm" variant="outline" className="h-8 gap-1" title="Abrir WhatsApp; confirme después de enviar" onClick={() => abrirManual(a)}><Send className="h-3.5 w-3.5" />A mano</Button>}
                    {(a.estado === 'PENDIENTE' || a.estado === 'ERROR') && <Button size="sm" variant="outline" className="h-8" title="Confirmar que ya envió este aviso por WhatsApp" aria-label={`Confirmar envío a ${a.cliente_nombre}`} onClick={() => { if (window.confirm('¿Confirma que ya envió este mensaje por WhatsApp?')) marcarManual(a); }}><Check className="h-3.5 w-3.5" />{manualAbierto === a.id && <span>Confirmar envío</span>}</Button>}
                    <Button size="sm" variant="outline" className="h-8" asChild><Link to={`/ficha-tecnica/${a.ficha_id}`}><Edit className="h-3.5 w-3.5" /></Link></Button>
                  </div>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="recordatorios">{recordatorios}</TabsContent>
            {inventario && <TabsContent value="inventario">{inventario}</TabsContent>}
          </Tabs>
        </div>
      )}
    </section>
  );
}
