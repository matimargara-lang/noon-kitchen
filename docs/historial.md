# Noon Kitchen — Historial

Versiones de la ERS y lo que dejó de estar vigente. No hace falta leerlo para programar.

## Versiones de la ERS

| Versión | Fecha | Cambios |
| --- | --- | --- |
| 1.45 | 31/12/2026 | Termina la fase 6: adapter de Resend, probado contra un servidor falso (D-74). Un email reintentado ya no puede llegar dos veces (D-64). Se cierra P-17 y se suma R-12. |
| 1.44 | 31/12/2026 | Empieza la fase 6: adapter de Mercado Pago y recepción de sus avisos, probados contra un servidor falso (D-71 a D-73). No se crea una cuenta de desarrollador, así que RF-82 no se hace y cambia D-14. Se suma R-11. |
| 1.43 | 29/12/2026 | Termina la fase 5: reembolsos fallidos, recordatorios, platos no disponibles, días con pedidos que el local no abre y la bandeja de emails de la demo (RF-31, RF-34 a RF-38, RF-60 a RF-62 y RF-83). Se suman D-63 a D-70. `orders` pasa a usar `identity`, y `notifications` tiene su primera tabla. La línea de pedido ya no guarda a cuál reemplaza: no hacía falta. `/mis-pedidos/:id` no se hace, porque todo se resuelve en la lista. |
| 1.42 | 29/12/2026 | El cliente cambia el turno de un pedido hasta las 11:00 del mismo día (RF-33). Se suma D-62. El cambio va en la lista de pedidos y no en el detalle. |
| 1.41 | 29/12/2026 | Empieza la fase 5: el cliente cancela un pedido hasta las 11:00 del mismo día y se le devuelve solo ese (RF-30, RF-32 y parte de RF-31). Se suma D-61. La cancelación va en la lista de pedidos y no en el detalle. |
| 1.40 | 29/12/2026 | Termina la fase 4: la cocina ve qué preparar y marca los pedidos listos, los que nadie retira se marcan solos y el mostrador registra ventas con el mismo stock que la web (RF-42 a RF-44 y RF-50 a RF-52). La demo suma la cocina y entrega a cualquier hora. Se agregan D-56 a D-60 y P-18; D-39 pasa a contar también lo vendido. |
| 1.39 | 29/12/2026 | Empieza la fase 4: el mostrador busca un pedido por su código y lo entrega (RF-40 y RF-41, sin el control de «listo»). La demo suma ese rol. Se agregan D-54 y D-55. |
| 1.38 | 29/12/2026 | Se publica con la aplicación terminada, en la fase 7, y no al cerrar la fase 3 (D-17). La fase 3 queda hecha. D-27 pasa al historial: la había reemplazado D-39. |
| 1.37 | 29/12/2026 | Queda listo para publicar en Vercel: dos servicios en un proyecto, intentos contados en la base, tareas con clave y renovación diaria (RF-81). Se suman D-50 a D-53; cambian D-16, R-08 y la medida de RNF-08. Se cierran P-14 y P-15. |
| 1.36 | 29/12/2026 | Una pantalla de la demo lanza 20 compras a la vez sobre la última vianda y muestra que solo una la consigue (RF-84). Se suma D-49. |
| 1.35 | 29/12/2026 | La demo tiene datos de ejemplo y un comando que los vuelve a su estado inicial (RF-81). Se suman D-47 y D-48. |
| 1.34 | 29/12/2026 | Se puede entrar a la demo como cliente o administrador sin registrarse, y todas las pantallas avisan que es una demo (RF-80 y RF-85). Se suman D-45 y D-46. |
| 1.33 | 29/12/2026 | El administrador cambia el porcentaje guardado para el mostrador, y la portada y el pie muestran el horario configurado (RF-13 y RF-15). Se suma D-44. |
| 1.32 | 29/12/2026 | Se puede pagar con un pago simulado, y cada pedido confirmado tiene su código (RF-23 a RF-27). Se suman D-41, D-42 y D-43. `payments` ya no avisa con un evento y las tareas no usan `@nestjs/schedule`. |
| 1.31 | 29/12/2026 | La bandeja 3D pasa de tres menús de ejemplo a cinco, uno por día (D-33). |
| 1.30 | 29/12/2026 | Se puede armar el pedido, elegir los turnos y ver las condiciones en la web (RF-20, RF-21, RF-22). Se suma D-40. |
| 1.29 | 29/12/2026 | La API guarda compras y ocupa viandas y turnos por 10 minutos (RF-20, RF-21, RF-27). Se suman RN-39, D-38 y D-39. El turno deja de ser una tabla: se guarda el horario de cada día. |
| 1.28 | 29/12/2026 | El administrador configura los turnos de retiro (RF-15), con la regla para los días con pedidos (RN-38) y la decisión de calcularlos (D-37). La pantalla de configuración pasa a ser parte de «Local». |
| 1.27 | 29/12/2026 | El menú muestra la foto de cada plato (RF-16). |
| 1.26 | 29/12/2026 | La foto de cada plato es obligatoria (RN-37). |
| 1.25 | 29/12/2026 | Las fotos de los platos se guardan en PostgreSQL (D-36). |
| 1.24 | 28/12/2026 | Termina la fase 2 y empieza la 3. |
| 1.23 | 28/12/2026 | El menú de los días que ya pasaron no se cambia (RN-36), y la semana se arma en un tablero (D-35). |
| 1.22 | 28/12/2026 | El administrador pasa de cuatro pantallas a dos: Menú y Local (D-34). |
| 1.21 | 28/12/2026 | Pantallas de cuenta y del administrador con el diseño nuevo; el plato que se edita está en la dirección; revisión de accesibilidad (RNF-07). |
| 1.20 | 28/12/2026 | Portada con bandeja 3D, menú en tarjetas y «¿Cómo funciona?» (D-33). |
| 1.19 | 28/12/2026 | Identidad visual y componentes reutilizables (D-32). |
| 1.18 | 28/12/2026 | Recuperar la contraseña (RF-05, D-31). Se abre P-17. |
| 1.17 | 28/12/2026 | Cuentas del equipo por invitación (RF-04, D-30). |
| 1.16 | 28/12/2026 | Menú público con filtros (RF-16, RF-17, D-29). |
| 1.15 | 28/12/2026 | Feriados y otros días sin atención (RF-14, D-28). |
| 1.14 | 28/12/2026 | Pantalla del menú semanal (RF-11, RF-12). Se decide quién lleva la cuenta de viandas tomadas (D-27). |
| 1.13 | 28/12/2026 | Cambios en un menú publicado (RN-33 a RN-35). Se resuelve P-16. |
| 1.12 | 28/12/2026 | Menú semanal en la API, con precio y stock por día (D-26). Se abre P-16. |
| 1.11 | 28/12/2026 | Pantalla de platos para el administrador (RF-10). |
| 1.10 | 28/12/2026 | Platos en la API, con los alérgenos siempre declarados (D-25). |
| 1.9 | 27/12/2026 | Pantallas para crear una cuenta e iniciar sesión, con React Router (D-24). |
| 1.8 | 27/12/2026 | Registro y sesiones en la API, con cookie `HttpOnly` (D-23). Se abre P-15. |
| 1.7 | 27/12/2026 | El primer administrador se crea con un comando (D-22). |
| 1.6 | 27/12/2026 | Termina la fase 1 y empieza la 2. |
| 1.5 | 27/12/2026 | Permisos por rol en la API: rutas cerradas por defecto (D-21). |
| 1.4 | 27/12/2026 | Empieza la fase 1. Un repositorio con varios paquetes (D-20). |
| 1.3 | 26/12/2026 | Volumen adaptado a los planes gratis (D-19): de 120 a 60 viandas por día y de 12 a 4 pedidos por turno. |
| 1.2 | 26/12/2026 | Modo demo (RF-80 a RF-85, RNF-08) y publicación con planes gratis: D-17 reemplaza a D-15. |
| 1.1 | 26/12/2026 | Se trabaja en localhost, con Vercel opcional: D-15 y D-16 reemplazan a D-13 y D-12. |
| 1.0 | 26/12/2026 | Pantallas, servicios, consumo, fases, riesgos y hosting. Se suman RF-05 y RF-38. |
| 0.5 | 26/12/2026 | Modelo de datos, estados y tablas de cada módulo. |
| 0.4 | 26/12/2026 | Arquitectura, stack y decisiones técnicas (D-09 a D-12). Se abre P-13. |
| 0.3 | 26/12/2026 | Se resuelven P-01 a P-12 con respuestas simuladas del cliente. |
| 0.2 | 26/12/2026 | Primera carga con lo relevado en la entrevista. |
| 0.1 | 26/12/2026 | Plantilla. |

