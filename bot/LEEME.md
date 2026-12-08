# WhatsApp automático del taller

## Instalar una sola vez — Windows 10/11 de 64 bits
1. Descargue el ZIP en el PC del taller. Pulse **Extraer todo**; no lo abra directamente dentro del ZIP.
2. Dentro de la carpeta extraída, haga doble clic en **INSTALAR_INICIO_AUTOMATICO.bat**.
3. Ingrese el usuario y contraseña que usa para entrar a la aplicación. El instalador descarga lo necesario; no tiene que instalar Node ni escribir comandos.
4. Elija **Código QR** o **Número de teléfono** y use el WhatsApp de la empresa:
   - **QR:** en el celular, WhatsApp → Dispositivos vinculados → Vincular dispositivo, y escanee el QR que aparece en el PC. No se descarga el QR.
   - **Número:** ingrese el número de la empresa. El código aparece en el PC; en el celular, WhatsApp → Dispositivos vinculados → Vincular dispositivo → Vincular con número de teléfono, e introduzca ese código. No es un SMS; la notificación puede no aparecer.
5. Espere el mensaje **WhatsApp quedó vinculado**. Desde ese momento el programa trabaja sin abrir ventanas y arranca solo cada vez que entra a Windows con **ese mismo usuario de Windows**.

No necesita Telegram. Los mensajes salen desde el número de WhatsApp que usted vincula, no desde la cuenta del usuario que guarda la ficha. Vincule solamente una instalación en el PC del local.

## Uso diario
- Al guardar una ficha con un repuesto o servicio y al menos una casilla de **Reparación/Cambio** realizada, pasa a **Listo para retirar**. Las fichas listas o entregadas conservan su estado.
- El programa envía el aviso al cliente con el enlace de la ficha PDF. No necesita que nadie pulse un enlace ni mantenga abierta la aplicación web.
- El PC debe estar encendido, con internet y con la sesión de Windows iniciada. Si está apagado, los avisos esperan hasta que vuelva a iniciarse. El celular no sustituye al PC.
- La revisión de pendientes ocurre cada minuto, con pausas de 30–90 segundos y un máximo de **40 avisos automáticos por día**, según la hora de Chile. Los avisos confirmados a mano desde la web no consumen este cupo. Los comprobantes automáticos siguen contando tras reiniciar, sin duplicarse. Una cola grande tarda más; no se garantiza envío inmediato.
- El panel **Avisos de WhatsApp** conserva los recordatorios, la pausa, los errores, los reintentos y el envío manual. **Enviado** significa que WhatsApp aceptó el envío; no confirma lectura ni entrega al teléfono.
- Los avisos ya pendientes antes de instalar también se enviarán. Revise el panel; si alguno ya fue enviado a mano, confírmelo como enviado antes de activar el programa.
- Si un envío quedó interrumpido, revise el chat antes de reintentar: no siempre se puede saber si WhatsApp alcanzó a recibirlo. Los comprobantes locales evitan reenviar mensajes aceptados si falla la actualización en la nube.

## Volver a vincular o detener
- Si WhatsApp cierra la sesión, ejecute otra vez el instalador. No tiene que configurar Telegram.
- Para pausar mensajes temporalmente use **Envío automático** en la aplicación.
- Para quitar el arranque con Windows, ejecute **DESINSTALAR_INICIO_AUTOMATICO.bat**. Si desea cerrar también la sesión, quite el dispositivo en WhatsApp → Dispositivos vinculados.
- El programa instalado y sus registros quedan en `%LOCALAPPDATA%\WhatsAppTaller`. La contraseña está cifrada para el usuario de Windows que hizo la instalación. No comparta esa carpeta: contiene una sesión de WhatsApp y datos privados.

## Riesgo y comprobaciones pendientes
Es una herramienta **no oficial** basada en whatsapp-web.js, gratuita y sin WhatsApp Business API. Las pausas no garantizan evitar bloqueos: WhatsApp puede suspender el número o cambiar su funcionamiento. Envíe solo avisos esperados por clientes que aceptaron este contacto. Ninguna automatización no oficial puede prometer riesgo cero.

Las reglas de guardado y el tratamiento de envíos se prueban con pruebas automáticas. La instalación, el arranque real de Windows, el QR/código y el primer envío requieren probarse en el PC y con el teléfono del taller; no se han comprobado físicamente desde aquí. No se modifica ni elimina ninguna ficha histórica.

## Actualizar el límite sin perder la sesión
Cierre el bot antes de actualizar. Extraiga el ZIP actualizado y ejecute el instalador. Conserve la carpeta de sesión y `comprobantes.json`: no los borre. La nueva regla se aplica al programa del PC, no basta con actualizar la web.
