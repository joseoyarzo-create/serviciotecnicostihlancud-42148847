CREATE OR REPLACE FUNCTION public.fecha_admite_aviso(_fecha timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT COALESCE(_fecha >= '2026-11-20 00:00:00 America/Santiago'::timestamptz, false)
$$;
REVOKE ALL ON FUNCTION public.fecha_admite_aviso(timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fecha_admite_aviso(timestamptz) TO authenticated, service_role;

DO $$ BEGIN
 IF public.fecha_admite_aviso('2026-11-20 02:59:59+00') THEN RAISE EXCEPTION 'Antes del 20-11-2026 en Chile no admite aviso'; END IF;
 IF NOT public.fecha_admite_aviso('2026-11-20 03:00:00+00') THEN RAISE EXCEPTION 'El 20-11-2026 es inclusivo'; END IF;
 IF NOT public.fecha_admite_aviso('2026-12-06 22:00:00+00') THEN RAISE EXCEPTION 'Las fechas posteriores admiten avisos'; END IF;
 IF public.fecha_admite_aviso(NULL) THEN RAISE EXCEPTION 'Sin fecha no admite avisos'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.encolar_aviso_listo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $function$
DECLARE v_total numeric := 0; v_msg text;
BEGIN
 IF NEW.cliente_direccion IS DISTINCT FROM 'LISTO' THEN RETURN NEW; END IF;
 IF NOT public.fecha_admite_aviso(NEW.fecha_ingreso) THEN RETURN NEW; END IF;
 IF NEW.whatsapp_notificado OR EXISTS (SELECT 1 FROM public.avisos_whatsapp WHERE ficha_id=NEW.id) THEN RETURN NEW; END IF;
 SELECT COALESCE(SUM(COALESCE((r->>'precioEditado')::numeric,(r->>'precio')::numeric,0)*COALESCE((r->>'cantidad')::numeric,1)),0)
 INTO v_total FROM jsonb_array_elements(COALESCE(NEW.repuestos,'[]'::jsonb)) r;
 v_msg := 'Estimado/a ' || NEW.cliente_nombre || ', le informamos que su equipo *' || NEW.modelo_maquina ||
 '* (Servicio N° ' || NEW.numero_boleta || ') se encuentra *listo para retirar* en nuestro taller.' || E'\n\n' ||
 CASE WHEN v_total > 0 THEN '💰 *Valor total a cancelar: $' || replace(to_char(v_total,'FM999G999G999'),',','.') || '*' || E'\n\n' ELSE '' END ||
 '📍 Pudeto 351, Ancud' || E'\n' || '📞 +56 65 2622214' || E'\n\n' ||
 'Horario de atención:' || E'\n' || 'Lunes a Viernes: 09:00 - 13:00 | 14:30 - 18:30 hrs.' || E'\n' || 'Sábado: 09:00 - 13:00 hrs.' || E'\n\n' ||
 'Recuerde que la reparación cuenta con garantía de 20 días desde la fecha de retiro.' || E'\n\n' ||
 'STIHL ANCUD - Comercial Sotavento Ltda.' || E'\n\n' ||
 '📄 Vea su ficha técnica aquí:' || E'\n' || 'https://serviciotecnicostihlancud.lovable.app/f/' || NEW.public_token;
 INSERT INTO public.avisos_whatsapp(ficha_id,cliente_nombre,telefono,modelo,mensaje)
 VALUES(NEW.id,NEW.cliente_nombre,COALESCE(NEW.cliente_telefono,''),NEW.modelo_maquina,v_msg)
 ON CONFLICT(ficha_id) DO NOTHING;
 RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.encolar_aviso_listo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.encolar_aviso_listo() TO authenticated, service_role;