## Preguntas resueltas

| Id | Pregunta | Respuesta | Quedó en |
| --- | --- | --- | --- |
| P-01 | ¿Desde cuándo se reserva la semana siguiente? | Desde que se publica el menú. | RN-26 |
| P-02 | ¿Lo guardado para el mostrador se libera para la web? | No, nunca. | RN-27 |
| P-03 | ¿Hay un máximo de viandas por pedido? | Sí, 10. | RN-28 |
| P-04 | ¿Cuánto se guardan las viandas mientras se paga? | 10 minutos. | RN-29, RF-27 |
| P-05 | ¿Cuándo se manda el recordatorio? | 60 minutos antes del turno. | Parámetros (9) |
| P-06 | ¿Qué otros reportes hacen falta? | Ventas por período y viandas sobrantes. | RF-72, RF-73 |
| P-07 | ¿Quién paga la diferencia al cambiar de plato? | El local, si es más caro; si es más barato, se devuelve. | RN-30 |
| P-08 | ¿Quién marca un pedido como listo? | La cocina; el cliente lo ve en la web. | RN-31, RF-52 |
| P-09 | ¿Cómo se redondea el 30 %? | Hacia arriba. | RN-18 |
| P-10 | ¿La tarjeta se procesa por Mercado Pago? | Sí. | RN-06, D-08 |
| P-11 | ¿Qué pasa si el local no abre un día con reservas? | Reembolso total y aviso por email. | RN-32, RF-37, RF-62 |
| P-12 | ¿Qué rendimiento, disponibilidad y accesibilidad se esperan? | Se fijaron tres métricas. | RNF-05 a RNF-07 |
| P-13 | ¿Dónde se hospeda la aplicación? | En Vercel, con la base en Neon. | D-17 |
| P-14 | En Vercel, ¿el frontend lo entrega NestJS o se publica como archivos estáticos aparte? | Aparte, en el mismo proyecto y con la misma dirección. | D-50 |
| P-15 | ¿Dónde se cuentan los intentos de inicio de sesión? | En PostgreSQL. | D-51 |
| P-16 | ¿Qué se puede cambiar de un menú ya publicado? | Todo, sin tocar lo que ya se reservó. | RN-33, RN-34, RN-35 |
| P-17 | En Vercel, ¿cómo se asegura que salga un email que se envía después de responder? | Pidiéndole a Vercel que la función siga encendida hasta que salga. | D-31 |

## Requerimientos que no se hacen

| Id | Requerimiento | Motivo |
| --- | --- | --- |
| RF-82 | Elegir en la demo entre un pago simulado y Mercado Pago de prueba, en `/demo/pago/:id`. | Necesita una cuenta de desarrollador de Mercado Pago, que se decidió no crear (D-71). |

## Decisiones reemplazadas

| Id | Decisión | Por qué se dejó | Reemplazada por |
| --- | --- | --- | --- |
| D-12 | Tareas programadas con pg-boss. | Necesita un servidor siempre encendido, y Vercel no lo ofrece. | D-16 |
| D-13 | Hosting en Railway. | El proyecto se muestra en localhost; si se publica, va en Vercel. | D-15 |
| D-15 | Solo localhost, con Vercel opcional. | Un link que se puede probar es más útil en el portafolio. | D-17 |
| D-27 | `catalog` lleva la cuenta de viandas tomadas, y `orders` le avisa. | Un contador puede quedar distinto de los pedidos reales. | D-39 |

## Riesgos que ya no aplican

| Id | Riesgo | Motivo |
| --- | --- | --- |
| R-07 | El costo de Railway supera lo incluido en el plan. | No se usa Railway (D-15). |
