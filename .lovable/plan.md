# Unificación de clientes (bajo costo)

## Lo que ya revisé
- Hay 587 clientes en la base principal.
- Las fichas guardan el nombre y teléfono del cliente dentro de la ficha (no un enlace). Hoy **todos** los nombres que aparecen en fichas ya existen en la base de clientes: no falta ninguno por incorporar.
- No hay nombres repetidos (eso ya se limpió antes).
- Hay **21 teléfonos** que aparecen en más de un cliente: son los únicos candidatos a unir.

## Qué haré (una sola pasada, sin cambiar pantallas ni estructura)
1. Revisar los 21 grupos de teléfono repetido y clasificarlos:
   - Nombre igual o muy parecido (ej. "JUAN PEREZ" / "JUAN PÉREZ S.") → unir (Casos A/B).
   - Nombres totalmente distintos → dejar separados, "pendiente de revisión" (Caso E).
2. Para cada unión confirmada: conservar el cliente más completo, sumar sus puntos, completar dirección si falta, y pasar las recepciones digitales al cliente conservado. Las fichas se actualizan solo en el nombre del cliente para que sigan apareciendo juntas. No se borra ninguna ficha ni recepción.
3. Clientes sin teléfono o con teléfono distinto: no se tocan (Casos C/D).
4. Verificar después que cada ficha y recepción sigue apuntando a un cliente existente.
5. Entregarte el resumen: encontrados, nuevos incorporados (0), duplicados detectados, unidos, separados por teléfono distinto y pendientes de revisión (con la lista de nombres).

## Técnico
- Cambios solo de datos vía SQL (UPDATE clientes/fichas/recepciones, DELETE solo del cliente absorbido tras mover sus referencias). Sin migraciones ni código nuevo. Repetirlo no duplica nada.
