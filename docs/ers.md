# Noon Kitchen — Especificación de Requerimientos de Software (ERS)

Documento base del proyecto: qué tiene que hacer la aplicación, para quién y con qué reglas. Sale de las entrevistas con el dueño del local y de las propuestas aprobadas después.

**Versión:** 1.45 (31/12/2026) · **App:** — · **Sigue:** fase 7 (Reportes, cierre y publicación).

Reglas del documento:

- **Foto, no diario:** acá solo lo vigente. Lo que deja de estarlo se mueve a `docs/historial.md`, con su motivo.
- **Definir una vez:** cada regla vive en un solo lugar y el resto la cita por su Id.
- **Ids estables:** RF, RNF, RN, D, R y P no se renumeran ni se reutilizan.
- **Qué, no cómo:** los requerimientos dicen qué hace la app; la tecnología va en el stack (2.4) y en las decisiones (8).

## Índice

1. [Introducción](#1-introducción)
2. [Contexto y restricciones](#2-contexto-y-restricciones)
3. [Requerimientos funcionales](#3-requerimientos-funcionales)
4. [Requerimientos no funcionales](#4-requerimientos-no-funcionales)
5. [Modelo de datos](#5-modelo-de-datos)
6. [Pantallas y servicios externos](#6-pantallas-y-servicios-externos)
7. [Fases](#7-fases)
8. [Decisiones](#8-decisiones)
9. [Parámetros](#9-parámetros)
10. [Riesgos y preguntas abiertas](#10-riesgos-y-preguntas-abiertas)
11. [Anexo: cálculos con ejemplo](#11-anexo-cálculos-con-ejemplo)

---

## 1. Introducción

### 1.1 Propósito

Aplicación web para Noon Kitchen, un local de comidas preparadas en una zona de oficinas, que resuelve la reserva y el pago de viandas para retirar en el local. Busca reducir las filas del mediodía, evitar que se venda comida ya reservada y dejar de tirar la que nadie retira.

### 1.2 Alcance

- **Menú:** platos de cada día de la semana, con stock, etiquetas de alérgenos y filtros.
- **Reservas:** elegir día, platos y turno de retiro, y pagar online.
- **Cancelaciones y cambios:** cancelar con reembolso o cambiar el turno, dentro del plazo.
- **Retiro:** entregar el pedido con un código.
- **Mostrador:** registrar las ventas presenciales sobre el mismo stock que la web.
- **Cocina:** ver cuánto preparar de cada plato y para qué turno.
- **Administración:** platos, menú, stock, turnos, feriados, usuarios y reportes.
- **Avisos:** recordatorio de retiro y cambios de plato, por email.
- **Demo:** entrar con cualquier rol sin registrarse, con datos ficticios que se renuevan cada día (D-18).

### 1.3 Fuera de alcance

- Envíos a domicilio: todo se retira en el local (D-01).
- Aplicación móvil: es una web adaptable al celular (D-02).
- Avisos por WhatsApp: quedan para más adelante (D-03).
- Cobrar desde el sistema las ventas del mostrador: se cobran como hoy y solo se registran (RN-07).
- Pedidos de más de 10 viandas: se arreglan directamente con el local (RN-28).

### 1.4 Glosario

| Término | Significado |
| --- | --- |
| Vianda | Porción de comida preparada que se vende por unidad. |
| Plato | Comida que ofrece el local. Una vianda es una unidad de un plato. |
| Menú | Platos disponibles en cada día de una semana. |
| Pedido | Viandas de un cliente para un mismo día y turno. Una compra puede incluir pedidos de varios días. |
| Reserva | Pedido hecho y pagado desde la web. |
| Venta de mostrador | Compra presencial, sin reserva previa. |
| Turno | Franja de 15 minutos en la que el cliente pasa a retirar. |
| Cupo | Máximo de pedidos que admite un turno. |
| Hora de cierre | 11:00 del día de retiro: límite para reservar, cancelar o cambiar el turno de ese día. |
| Stock | Viandas de un plato disponibles en un día, compartidas por la web y el mostrador. |
| Reserva de mostrador | Parte del stock que la web no puede vender. |
| Código de retiro | Identificador que el cliente muestra para llevarse su pedido. |
| Pedido listo | Pedido que la cocina terminó de preparar y se puede entregar. |
| No retirado | Pedido pagado que nadie buscó antes de las 15:00. |
| Modo demo | Configuración de la versión pública para probar la aplicación sin cuenta, sin plata y sin emails reales. |

### 1.5 Referencias

- Entrevista de relevamiento con Martín Sosa, dueño de Noon Kitchen (caso ficticio).
- Propuestas aprobadas después de la entrevista (RN-18 a RN-24).
- Segunda ronda de preguntas a Martín, con respuestas simuladas (RN-26 a RN-32).
- `docs/historial.md`: versiones de este documento y preguntas resueltas.
- `docs/estandares.md`: estándares de código.

---

## 2. Contexto y restricciones

### 2.1 Arquitectura

Una sola aplicación, armada como **monolito modular** (D-09): un repositorio, un despliegue y una base. El backend en NestJS atiende la API y entrega el frontend en React. Cada servicio externo va detrás de una interfaz propia, con el **patrón adapter** (D-10).

```mermaid
flowchart TB
  N["Navegador<br/>React"] --> API["API<br/>NestJS"]
  API --> ID["identity<br/>cuentas, sesiones y roles"]
  API --> OR["orders<br/>reservas, turnos, retiro,<br/>mostrador y cocina"]
  API --> CA["catalog<br/>platos, menú y stock"]
  API --> RE["reports<br/>ventas, sobrantes y no retirados"]
  API --> DE["demo<br/>accesos, datos ficticios<br/>y bandeja de emails"]
  DE --> ID & OR & CA & PA & NO
  OR --> CA
  OR --> PA["payments<br/>cobros y reembolsos"]
  OR --> NO["notifications<br/>emails"]
  OR --> ID
  ID --> NO
  RE --> OR
  RE --> CA
  PA --> PG["PaymentGateway<br/>interfaz"]
  NO --> ES["EmailSender<br/>interfaz"]
  PG --> MP["Mercado Pago<br/>y pagos simulados"]
  ES --> RS["Resend, consola<br/>o bandeja de la demo"]
  ID & OR & CA & PA & NO & DE --> DB[("PostgreSQL")]
```

Reglas de la arquitectura:

- Un módulo usa a otro solo por su API pública; nunca lee sus tablas ni sus archivos internos.
- Ningún módulo conoce a un proveedor: `payments` y `notifications` dependen de su interfaz. Qué adapter se usa se elige por configuración.
- `payments` no conoce a `orders`: `orders` le pregunta cómo salió un pago y decide qué hacer con el pedido (D-41).
- `catalog` no conoce a `orders`: le pide cuántas viandas se reservaron y se vendieron por una interfaz propia (D-39).
- Tomar las viandas y el lugar en el turno es una sola transacción: se guardan los dos o ninguno (RNF-01).
- Los vencimientos, los recordatorios, las fallas del local y el cierre de las 15:00 son tareas que se pueden repetir sin efectos dobles (D-16). Una compra vencida o un pedido fuera de hora se reconocen por su fecha, aunque la tarea todavía no haya corrido.
- Un aviso se anota en la misma transacción que el cambio que lo causa y se envía después (D-64).
- `demo` usa a los demás módulos por su API pública y se apaga por configuración. Ningún otro módulo sabe que existe.

### 2.2 Actores y permisos

| Actor | Quién | Puede |
| --- | --- | --- |
| Cliente | Personas que compran en el local, sobre todo oficinistas de la zona. | Ver el menú, reservar, pagar, cambiar el turno, cancelar y retirar. Ve solo sus pedidos. |
| Mostrador | 1 empleado. | Buscar pedidos por código, entregarlos y registrar ventas de mostrador. |
| Cocina | 1 cocinero. | Ver cuánto preparar de cada plato y para qué turno, y marcar los pedidos listos. |
| Administrador | Martín, el dueño. | Gestionar platos, menú, stock, turnos, feriados y usuarios, y ver reportes. |

### 2.3 Restricciones

- Aplicación web, adaptable al celular.
- Presupuesto acotado: primero sale una versión básica (MVP).
- Proyecto de portafolio: se desarrolla en localhost y se publica con planes gratis (D-17).
- El local vende unas 60 viandas por día (D-19) y se llena entre las 12:00 y las 13:30.

### 2.4 Stack tecnológico

Las versiones se fijan al crear el proyecto. Cambiar o sumar una pieza es una decisión: se anota acá y en la sección 8.

| Capa | Tecnología | Para qué |
| --- | --- | --- |
| Lenguaje y entorno | TypeScript 6 · Node.js 24 · pnpm | Todo el código, en modo estricto. |
| Backend | NestJS | API, módulos e inyección de dependencias para los adapters. |
| Frontend | React · React Router · Vite | Pantallas del cliente y del local, cada una con su dirección. |
| Estilos | Tailwind CSS | Diseño pensado primero para celular. |
| Base de datos | PostgreSQL | Todos los datos, con transacciones y bloqueos para stock y cupos. |
| Acceso a datos | Drizzle ORM | Esquema en TypeScript y migraciones versionadas. |
| Tareas programadas | Un reloj de Node en localhost (`start-tasks.ts`); Vercel Schedules en la versión publicada | Vencimiento de pagos, recordatorios y pedidos no retirados (D-16). |
| Autenticación | Better Auth | Cuentas y sesiones. Los permisos por rol los controla el servidor. |
| Validación | Zod | Mismas reglas en el formulario y en el servidor. |
| Tests | Vitest · Testcontainers · Playwright | Lógica, integración contra un PostgreSQL real y recorridos completos. |
| Calidad | ESLint · Prettier | Formato y límites entre módulos (D-09). |
| Entorno y CI | Docker · GitHub Actions | PostgreSQL local con Docker y controles en cada cambio. |
| Despliegue | Vercel · Neon | La aplicación y la base (D-17). |

### 2.5 Reglas de negocio

| Id | Regla | Origen |
| --- | --- | --- |
| RN-01 | Se reserva para días de lunes a viernes, solo dentro de una semana con menú publicado. El menú se arma el viernes anterior. | Entrevista |
| RN-02 | Los pedidos para el mismo día se toman hasta la hora de cierre. | Entrevista |
| RN-03 | Los feriados el local no abre y no se puede reservar para esos días. | Entrevista |
| RN-04 | Se retira de 11:30 a 15:00, en turnos de 15 minutos con un cupo de 4 pedidos cada uno. | Caso inicial |
| RN-05 | Una vianda reservada no se vende en el mostrador. | Entrevista |
| RN-06 | La reserva se paga en el momento, con Mercado Pago o tarjeta (también procesada por Mercado Pago). El pago se confirma sin que nadie del local lo revise. | Entrevista |
| RN-07 | En el mostrador se paga con efectivo, transferencia o tarjeta. | Entrevista |
| RN-08 | Se pueden reservar y pagar varios días en una sola compra. | Entrevista |
| RN-09 | El cliente puede cancelar hasta la hora de cierre, con reembolso total por el mismo medio de pago. | Entrevista |
| RN-10 | Después de la hora de cierre, una cancelación del cliente no tiene reembolso. | Entrevista |
| RN-11 | En una compra de varios días, cada día se cancela y se reembolsa por separado. | Entrevista |
| RN-12 | Si el local no puede cumplir con un plato, el cliente elige entre otro plato disponible ese día o el reembolso total del que falta, a cualquier hora. | Entrevista |
| RN-13 | El cliente retira con su código, en un sector separado de la fila del mostrador. | Entrevista |
| RN-14 | Quien llega después de su turno puede retirar hasta las 15:00. Quien llega antes, solo si su pedido está listo. | Entrevista |
| RN-15 | Después de las 15:00 el pedido se pierde sin reembolso y queda como no retirado. Esa comida no se vende ni se guarda. | Entrevista |
| RN-16 | Las condiciones de cancelación y retiro se informan antes de pagar. | Entrevista |
| RN-17 | El stock de cada plato es único para la web y el mostrador. | Caso inicial |
| RN-18 | Una parte del stock de cada plato se guarda para el mostrador: 30 % al inicio, configurable y redondeado hacia arriba. | Propuesta aprobada |
| RN-19 | Para reservar hace falta tener una cuenta. | Propuesta aprobada |
| RN-20 | El turno se puede cambiar hasta la hora de cierre, si el nuevo tiene cupo. | Propuesta aprobada |
| RN-21 | Para cambiar un plato, el cliente cancela y reserva de nuevo. | Propuesta aprobada |
| RN-22 | Si el cliente no responde a un cambio de plato, se le reembolsa: a la hora de cierre, o en el momento si el aviso fue posterior. | Propuesta aprobada |
| RN-23 | Al cliente se le avisa por email antes de su turno y cuando cambia un plato que reservó. | Propuesta aprobada |
| RN-24 | Los alérgenos se informan en cada plato, pero no impiden la compra. | Propuesta aprobada |
| RN-25 | Las viandas de un pedido cancelado en término vuelven al stock. | Entrevista |
| RN-26 | Se puede reservar para una semana desde el momento en que se publica su menú. | Segunda ronda (simulada) |
| RN-27 | Lo guardado para el mostrador nunca se libera para la web. | Segunda ronda (simulada) |
| RN-28 | Un pedido web tiene como máximo 10 viandas. | Segunda ronda (simulada) |
| RN-29 | Mientras el cliente paga, sus viandas y su turno se guardan 10 minutos. Si el pago se acredita después, se reembolsa. | Segunda ronda (simulada) |
| RN-30 | Si el cliente acepta otro plato porque falló el local, no paga la diferencia si es más caro y se le devuelve si es más barato. | Segunda ronda (simulada) |
| RN-31 | La cocina marca cada pedido como listo. El cliente lo ve en la web, sin recibir un email. | Segunda ronda (simulada) |
| RN-32 | Si el local no abre un día con reservas pagadas, se reembolsan todas y se avisa por email. | Segunda ronda (simulada) |
| RN-33 | El precio de un plato publicado se puede cambiar. Los pedidos ya hechos conservan el que tenían. | Decisión del proyecto |
| RN-34 | El stock de un plato publicado se puede subir siempre, y bajar solo hasta lo que ya se reservó y se vendió. | Decisión del proyecto |
| RN-35 | Un plato publicado se puede sacar del menú si no tiene pedidos ni ventas. Si tiene, se deja de ofrecer y los pedidos existentes se cumplen. | Decisión del proyecto |
| RN-36 | El menú de un día que ya pasó se puede consultar, pero no cambiar. Una semana terminada no se publica. | Decisión del proyecto |
| RN-37 | Todo plato que se ofrece tiene una foto. Sin foto se puede guardar en un borrador, pero no publicar. | Decisión del proyecto |
| RN-38 | Un cambio de cupo vale para todos los días, sin afectar los pedidos hechos. Un cambio de horario o de duración vale solo para los días sin pedidos. | Decisión del proyecto |
| RN-39 | Cada cliente tiene una sola compra sin pagar: al empezar otra, se liberan las viandas y los turnos de la anterior. | Decisión del proyecto |

---

## 3. Requerimientos funcionales

**Estado:** Hecho · En curso · Pendiente (fase N). **Tests:** dónde se prueba; «a la vista» si solo se controla mirando la pantalla.

### 3.1 Acceso

| Id | Requerimiento | Reglas | Estado | Tests |
| --- | --- | --- | --- | --- |
| RF-01 | Crear una cuenta de cliente. | RN-19 | Hecho | `auth`, `session-api` |
| RF-02 | Iniciar y cerrar sesión. | RN-19 | Hecho | `auth`, `session-api` |
| RF-03 | Mostrar a cada persona solo las funciones de su rol. | — | Hecho | `access.guard`, `auth` |
| RF-04 | El administrador gestiona las cuentas de mostrador y cocina. | — | Hecho | `staff` |
| RF-05 | Recuperar la contraseña por email. | RN-19 | Hecho. Con Resend, sin usar el servicio real (D-74) | `send-password-reset`, `password-link` |

### 3.2 Menú y stock

| Id | Requerimiento | Reglas | Estado | Tests |
| --- | --- | --- | --- | --- |
| RF-10 | El administrador crea, edita y da de baja platos, con su foto y sus etiquetas de alérgenos (obligatorias las dos) y de dieta. | RN-24, RN-37 | Hecho | `dishes`, `read-dish-form`, `dish-photo` |
| RF-11 | El administrador arma y publica el menú de cada semana, por día. | RN-01, RN-26, RN-33, RN-35, RN-36, RN-37 | Hecho | `menus`, `week-days` |
| RF-12 | El administrador define el stock de cada plato por día. | RN-17, RN-34 | Hecho | `menus`, `orders` |
| RF-13 | El administrador cambia el porcentaje reservado para el mostrador. | RN-18 | Hecho | `stock-settings`, `stock` |
| RF-14 | El administrador carga los feriados y otros días sin atención. | RN-03, RN-32 | Hecho. Cancelar los pedidos de ese día es RF-37 | `closed-days` |
| RF-15 | El administrador configura el horario de retiro, y la duración y el cupo de los turnos. | RN-04, RN-38 | Hecho. La portada y el pie muestran el horario configurado | `pickup-settings`, `pickup` |
| RF-16 | Ver el menú de cada día publicado, con la foto de cada plato y lo que queda disponible para reservar. | RN-01, RN-18, RN-27, RN-37 | Hecho | `public-menu` |
| RF-17 | Filtrar el menú por alérgenos y tipo de dieta (vegetariano, sin gluten). | RN-24 | Hecho | `menu-filters` |

### 3.3 Reservas y pagos

| Id | Requerimiento | Reglas | Estado | Tests |
| --- | --- | --- | --- | --- |
| RF-20 | Armar una compra con platos para uno o varios días. | RN-01, RN-02, RN-03, RN-08, RN-26, RN-28 | Hecho | `purchases`, `purchase` |
| RF-21 | Elegir un turno con cupo para cada día. | RN-04 | Hecho | `pickup-slots`, `SlotPicker` |
| RF-22 | Mostrar las condiciones de cancelación y retiro antes de pagar. | RN-16 | Hecho | `PurchaseForm` |
| RF-23 | Pagar online la compra completa. | RN-06, RN-08 | Hecho con pagos simulados. Con Mercado Pago, sin usar el servicio real (D-71) | `payments`, `mercado-pago`, `simulated-payment` |
| RF-24 | Confirmar la reserva automáticamente al acreditarse el pago. | RN-05, RN-06 | Hecho | `purchase-payments` |
| RF-25 | Dar un código de retiro por cada pedido confirmado. | RN-13 | Hecho | `pickup-code`, `OrderTicket` |
| RF-26 | Ver los pedidos propios con su estado. | RN-31 | Hecho | `customer-orders`, `MyOrdersPage` |
| RF-27 | Guardar las viandas y el turno mientras el cliente paga, y liberarlos si se vence el plazo. | RN-29 | Hecho | `purchases`, `is-held`, `purchase-payments` |

### 3.4 Cancelaciones y cambios

| Id | Requerimiento | Reglas | Estado | Tests |
| --- | --- | --- | --- | --- |
| RF-30 | Cancelar un pedido desde la web hasta la hora de cierre. | RN-09, RN-10, RN-11 | Hecho | `cancellations`, `find-change-problem` |
| RF-31 | Reembolsar automáticamente por el mismo medio de pago. | RN-09, RN-12, RN-29, RN-30, RN-32 | Hecho con pagos simulados. Con Mercado Pago, sin usar el servicio real (D-71) | `cancellations`, `payments`, `mercado-pago`, `shop-failures` |
| RF-32 | Devolver al stock las viandas canceladas en término. | RN-25 | Hecho | `cancellations` |
| RF-33 | Cambiar el turno de un pedido. | RN-20 | Hecho | `pickup-time`, `find-change-problem` |
| RF-34 | El administrador marca un plato reservado como no disponible. | RN-12 | Hecho | `shop-failures` |
| RF-35 | El cliente elige otro plato o el reembolso cuando el local no puede cumplir. | RN-12, RN-30 | Hecho | `shop-failures`, `settle-replacement` |
| RF-36 | Reembolsar automáticamente a quien no responde a un cambio de plato. | RN-22 | Hecho | `shop-failures`, `scheduled-tasks` |
| RF-37 | Cancelar y reembolsar todos los pedidos de un día en que el local no abre. | RN-32 | Hecho | `shop-failures`, `closed-days` |
| RF-38 | El administrador ve los reembolsos fallidos y los reintenta. | RN-09, RN-12, RN-32 | Hecho | `failed-refunds` |

### 3.5 Retiro y mostrador

| Id | Requerimiento | Reglas | Estado | Tests |
| --- | --- | --- | --- | --- |
| RF-40 | Buscar un pedido por su código. | RN-13 | Hecho | `pickups`, `pickup-code` |
| RF-41 | Marcar un pedido como entregado. | RN-14 | Hecho | `pickups`, `check-delivery` |
| RF-42 | Marcar como no retirados, a las 15:00, los pedidos sin entregar. | RN-15 | Hecho | `pickups`, `scheduled-tasks` |
| RF-43 | Registrar una venta de mostrador con su medio de pago, que descuenta del stock. | RN-07, RN-17 | Hecho | `counter-sales`, `counter-sale` |
| RF-44 | Rechazar una venta de mostrador que use viandas reservadas. | RN-05 | Hecho | `counter-sales`, `availability` |

### 3.6 Cocina

| Id | Requerimiento | Reglas | Estado | Tests |
| --- | --- | --- | --- | --- |
| RF-50 | Ver el total a preparar de cada plato por día. | — | Hecho | `kitchen`, `availability` |
| RF-51 | Ver cuánto hace falta de cada plato por turno. | RN-04 | Hecho | `kitchen`, `group-by-slot` |
| RF-52 | Marcar un pedido como listo. | RN-14, RN-31 | Hecho | `kitchen`, `pickups` |

### 3.7 Avisos

| Id | Requerimiento | Reglas | Estado | Tests |
| --- | --- | --- | --- | --- |
| RF-60 | Enviar un recordatorio por email antes del turno. | RN-23 | Hecho. Con Resend, sin usar el servicio real (D-74) | `reminders` |
| RF-61 | Avisar por email cuando un plato reservado no está disponible. | RN-12, RN-23 | Hecho. Con Resend, sin usar el servicio real (D-74) | `shop-failures` |
| RF-62 | Avisar por email cuando se cancela un día porque el local no abre. | RN-32 | Hecho. Con Resend, sin usar el servicio real (D-74) | `shop-failures` |

### 3.8 Reportes

| Id | Requerimiento | Reglas | Estado | Tests |
| --- | --- | --- | --- | --- |
| RF-70 | Ver los platos más vendidos. | — | Pendiente (fase 7) | — |
| RF-71 | Ver los pedidos no retirados, por cliente y por turno. | RN-15 | Pendiente (fase 7) | — |
| RF-72 | Ver las ventas por período, separadas por web o mostrador y por medio de pago. | RN-07 | Pendiente (fase 7) | — |
| RF-73 | Ver cuántas viandas sobraron de cada plato por día. | RN-17 | Pendiente (fase 7) | — |

### 3.9 Demo

Solo con el modo demo activado (D-18).

| Id | Requerimiento | Reglas | Estado | Tests |
| --- | --- | --- | --- | --- |
| RF-80 | Entrar como cliente, mostrador, cocina o administrador con un botón, sin registrarse. | — | Hecho | `demo/access`, `DemoPage` |
| RF-81 | Volver los datos a su estado inicial una vez por día, siempre con un menú publicado, días para reservar y pedidos en todos los estados. Se borra todo lo que cargaron los visitantes. | — | En curso: en localhost se renueva con un comando. La renovación diaria está lista y empieza al publicar (fase 7). | `demo-data`, `scheduled-tasks` |
| RF-83 | Mostrar en una bandeja dentro de la aplicación los emails que se habrían enviado. Cada visitante ve solo los de sus cuentas. | RN-23 | Hecho | `demo-emails`, `split-links` |
| RF-84 | Simular 20 personas que compran a la vez la última vianda y mostrar que solo una lo logra. | RN-05 | Hecho | `demo-concurrency`, `one-sale-stock`, `describe-result` |
| RF-85 | Avisar en todas las pantallas que es una demo y que no hay que cargar datos reales. | — | Hecho | `DemoBanner` |

### 3.10 Criterios de aceptación

Solo para lo que mueve plata, cambia un estado o depende de un servicio externo.

```gherkin
# RF-23 y RF-24 — Pagar y confirmar
Escenario: Pago aprobado
  Dado una compra con stock y cupo disponibles
  Cuando el pago se acredita
  Entonces cada pedido queda confirmado, con su código de retiro, y sus viandas dejan de estar disponibles

Escenario: Pago rechazado (negativo)
  Dado una compra lista para pagar
  Cuando el pago se rechaza
  Entonces no se confirma ningún pedido y las viandas siguen disponibles

Escenario: Dos personas quieren la última vianda (negativo)
  Dado un plato con una sola vianda disponible en la web
  Cuando dos clientes intentan reservarla a la vez
  Entonces solo uno queda con la reserva y el otro no queda con un cobro sin pedido
```

```gherkin
# RF-21 — Elegir turno
Escenario: Turno completo (negativo)
  Dado un turno con 4 pedidos
  Cuando un cliente quiere elegirlo
  Entonces no puede y ve los turnos que tienen cupo
```

```gherkin
# RF-27 — Guardar mientras se paga
Escenario: Se vence el plazo (negativo)
  Dado una compra que empezó a pagarse hace más de 10 minutos
  Cuando el pago no se acreditó
  Entonces sus viandas y su turno vuelven a estar disponibles

Escenario: El pago se acredita tarde (negativo)
  Dado una compra con el plazo vencido
  Cuando se acredita su pago
  Entonces se reembolsa completo y no se confirma ningún pedido

Escenario: El pago entró a tiempo pero el aviso se demoró
  Dado un pago acreditado dentro de los 10 minutos cuyo aviso todavía no llegó
  Cuando se vence el plazo
  Entonces se consulta a Mercado Pago antes de liberar nada y los pedidos se confirman
```

```gherkin
# RF-30 y RF-31 — Cancelar con reembolso
Escenario: Cancelar en término un día de varios
  Dado una compra pagada para martes, miércoles y jueves
  Cuando el cliente cancela el jueves a las 10:30 el pedido de ese día
  Entonces se reembolsa solo ese pedido por el mismo medio de pago y los otros no cambian

Escenario: Cancelar fuera de término (negativo)
  Dado un pedido para hoy
  Cuando el cliente intenta cancelarlo a las 11:30
  Entonces no se reembolsa y el pedido se puede retirar hasta las 15:00

Escenario: Mercado Pago no puede hacer el reembolso (negativo)
  Dado un pedido cancelado en término
  Cuando Mercado Pago rechaza el reembolso
  Entonces el pedido queda cancelado, el reembolso queda como fallido y el administrador puede reintentarlo
```

```gherkin
# RF-35 y RF-36 — El local no puede cumplir
Escenario: El cliente elige el reembolso
  Dado un pedido confirmado con un plato que dejó de estar disponible
  Cuando el cliente elige el reembolso
  Entonces se le devuelve el total de ese plato, sin importar la hora

Escenario: El cliente elige un plato más caro
  Dado un plato de $ 8.000 que dejó de estar disponible
  Cuando el cliente lo cambia por uno de $ 9.000
  Entonces el pedido queda con el plato nuevo y no se le cobra la diferencia

Escenario: El cliente no responde (negativo)
  Dado un aviso enviado el día anterior al retiro
  Cuando llega la hora de cierre sin respuesta
  Entonces se le reembolsa ese plato automáticamente
```

```gherkin
# RF-37 — El local no abre
Escenario: Día con reservas pagadas
  Dado un día con pedidos confirmados
  Cuando el administrador lo marca como sin atención
  Entonces cada pedido se cancela y se reembolsa, el cliente recibe un email y no se puede reservar para ese día
```

```gherkin
# RF-41 y RF-42 — Entregar o dar por no retirado
Escenario: Llega tarde pero antes del cierre del local
  Dado un pedido con turno de las 13:00
  Cuando el cliente llega a las 14:40 con su código
  Entonces se lo entregan y queda como entregado

Escenario: Nadie lo retira (negativo)
  Dado un pedido confirmado sin entregar
  Cuando se hacen las 15:00
  Entonces queda como no retirado, sin reembolso, y sus viandas no vuelven al stock
```

```gherkin
# RF-43 y RF-44 — Venta de mostrador
Escenario: Solo quedan viandas reservadas (negativo)
  Dado un plato con 3 viandas, todas reservadas
  Cuando el mostrador quiere registrar la venta de una
  Entonces se rechaza y se informa que están reservadas
```

```gherkin
# RF-81 — Renovar los datos
Escenario: Un visitante modificó la demo
  Dado una demo con cuentas, pedidos y platos cambiados por visitantes
  Cuando corre la tarea diaria
  Entonces todo vuelve al estado inicial y el menú tiene al menos un día para reservar
```

```gherkin
# RF-84 — Prueba de concurrencia
Escenario: Veinte compras a la vez
  Dado un plato de prueba con una sola vianda, separado del menú de la demo
  Cuando se lanzan 20 compras simultáneas
  Entonces una queda confirmada, las otras 19 se rechazan y no queda ningún cobro sin pedido
```

---

## 4. Requerimientos no funcionales

| Id | Categoría | Requerimiento | Métrica | Cómo se verifica |
| --- | --- | --- | --- | --- |
| RNF-01 | Integridad | Dos operaciones simultáneas no pueden tomar la misma vianda ni el mismo lugar de un turno. | 0 viandas vendidas de más; 0 turnos por encima de su cupo | Tests de concurrencia |
| RNF-02 | Integridad | Todo pago acreditado termina en un pedido confirmado o en un reembolso. | 0 cobros sin pedido ni reembolso | Tests de integración del pago |
| RNF-03 | Seguridad | Cada cliente accede solo a sus pedidos y cada rol, solo a sus funciones. El control se hace en el servidor. | 0 accesos a datos o funciones ajenos | Tests de integración por rol |
| RNF-04 | Usabilidad | Todo el recorrido del cliente se puede hacer desde el celular. | 100 % de las pantallas del cliente sin desplazamiento horizontal | Revisión en celular y escritorio |
| RNF-05 | Rendimiento | El menú carga rápido en un celular con conexión móvil. | Contenido principal visible en 2,5 s o menos, con la base ya activa | Lighthouse, perfil móvil |
| RNF-06 | Disponibilidad | La web funciona en el horario en que se reserva y se retira. | 99,5 % mensual, de lunes a viernes de 8:00 a 15:00 | Monitoreo externo |
| RNF-07 | Accesibilidad | Cualquier persona puede reservar, también con teclado o lector de pantalla. | WCAG 2.2 nivel AA, sin errores automáticos | Herramienta automática y revisión manual |
| RNF-08 | Privacidad | La demo no expone datos de otros visitantes. | 0 emails completos de otras personas a la vista; todo se borra una vez por día, con hasta 15 minutos de demora | Tests de integración |

---

## 5. Modelo de datos

Se guardan los hechos. Lo disponible de cada plato y los lugares libres de un turno se calculan a partir de ellos. «Cliente» es un usuario con ese rol.

Está en tres diagramas para que se lea. Una tabla sin columnas es de otro diagrama.

### Menú

Qué se ofrece cada día.

```mermaid
erDiagram
  MENU_SEMANAL ||--o{ PLATO_DEL_DIA : incluye
  PLATO ||--o{ PLATO_DEL_DIA : "se ofrece como"
  PLATO ||--o{ PLATO_ETIQUETA : tiene
  ETIQUETA ||--o{ PLATO_ETIQUETA : clasifica
  PLATO ||--o| FOTO_PLATO : "se muestra con"

  PLATO {
    uuid id PK
    text nombre
    text descripcion
    boolean activo
  }
  FOTO_PLATO {
    uuid id PK "cambia con cada foto"
    uuid plato_id FK, UK
    bytea contenido "JPEG"
  }
  ETIQUETA {
    uuid id PK
    text nombre UK
    text tipo "alergeno, dieta"
  }
  PLATO_ETIQUETA {
    uuid plato_id PK, FK
    uuid etiqueta_id PK, FK
  }
  MENU_SEMANAL {
    uuid id PK
    date lunes UK
    timestamp publicado_en "vacio si es borrador"
  }
  PLATO_DEL_DIA {
    uuid id PK
    uuid menu_id FK
    uuid plato_id FK
    date fecha
    numeric precio
    int stock
    boolean disponible
  }
  DIA_SIN_ATENCION {
    date fecha PK
    text motivo
  }
  CONFIGURACION_STOCK {
    int porcentaje_mostrador
  }
```

### Compras y ventas

Qué se reservó, se pagó, se devolvió y se vendió. `PLATO_DEL_DIA` está completo en el diagrama anterior.

```mermaid
erDiagram
  USUARIO ||--o{ COMPRA : hace
  USUARIO ||--o{ VENTA_MOSTRADOR : registra
  COMPRA ||--|{ PEDIDO : agrupa
  COMPRA ||--o{ PAGO : "se intenta pagar con"
  PAGO ||--o{ REEMBOLSO : devuelve
  DIA_DE_RETIRO ||--o{ PEDIDO : recibe
  PEDIDO ||--|{ LINEA_PEDIDO : contiene
  PEDIDO ||--o{ REEMBOLSO : origina
  LINEA_PEDIDO ||--o| REEMBOLSO : origina
  PLATO_DEL_DIA ||--o{ LINEA_PEDIDO : "se reserva en"
  VENTA_MOSTRADOR ||--|{ LINEA_VENTA : contiene
  PLATO_DEL_DIA ||--o{ LINEA_VENTA : "se vende en"

  USUARIO {
    uuid id PK
    text nombre
    text email UK
    text rol "cliente, mostrador, cocina, administrador"
    boolean activo
  }
  COMPRA {
    uuid id PK
    uuid usuario_id FK
    text estado
    numeric total
    timestamp vence_en
    timestamp creada_en
  }
  PEDIDO {
    uuid id PK
    uuid compra_id FK
    date fecha FK
    time hora_retiro
    text codigo_retiro UK
    text estado
    timestamp entregado_en
    timestamp recordado_en "vacio si falta avisar"
  }
  LINEA_PEDIDO {
    uuid id PK
    uuid pedido_id FK
    uuid plato_del_dia_id FK
    int cantidad
    numeric precio_unitario
    text estado
    timestamp avisado_en
  }
  PAGO {
    uuid id PK
    uuid compra_id FK
    text proveedor "mercado_pago, simulado"
    text url_de_pago
    text id_externo UK
    text estado
    numeric monto
    timestamp creado_en
    timestamp acreditado_en
  }
  REEMBOLSO {
    uuid id PK
    uuid pago_id FK
    uuid pedido_id FK "vacio si se devuelve toda la compra"
    uuid linea_pedido_id FK, UK "vacio salvo que falte un plato"
    text id_externo UK
    text motivo
    text estado
    numeric monto
  }
  DIA_DE_RETIRO {
    date fecha PK
    time empieza
    time termina
    int minutos_por_turno
  }
  CONFIGURACION_RETIRO {
    time empieza
    time termina
    int minutos_por_turno
    int cupo
  }
  VENTA_MOSTRADOR {
    uuid id PK "lo elige quien vende (D-59)"
    uuid usuario_id FK
    text medio_pago "efectivo, transferencia, tarjeta"
    timestamp creada_en
  }
  LINEA_VENTA {
    uuid venta_id PK, FK
    uuid plato_del_dia_id PK, FK
    int cantidad
    numeric precio_unitario
  }
```

### Avisos, demo y pago simulado

`EMAIL_PENDIENTE` es de la aplicación; el resto no forma parte del negocio. `USUARIO` está completo en el diagrama anterior.

```mermaid
erDiagram
  USUARIO ||--o| CUENTA_DEMO : "es (demo)"
  COBRO_SIMULADO ||--o{ REEMBOLSO_SIMULADO : devuelve

  CUENTA_DEMO {
    uuid visitante_id PK
    text rol PK
    uuid usuario_id FK
    timestamp creada_en
  }
  EMAIL_PENDIENTE {
    uuid id PK
    text destinatario
    text asunto
    text cuerpo
    timestamp creado_en
    timestamp vence_en "despues ya no sirve"
  }
  EMAIL_DEMO {
    uuid id PK
    text destinatario "el email de la cuenta"
    text asunto
    text cuerpo
    timestamp creado_en
  }
  PRUEBA_CONCURRENCIA {
    int id PK "elige la semana de la prueba"
    timestamp creada_en
  }
  COBRO_SIMULADO {
    uuid id PK
    uuid referencia UK "el pago, sin clave foranea"
    text estado
    numeric monto
    text volver_a
    boolean rechaza_proximo_reembolso "para probar uno fallido"
    timestamp decidido_en
  }
  REEMBOLSO_SIMULADO {
    uuid referencia PK "el reembolso, sin clave foranea"
    uuid cobro_id FK
    numeric monto
  }
```

### Estados

| Entidad | Estados |
| --- | --- |
| Compra | Pendiente de pago → Pagada o Vencida |
| Pedido | Pendiente de pago → Confirmado → Listo → Entregado o No retirado. Cancelado, si lo cancela el cliente, cierra el local o se vence el pago. |
| Línea de pedido | Vigente → Reemplazada o Reembolsada. «No disponible» no se guarda: es una vigente, de un pedido confirmado, cuyo plato dejó de estarlo. |
| Pago | Pendiente → Acreditado o Rechazado |
| Reembolso | Pendiente → Hecho o Fallido. Uno fallido vuelve a pendiente al reintentarlo. |

### Reglas de los datos

- Un plato aparece una sola vez por fecha.
- El precio se copia en cada línea: si después cambia, los pedidos viejos no se modifican.
- Disponible para la web = stock − reservado − vendido en mostrador − guardado para el mostrador que todavía no se vendió (RN-18).
- Disponible para el mostrador = stock − reservado − vendido en mostrador: puede vender más de lo guardado si nadie lo reservó (RN-05).
- Al reservar o vender se bloquea la fila del plato del día y, si es un pedido, la del día de retiro (RNF-01). Los pedidos se cuentan después de bloquear.
- El horario de un día se guarda con su primer pedido y no cambia mientras tenga alguno; sus turnos se calculan a partir de él. El cupo se lee siempre de la configuración (RN-38).
- Cada compra tiene un solo pago abierto a la vez. Un pago se devuelve entero una sola vez, un pedido se cancela una sola vez y cada línea se devuelve una sola vez.
- Al cancelar un pedido se devuelven solo sus líneas vigentes: lo que ya se devolvió de un plato no se cuenta de nuevo.
- Un aviso de Mercado Pago no se guarda: solo hace que se consulte el pago. Si llega dos veces, la segunda no cambia nada (D-72, RNF-02).
- Los montos son decimales exactos, y las fechas y horas se interpretan en la zona horaria del local.
- Better Auth agrega sus propias tablas de sesiones, credenciales e intentos, que no se detallan acá.

### Qué módulo es dueño de cada tabla

| Módulo | Tablas |
| --- | --- |
| `identity` | Usuario |
| `catalog` | Plato, Foto de plato, Etiqueta, Plato–Etiqueta, Menú semanal, Plato del día, Día sin atención, Configuración del stock |
| `orders` | Configuración de retiro, Día de retiro, Compra, Pedido, Línea de pedido, Venta de mostrador, Línea de venta |
| `payments` | Pago, Reembolso, Cobro simulado, Reembolso simulado |
| `notifications` | Email pendiente |
| `demo` | Cuenta de la demo, Email de la demo, Prueba de concurrencia |

`reports` no tiene tablas propias.

---

## 6. Pantallas y servicios externos

### 6.1 Pantallas

Las del cliente se diseñan primero para celular; las del local, para la computadora o tablet del mostrador y la cocina.

| Ruta | Pantalla | Actor | Requerimientos | Estado |
| --- | --- | --- | --- | --- |
| `/` | Menú de la semana, por día y con filtros | Todos | RF-16, RF-17 | Hecho |
| `/ingresar` | Ingreso | Todos | RF-02 | Hecho |
| `/crear-cuenta` | Alta de cliente | Cliente | RF-01 | Hecho |
| `/recuperar` | Pedir un enlace para cambiar la contraseña | Todos | RF-05 | Hecho |
| `/nueva-contrasena` | Elegir la contraseña desde el enlace del email | Todos | RF-04, RF-05 | Hecho |
| `/compra` | Compra: platos y turno de cada día, condiciones y pago | Cliente | RF-20, RF-21, RF-22, RF-23 | Hecho |
| `/compra/:id` | Resultado del pago, con los códigos de retiro | Cliente | RF-24, RF-25, RF-27 | Hecho |
| `/pago-simulado/:id` | Aprobar o rechazar un pago de mentira. Ocupa el lugar de la pantalla de Mercado Pago | Cliente | RF-23 | Hecho |
| `/mis-pedidos` | Pedidos propios con su estado y su código. Permite cambiar el turno, cancelar y elegir qué hacer si falta un plato | Cliente | RF-25, RF-26, RF-30, RF-33, RF-35 | Hecho |
| `/mostrador` | Buscar por código y entregar | Mostrador | RF-40, RF-41 | Hecho |
| `/mostrador/venta` | Registrar una venta | Mostrador | RF-43, RF-44 | Hecho |
| `/cocina` | Producción por plato y turno, y pedidos listos | Cocina | RF-50, RF-51, RF-52 | Hecho |
| `/admin/menu` | Menú semanal, precios, stock y platos no disponibles, con los platos y sus etiquetas al lado | Administrador | RF-10, RF-11, RF-12, RF-34 | Hecho |
| `/admin/local` | Feriados y días sin atención, cuentas de mostrador y cocina, turnos de retiro y porcentaje del mostrador | Administrador | RF-04, RF-13, RF-14, RF-15, RF-37 | Hecho |
| `/admin/reembolsos` | Reembolsos fallidos | Administrador | RF-38 | Hecho |
| `/admin/reportes` | Ventas, más vendidos, sobrantes y no retirados | Administrador | RF-70, RF-71, RF-72, RF-73 | Pendiente |
| `/demo` | Entrada de la demo: qué es y un botón por rol | Visitante | RF-80, RF-85 | Hecho |
| `/demo/emails` | Bandeja de emails | Todos | RF-83 | Hecho |
| `/demo/concurrencia` | Prueba de compras simultáneas | Visitante | RF-84 | Hecho |

Sin pantalla propia: los permisos por rol (RF-03), los procesos automáticos (RF-31, RF-32, RF-36, RF-42, RF-81) y los emails (RF-60, RF-61, RF-62).

### 6.2 Servicios externos

Mercado Pago y Resend se usan desde el servidor, detrás de un adapter (D-10). Datos consultados el 26/12/2026; los de sus API, el 31/12/2026. **Ninguno de los dos adapters se usó con el servicio real** (D-71, D-74).

| Servicio | Para qué se usa | Autenticación | Límite | Si falla o falta | Requerimientos |
| --- | --- | --- | --- | --- | --- |
| Mercado Pago (Checkout Pro) | Cobrar las reservas y reembolsarlas. Se puede pagar con tarjeta [sin tener cuenta](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/overview). | Access Token, solo en el servidor. Los avisos se validan con la firma `x-signature`. | Reembolso total o parcial [hasta 180 días](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/refunds-cancellations) después del pago, con saldo en la cuenta. | No se puede pagar y se informa; el menú y los pedidos ya hechos siguen funcionando. Un reembolso fallido se reintenta (RF-38). | RF-23, RF-24, RF-31, RF-36, RF-37, RF-38 |
| Resend (apagado en la demo) | Recordatorios, avisos de cambios y recuperación de contraseña. | API key, solo en el servidor. | Plan gratis: [3.000 emails por mes y 100 por día](https://resend.com/pricing). Para escribirle a otras personas exige [un dominio propio](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain). Admite [10 pedidos por segundo](https://resend.com/docs/api-reference/rate-limit). | El envío se reintenta (D-64); el estado del pedido siempre se ve en la web. | RF-05, RF-60, RF-61, RF-62 |
| Vercel | Alojar la web y la API, y disparar las tareas programadas (D-50, D-52). | Cuenta del proyecto. Las tareas llegan con una clave propia. | Plan gratis: tareas [como mínimo cada 15 minutos, y pueden salir hasta 15 minutos tarde](https://vercel.com/docs/schedules/limits). Consultado el 29/12/2026. | La web no está disponible; lo avisa el monitoreo. Si solo fallan las tareas, los vencimientos siguen bien (D-16). | RF-36, RF-42, RF-60, RF-81, RNF-06 |
| Neon | La base publicada. | Dirección con usuario, solo en el servidor. | Plan gratis: [100 horas de cómputo por mes, 1 GB y 5 GB de tráfico](https://neon.com/docs/introduction/plans). Se suspende a los 5 minutos sin uso. | Si se agota el cómputo, la web no funciona hasta el mes siguiente. | RNF-06 |
| GitHub Actions | CI. | — | [Gratis en repositorios públicos](https://docs.github.com/en/billing/concepts/product-billing/github-actions). | No se controla el cambio; la versión publicada no se afecta. | — |

**Avisos de pago:** Mercado Pago espera la respuesta [22 segundos](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/additional-content/your-integrations/notifications/webhooks) y, si no la recibe, reintenta cada 15 minutos. Eso es más que los 10 minutos que dura la compra (RN-29), así que la app no depende solo del aviso: consulta el pago cuando el cliente vuelve a la web y antes de dar por vencida una compra. En localhost los avisos no llegan, salvo con un túnel, así que esa consulta es la que confirma el pago. Los avisos llegan a `/api/payment-notices`; si la firma no es válida, se rechazan (D-72).

**Medios de pago:** se excluyen los que se pagan en efectivo fuera de la web, porque no se acreditan en el momento (RN-06).

### 6.3 Consumo y capacidad

Estimado como si el local usara la aplicación, con unas 60 viandas por día. Con el 30 % guardado para el mostrador, la web vende hasta 42.

| Servicio | Cuándo se pide | Consumo | Hasta dónde alcanza |
| --- | --- | --- | --- |
| Mercado Pago | Al pagar, al recibir un aviso, al vencer una compra y al reembolsar. | Hasta 42 compras por día. | Sobra para este volumen. |
| Resend | Un recordatorio por pedido, más las fallas del local y las contraseñas. | Hasta 42 recordatorios por día, unos 920 por mes. | Alcanza con margen: aun con los 56 pedidos que admiten los turnos, queda por debajo de 100 por día. |
| Vercel | En cada visita, una vez por día para renovar los datos y cada 15 minutos para las tareas, de lunes a viernes de 8:00 a 16:00. | Archivos estáticos y una función para toda la API. Unas 2.300 tareas por mes, de 5.000. | Sobra para una demo. |
| Neon | En cada visita y en cada llamada de las tareas. | Con 0,25 CU, siempre encendida gastaría unas 182 horas de cómputo por mes. Cada tarea la despierta unos 5 minutos: unas 16 horas por mes, y 44 como máximo si no llegara a dormirse, más las visitas. | Alcanza con ese horario; todo el día, no (R-10). |

---

## 7. Fases

Cada fase deja algo que funciona en localhost. Se publica una sola vez, con la aplicación terminada (D-17). Los servicios reales llegan recién en la fase 6: hasta entonces se usan los adapters simulados (D-10).

| Fase | Qué incluye | Terminada cuando | Estado |
| --- | --- | --- | --- |
| 1 | **Base del proyecto:** repositorio, módulos vacíos con sus límites, base, Docker, CI y roles. (RF-03) | La app vacía se levanta en localhost siguiendo el README y cada cambio pasa los controles. | Hecho |
| 2 | **Acceso y menú:** cuentas, platos, menú semanal, stock y feriados. Emails por consola. (RF-01, RF-02, RF-04, RF-05, RF-10, RF-11, RF-12, RF-14, RF-16, RF-17) | Martín publica una semana y un cliente con cuenta la ve y la filtra. | Hecho |
| 3 | **Reservas:** compra, turnos, códigos y pagos simulados, con modo demo. (RF-13, RF-15, RF-20, RF-21, RF-22, RF-23, RF-24, RF-25, RF-26, RF-27, RF-80, RF-81, RF-84, RF-85) | Dos clientes no pueden quedarse con la misma última vianda, probado con tests de concurrencia. | Hecho |
| 4 | **Operación del local:** mostrador, retiro y cocina. (RF-40, RF-41, RF-42, RF-43, RF-44, RF-50, RF-51, RF-52) | Un pedido se recorre completo, de la reserva a la entrega. | Hecho |
| 5 | **Cancelaciones, cambios y avisos:** reembolsos simulados y emails en la bandeja de la demo. (RF-30, RF-31, RF-32, RF-33, RF-34, RF-35, RF-36, RF-37, RF-38, RF-60, RF-61, RF-62, RF-83) | Pasan todos los criterios de aceptación de cancelación y de falla del local. | Hecho |
| 6 | **Servicios reales:** adapters de Mercado Pago (D-71) y de Resend (D-74), probados contra servidores falsos. | Pasar de lo simulado a los servicios reales es solo configuración, sin cambiar las reglas de `orders`, y pasan los tests contra servidores que responden como su documentación. | Hecho |
| 7 | **Reportes, cierre y publicación:** reportes, revisión de los RNF, publicación en Vercel y Neon, y README con el problema, la arquitectura, las decisiones y capturas. (RF-70, RF-71, RF-72, RF-73) | Se cumplen los ocho RNF y la demo se recorre completa con los cuatro roles en una dirección pública. | Pendiente |

---

## 8. Decisiones

### Alcance y producto

- **D-01 — Solo retiro en el local.** Sin envíos. Alternativa: sumar reparto. Motivo: así trabaja el negocio. · RN-13
- **D-02 — Web adaptable.** Alternativa: aplicación móvil. Motivo: el cliente pidió una página y el presupuesto es acotado. · RNF-04
- **D-03 — Avisos por email.** Alternativa: WhatsApp, que queda para más adelante. Motivo: mantener simple el MVP. · RN-23, RF-60, RF-61
- **D-04 — Pago por adelantado.** Alternativa: pagar al retirar. Motivo: hoy se guarda comida para gente que no aparece. · RN-06, RF-23
- **D-05 — Stock guardado para el mostrador.** Alternativa: vender todo por la web. Motivo: hay clientes habituales que no van a reservar por internet. · RN-18, RF-13
- **D-06 — Cuenta obligatoria para reservar.** Alternativa: comprar como invitado. Motivo: el dueño quiere saber quién no retira sus pedidos. · RN-19, RF-01, RF-71
- **D-07 — Alérgenos solo informativos.** Alternativa: bloquear la compra. Motivo: el cliente decide con la información a la vista. · RN-24, RF-17
- **D-08 — Un solo medio de cobro online.** Mercado Pago procesa también las tarjetas. Alternativa: sumar otro procesador. Motivo: una sola integración para cobrar y reembolsar. · RN-06, RF-23, RF-31

### Arquitectura y técnica

- **D-09 — Monolito modular.** Un repositorio, un despliegue y una base, con módulos de límites claros. Alternativa: microservicios. Motivo: lo desarrolla una persona, el volumen es chico, y stock, cupo y pedido se guardan en una misma transacción. · Sección 2.1
- **D-10 — Adapters para los servicios externos.** Cada proveedor va detrás de una interfaz propia (`PaymentGateway`, `EmailSender`), con un adapter real y otro simulado para desarrollo y tests. La base de datos no lleva adapter. Alternativa: llamar al proveedor directo desde los módulos. Motivo: sumar, cambiar o sacar un servicio sin tocar las reglas de negocio. · Sección 6.2
- **D-11 — NestJS con React.** Alternativa: Next.js. Motivo: hay mucho trabajo de backend (tareas programadas, avisos de pago y concurrencia), y los módulos y la inyección de dependencias de NestJS encajan con D-09 y D-10. · Sección 2.4
- **D-14 — Demo con pagos simulados.** La aplicación publicada no cobra: usa pagos simulados y datos ficticios, y lo aclara a la vista. Alternativas: cobrar de verdad, que no tiene sentido porque el negocio no existe, o usar Mercado Pago de prueba, que obliga a tener una cuenta de desarrollador (D-71). · RF-23
- **D-16 — Tareas repetibles.** Cada tarea busca en la base lo que está pendiente y lo procesa. En localhost la dispara un reloj de Node cada minuto: es una sola tarea y no justifica sumar `@nestjs/schedule`; publicada, llega como un pedido a una ruta protegida con una clave (D-52). Alternativa: pg-boss, que necesita un servidor siempre encendido. Motivo: el mismo código sirve en los dos entornos. · RF-27, RF-36, RF-42, RF-60
- **D-20 — Un repositorio con varios paquetes.** `apps/api` (NestJS), `apps/web` (React) y `packages/contracts` (lo que usan los dos: validaciones y límites), con los workspaces de pnpm. Alternativas: un solo paquete, que mezcla las dependencias del servidor y del navegador; o dos repositorios, que obligan a publicar lo compartido y a coordinar versiones. Motivo: cada regla compartida se cambia en un solo lugar y en el mismo commit. · D-09, RN-28
- **D-21 — Rutas cerradas por defecto.** Un control único revisa todas las rutas de la API: la que no dice quién puede usarla queda cerrada, incluso para el administrador. El control vive en `identity`; las marcas (`@Public`, `@AllowRoles`), en `shared`, para que ningún módulo dependa de `identity`. Alternativa: proteger cada ruta a mano. Motivo: si alguien se olvida, la ruta falla cerrada y se nota, en lugar de quedar abierta sin que nadie lo sepa. · RF-03, RNF-03
- **D-22 — El primer administrador se crea con un comando.** `pnpm admin:create` escribe directo en la base, y ninguna ruta de la API permite crear ese rol. Alternativas: que lo sea la primera persona que se registra, o una página oculta. Motivo: en las dos podría quedarse con el rol alguien ajeno al local; el comando exige tener acceso a la base. · RF-03, RF-04
- **D-23 — La sesión viaja en una cookie `HttpOnly`.** El navegador la manda solo y JavaScript no puede leerla; las sesiones se guardan en la base, así que se pueden cerrar desde el servidor. Alternativa: un token en `localStorage`. Motivo: cualquier código que se cuele en la página podría llevárselo y usarlo desde otra computadora. El riesgo que agrega, pedidos hechos desde otra web, se limita con `SameSite=Lax` y controlando el origen. · RF-02, RNF-03
- **D-24 — React Router para las pantallas.** Alternativa: mostrar una u otra con una variable de estado. Motivo: cada pantalla tiene su dirección, así que funcionan el botón de volver, recargar y compartir un enlace. · Sección 6.1
- **D-25 — Los alérgenos se declaran siempre.** Al cargar un plato se marcan los que tiene o se elige «No contiene alérgenos»; sin una de las dos, no se guarda. Alternativas: aceptar la lista vacía, o mostrarle al cliente «sin información». Motivo: una lista vacía no distingue «no tiene» de «me olvidé», y el dato es de salud. «Sin gluten» no es una etiqueta: se deduce de que el plato no contiene gluten, para que no puedan contradecirse. · RF-10, RF-17, R-05
- **D-26 — El precio y el stock son de cada día.** Viven en el plato del día y no en el plato. Alternativa: un precio único por plato. Motivo: subir un precio no puede cambiar una semana ya publicada. Los precios viajan como texto y se guardan como `numeric`, porque un `number` de JavaScript no es exacto con decimales; la librería de cálculo se elige cuando haya que sumar (fase 3). · RF-11, RF-12
- **D-28 — Los días cerrados son una lista aparte, y mandan sobre el menú.** Un feriado y un cierre decidido por Martín son lo mismo: una fecha con un motivo. Cerrar un día no borra sus platos: se ocultan, y vuelven si se reabre. Alternativa: una marca en el menú de la semana. Motivo: permite cargar el año entero antes de que existan los menús. · RF-14, RN-03
- **D-29 — La API informa solo lo que el cliente necesita.** El menú público dice cuántas viandas se pueden reservar, y no el stock ni lo guardado para el mostrador. Los platos dados de baja no se muestran. Los filtros se aplican en la web y no quedan en la dirección, porque hablan de la salud de quien mira. Alternativa: mandar todo y ocultarlo en la pantalla. Motivo: cualquiera puede leer lo que responde la API. · RF-16, RF-17, RNF-03
- **D-30 — Al equipo se lo invita por email.** El administrador crea la cuenta sin contraseña, y la persona la elige desde un enlace que vence a las 48 horas y sirve una sola vez. En la base se guarda solo el hash del enlace. Quitar el acceso cierra las sesiones y anula los enlaces, sin borrar la cuenta. Alternativas: que el administrador invente la contraseña, o cambiarle el rol a una cuenta de cliente. Motivo: solo esa persona conoce su contraseña, y el enlace prueba que el email es suyo. Suma la dependencia de `identity` a `notifications`. · RF-04, RNF-03
- **D-31 — Recuperar la contraseña no revela quién tiene cuenta.** La respuesta es la misma exista o no el email, y no espera a que el email salga, porque la demora también delataría. Cambiar la contraseña cierra las sesiones y anula los demás enlaces de esa persona. Alternativa: avisar que el email no tiene cuenta. Motivo: cualquiera podría armar la lista de clientes probando emails. En Vercel se pide que la función siga encendida hasta que el email salga (`waitUntil`); si el proveedor falla, no se reintenta y la persona tiene que pedirlo otra vez. No va a la bandeja de salida (D-64), porque el enlace quedaría legible en la base y esperaría hasta la próxima tarea. · RF-05, RNF-03
- **D-32 — Los componentes de la interfaz son propios y pocos.** `ui/` tiene las piezas que se reutilizan y no conoce el negocio; `layout/`, la barra; cada funcionalidad, sus componentes. Colores y letras se definen una sola vez, en `index.css`. Alternativas: Atomic Design, que es mucho para unas diez piezas, o shadcn/ui, que habría que rediseñar. Motivo: un cambio de diseño se hace en un solo lugar. · RNF-07
- **D-33 — La bandeja 3D es un paquete aparte y un adorno.** Vive en `packages/tray-3d`, muestra platos de ejemplo, con un menú distinto para cada día de la semana, y se descarga después del texto. Si el navegador no puede dibujarla, la portada funciona igual; si se pidió menos movimiento, queda quieta. Alternativas: un video, que pesa más y no se puede girar, o incluirla en el código principal, que demoraría la primera carga. Motivo: el resto de la web no conoce three.js y la carga no depende de él. · RNF-05, RNF-07
- **D-34 — El administrador trabaja en dos pantallas.** «Menú» junta la semana y los platos, que se usan en la misma tarea; «Local», los días sin atención y el equipo, que casi no cambian. Un plato se edita en una ventana, para no perder el menú que se está armando. Alternativas: una pantalla por tema, que obliga a ir y volver, o una sola para todo, que mezcla lo de cada semana con lo de cada tanto. · RF-04, RF-10, RF-11, RF-14
- **D-35 — La semana se arma en un tablero.** Los cinco días se ven juntos, cada uno en su columna, y los platos se suman de a varios desde una ventana. Una semana vacía puede empezar como copia de la anterior, sin los días cerrados ni los platos dados de baja. Si no entran, se ve un día por vez. Alternativas: los días uno debajo del otro, que obliga a recorrer la pantalla para comparar; o una tabla de platos por días, que con muchos platos queda casi vacía. · RF-11, RF-12
- **D-36 — Las fotos de los platos van en PostgreSQL.** Cada una en una tabla aparte, para que leer los platos no las traiga, y se guarda en la misma transacción que el plato. Al cambiarla cambia su dirección, así que el navegador puede conservar la anterior sin volver a pedirla. La web la achica antes de enviarla. Alternativas: un servicio de archivos, que suma una cuenta y puede dejar fotos sin plato si falla a mitad de camino; o una carpeta del servidor, que en Vercel no se conserva. Motivo: unos 50 platos ocupan entre 7 y 8 MB, y el plan gratis de Neon da 1 GB. · RF-10, RF-16, RNF-05
- **D-37 — Los turnos se calculan, no se crean por adelantado.** Salen del horario y la duración que configura el administrador, y ese horario se guarda con el primer pedido del día. Los lugares libres se cuentan a partir de los pedidos. Alternativas: una tarea que cree los turnos de cada día, que si falla no deja reservar; o un contador de lugares, que puede quedar distinto de los pedidos reales. · RN-04, RN-38, RF-15, RF-21
- **D-38 — Reservar bloquea filas de la base.** La compra bloquea sus platos y sus días de retiro, siempre en el mismo orden, cuenta lo ocupado y recién ahí guarda. Quien llega al mismo tiempo espera unos milisegundos. Alternativas: controlar sin bloquear, que vende de más (probado); o reintentar cuando dos compras chocan, que rinde mejor con mucho volumen pero es más difícil de seguir. · RNF-01, RF-20, RF-21, RF-27
- **D-39 — El catálogo pregunta por los pedidos sin conocerlos.** Para descontar lo reservado define una interfaz (`TakenMeals`), que `orders` implementa: responde cuántas viandas se reservaron y cuántas se vendieron. Así la dependencia sigue en un solo sentido. Alternativas: que `catalog` use a `orders`, que crea un círculo; o un contador de reservas en cada plato, que puede quedar distinto de los pedidos. · Sección 2.1, RN-18, RN-34, RN-35
- **D-40 — Lo elegido se guarda en el navegador hasta comprar.** Se puede armar el pedido sin cuenta, y sigue ahí al recargar. Solo guarda qué plato y cuántos: el precio y lo disponible salen siempre del menú. Elegir no aparta viandas; eso pasa al tocar «Ir a pagar». Alternativa: guardarlo en la base, que permite seguir en otro dispositivo pero obliga a tener cuenta para empezar. · RF-20, RF-27, RN-29
- **D-41 — `orders` pregunta por el pago, y lo confirma en una sola transacción.** Al volver el cliente, antes de vender y una vez por minuto, `orders` le pregunta a `payments` cómo salió. En la misma transacción se guarda el resultado y se confirma el pedido o se anota el reembolso, así que un corte no deja un cobro sin pedido. Un aviso de Mercado Pago solo dispara esa misma consulta (D-72). Alternativa: que `payments` avise con un evento, que se pierde si la aplicación se corta justo después de cobrar. · RF-24, RF-27, RNF-02
- **D-42 — Una vianda vencida no se vende sin preguntar antes si se pagó.** Al empezar una compra se ponen al día las vencidas. Si el proveedor no responde, no se vende. Lo que se acredita después de vencer, o de una compra ya reemplazada, se devuelve entero. Alternativa: soltar las viandas por fecha y arreglar los choques con reembolsos, que deja sin comida a quien pagó a tiempo. · RN-29, RN-39, RF-27
- **D-43 — El pago simulado imita a un proveedor real.** Tiene su pantalla, su tabla y su propia dirección, y el resto de la aplicación lo usa por la misma interfaz que Mercado Pago. No pide datos de tarjeta, para que nadie escriba los suyos. Alternativa: marcar la compra como pagada con un botón, que no prueba rechazos, demoras ni reembolsos. · D-10, D-14, RF-23
- **D-44 — Un porcentaje nuevo vale enseguida para todos los días.** Lo ya reservado no cambia: si la web vendió más de lo que ahora le toca, deja de vender ese plato. Alternativa: guardar el porcentaje en cada día al publicar, que obliga a corregir semana por semana cuando hace falta más o menos comida en el mostrador. · RN-18, RF-13
- **D-45 — En la demo, cada visitante tiene sus propias cuentas, una por rol.** Se crean al tocar el botón, y al cambiar de rol se vuelve a la misma. Alternativa: una cuenta compartida por rol, más simple, pero cada visitante vería y pisaría los pedidos de los demás. · RF-80, RNF-08
- **D-46 — La demo se prende con `DEMO_MODE`, y apagada no existe.** Sin esa variable, sus rutas no se cargan. La web lee la misma variable al compilarse. Alternativa: cargar siempre las rutas y rechazar los pedidos; un error en ese control dejaría entrar a cualquiera como administrador. · RF-80, RF-85, RNF-03
- **D-47 — La renovación de la demo borra todo y carga los datos por los mismos servicios que usa la web.** Se vacían todas las tablas menos las que carga una migración: así, una tabla nueva también se vacía sin que nadie se acuerde. Al entrar por los servicios, los datos de ejemplo cumplen las mismas reglas que los reales. Durante unos segundos la demo queda sin menú, y si se corta, se repite. Alternativas: restaurar una copia de la base, más rápida, pero con fechas fijas que vencen; o marcar qué cargó cada visitante, que obliga a los demás módulos a saber que existe la demo. · RF-81, RNF-08
- **D-48 — En local, la demo se renueva solo a mano.** `pnpm demo:reset` dice qué base va a borrar y pide escribir «borrar». Alternativa: que corra sola también en local, que borraría sin aviso lo que cargó quien programa. · RF-81
- **D-49 — La prueba de concurrencia hace compras reales en una semana de 1900.** Usa los mismos servicios que la web, con la hora puesta en esa fecha. El menú solo muestra de hoy en adelante, así que nadie ve ese plato, y ningún otro módulo sabe que la prueba existe. Cada una usa su propia semana, para que dos visitantes no se mezclen. Alternativas: marcar los platos de prueba, que obliga al catálogo y a los pedidos a excluirlos en cada consulta; o una animación con el resultado fijo, que no prueba nada. · RF-84, RNF-01
- **D-50 — La web y la API son dos servicios de un mismo proyecto de Vercel.** La web se entrega como archivos estáticos y la API corre como una función; `vercel.json` manda `/api` a una y el resto a la otra. Comparten dirección, así que la cookie funciona igual que en localhost, y se publican juntas. [Services](https://vercel.com/docs/services) está en beta: si cambiara, se toca solo ese archivo. Alternativas: que NestJS entregue también la web, que gastaría una función por cada archivo; o dos proyectos, que se publican por separado y pueden quedar desparejos. · RNF-05, RNF-06
- **D-51 — Los intentos se cuentan en PostgreSQL.** Better Auth guarda cuántas veces se llamó a cada ruta desde cada dirección: 3 inicios de sesión cada 10 segundos. En la demo, además, se crean hasta 20 cuentas por minuto entre todos los visitantes. Alternativas: contar en memoria, que en Vercel da una cuenta distinta en cada copia de la aplicación; o Redis, más rápido, pero otro servicio para mantener. · RF-02, RF-80, RNF-03
- **D-52 — Las tareas publicadas las dispara Vercel Schedules.** Llama a `/api/tasks/…` con la clave `CRON_SECRET`; sin ella no pasa nadie, ni el administrador. Una tarea que llega dos veces no rompe nada: la renovación espera su turno. También está en beta, y se cambia sin tocar el código. Alternativas: GitHub Actions, que era el plan y se apaga a los 60 días sin actividad en el repositorio; o los Cron Jobs de Vercel, que en el plan gratis corren una vez por día. · RF-27, RF-81, RNF-08
- **D-53 — Se publica solo `main`, y las tablas se actualizan al compilar.** Así nadie se conecta a la base publicada desde su computadora ni se olvida una migración. Si la migración falla, sigue en pie la versión anterior; por eso una migración no puede romper el código que ya está publicado. Las otras ramas no se publican, porque usarían la misma base. Alternativas: correr las migraciones a mano, o una base por rama, que se justifica con más gente en el proyecto. · RNF-06
- **D-54 — La API decide si un pedido se puede entregar, y dice por qué no.** Una función recibe el pedido y la hora, y la usan la búsqueda y la entrega, así no pueden contradecirse. Al entregar se bloquea el pedido y se vuelve a controlar: el mismo código no sirve dos veces, ni a la vez (probado). Alternativa: que lo decida la pantalla, que depende de la hora de esa computadora y se puede saltear. · RF-40, RF-41, RN-14, RN-15
- **D-55 — El mostrador ve qué lleva el pedido, pero no de quién es.** Para retirar alcanza con el código (RN-13), y así `orders` no depende de `identity`. Alternativa: mostrar el nombre, que ayuda a detectar un código ajeno pero expone un dato que ninguna regla pide. · RF-40, RNF-03
- **D-56 — En la demo se entrega cualquier día y a cualquier hora.** Quien la visita de noche o un domingo no podría probar el retiro. `orders` pregunta por un permiso opcional que en el local nadie da; lo da `demo`, así que `orders` no sabe que existe. Sigue haciendo falta que la cocina lo termine, y la pantalla avisa cómo funciona en el local. Alternativas: cambiar la hora de toda la demo, que confunde el resto de las reglas; o un `if` con `DEMO_MODE` adentro de `orders`. · RF-41, RF-80, RN-14, RN-15
- **D-57 — La web y el mostrador venden por el mismo método.** Los dos bloquean la misma fila antes de contar, así que no pueden vender la misma vianda (probado con las dos a la vez). Cambia solo el límite: la web no llega a lo guardado, y el mostrador no llega a lo reservado. Alternativa: un stock para cada uno, más simple, pero contradice RN-17 y deja comida sin vender de un lado mientras falta del otro. · RNF-01, RF-43, RF-44
- **D-58 — La cocina se actualiza al volver a la pestaña o con un botón.** Las reservas cierran a las 11:00, antes de que se arme cada pedido, así que los números casi no cambian mientras se cocina. Alternativas: preguntar cada pocos segundos, que dejaría encendida la base gratuita todo el día (R-10); o que el servidor avise, que en Vercel necesita otro servicio. · RF-50, RF-51
- **D-59 — El id de una venta de mostrador lo elige la pantalla.** Si se corta la conexión, se repite el envío con el mismo id y queda una sola venta; si en el medio cambiaron los platos, se avisa. Alternativas: un id de la base, con el que cada reintento vende de nuevo; o apagar el botón, que no protege de un corte. · RF-43, RNF-01
- **D-60 — «Listo» se puede deshacer hasta que se entrega.** Con las manos ocupadas es fácil tocar el pedido de al lado. Alternativa: pedir confirmación, que suma un toque a cada pedido para evitar un error poco común. · RF-52
- **D-61 — Se cancela y se anota el reembolso juntos; la plata se pide después.** El pedido cancelado y su reembolso se guardan en una sola transacción, y recién entonces se le pide al proveedor. Si se corta en el medio, la tarea programada lo retoma; si el proveedor lo rechaza, el pedido queda cancelado y el reembolso, fallido. Repetir la cancelación no devuelve dos veces: el pedido ya está cancelado y la base admite un reembolso por pedido. Alternativa: pedir la plata primero y cancelar después, que ante un corte devuelve un pedido que sigue en pie. · RF-30, RF-31, RN-11
- **D-62 — Se cambia el turno, no el día, y el código queda igual.** El pedido pasa a otro turno con el mismo control de lugares que una compra: si no hay, conserva el que tenía, y dos clientes no se llevan el mismo lugar (probado). Otro día tiene otros platos, precios y stock: para eso se cancela y se pide de nuevo. Alternativa: soltar el turno viejo y después pedir el nuevo, que puede dejar el pedido sin ninguno. · RF-33, RN-20, RNF-01
- **D-63 — Los reembolsos fallidos se reintentan de a uno.** El administrador ve de qué pedido son y cuánto falta devolver. Tocar dos veces no devuelve dos: el reembolso conserva su id, y el proveedor reconoce el repetido. Alternativas: reintentar solo cada tanto, que insiste sin que nadie arregle la causa, como la falta de saldo; o un botón para todos, que se justifica con más volumen. · RF-38, R-04
- **D-64 — Los avisos se anotan en una bandeja de salida.** Es el patrón outbox: el email se guarda en la misma transacción que el cambio que lo causa, y se envía después. Si el proveedor no responde, sale en la próxima tarea; si ya no sirve, como un recordatorio después del turno, se descarta y queda registrado. Alternativas: enviarlo dentro de la transacción, que avisa algo que quizás se deshace y la deja esperando a otro servicio; o enviarlo después sin anotarlo, que lo pierde ante un corte. Si se corta justo después de enviar, el reintento lleva la misma clave y Resend no lo manda de nuevo, mientras no pasen 24 horas. · RF-60, RF-61, RF-62
- **D-65 — Las fallas del local se resuelven comparando, no reaccionando.** Una sola tarea busca pedidos pagados que el local no puede cumplir y resuelve la diferencia: avisa, devuelve o cancela. Corre al cerrar un día o marcar un plato, y cada 15 minutos. Así también alcanza a quien terminó de pagar justo después. Alternativa: resolver solo en el momento del cambio, más directo, pero lo que no se vio en ese instante no se arregla nunca. · RF-34, RF-36, RF-37, D-16
- **D-66 — «No disponible» es un dato del plato de ese día.** Que a un pedido le falte un plato se calcula, no se guarda en cada línea. No se puede deshacer, porque ya hay clientes avisados. No afecta a un pedido listo: esa comida ya está hecha. Alternativa: marcar cada línea reservada, que puede quedar distinta del plato y se olvida de los pedidos nuevos. · RF-34, RF-52
- **D-67 — Al cambiar un plato, la línea vieja se cierra y se suma otra.** La nueva guarda el menor de los dos precios, así cancelar después no devuelve de más. Se cambia toda la cantidad por un solo plato, sin límite de hora. Si se devuelve lo único que quedaba, el pedido se cancela. Alternativas: pisar la línea, que borra qué se había comprado; o repartir la cantidad entre varios platos, que complica la pantalla para un caso raro. · RF-35, RN-12, RN-30
- **D-68 — Antes de cerrar un día se dice a cuántos pedidos afecta.** Si hay alguno pagado, la pantalla lo cuenta y pide confirmar; si no hay, cierra directo. Volver a abrir el día no recupera los pedidos: la plata ya se devolvió. Alternativa: no dejar cerrar un día con pedidos, que obligaría a cancelarlos de a uno justo cuando algo salió mal. · RF-37, RN-32
- **D-69 — `orders` le pide a `identity` a quién escribirle.** Un servicio devuelve solo el nombre y el email. El mostrador sigue sin ver de quién es un pedido (D-55). Alternativa: copiar el email en cada compra, que queda viejo si la persona lo cambia. · RF-60, RF-61, RF-62
- **D-70 — En la demo, los emails quedan en una bandeja.** `demo` reemplaza al que envía, sin que `notifications` sepa que existe. Cada visitante ve los de sus cuentas, con cualquier rol; los enviados a otras direcciones, como la invitación a un empleado, no se muestran a nadie. Alternativa: una bandeja común, que mostraría los datos de los demás. · RF-83, D-18, RNF-08
- **D-71 — El adapter de Mercado Pago se escribe sin probarlo con el servicio real.** Probarlo exige una cuenta de desarrollador, y se decidió no crearla. Se escribió con la documentación y el código del SDK oficial, y se prueba contra un servidor falso que rechaza lo que la documentación no admite. Eso comprueba nuestra parte, no que Mercado Pago responda así (R-11). Se activa con dos claves, y la aplicación no arranca si falta una, si `WEB_URL` no es https o si la demo está prendida. Usa `fetch` y no el SDK, porque son cuatro llamadas. Alternativas: dejar solo los pagos simulados, que no muestra cómo se integra un proveedor; o probar con Stripe, que también pide una cuenta y no es lo que usaría el local. · D-08, D-10, RF-23, RF-31
- **D-72 — Un aviso de pago se comprueba, pero no se le cree.** La firma dice que lo mandó Mercado Pago; cómo salió el pago se le pregunta después. Así, un aviso repetido, viejo o desordenado no hace daño, y no hace falta guardar cuáles llegaron. Si la consulta falla, se responde con un error para que vuelvan a avisar. El aviso lo recibe `orders`, que sabe qué hacer con la compra; `payments` controla la firma y dice de qué compra es. Alternativa: usar el estado que trae el aviso, que puede estar viejo. · D-41, RNF-02
- **D-73 — Con Mercado Pago, un rechazo no cierra el cobro.** En el mismo enlace se puede probar con otra tarjeta. Si se cerrara con el primer rechazo, el segundo intento quedaría cobrado y sin pedido. El enlace vence junto con la compra. Alternativa: abrir otro cobro tras cada rechazo, como en los pagos simulados, que dejaría el enlace anterior todavía activo. · RF-25, RN-29, RNF-02
- **D-74 — El adapter de Resend, igual que el de Mercado Pago.** Tampoco se creó una cuenta: se escribió con su documentación y el código de su SDK, y se prueba contra un servidor falso (R-12). Se activa con una clave y un remitente. La demo sigue usando su bandeja aunque estén (D-70). Publicada sin la demo, la aplicación no arranca si faltan: los enlaces de contraseña quedarían escritos en los registros. Alternativas: enviar por SMTP con una casilla propia, que tampoco evita la cuenta y suma una dependencia; o dejar solo la terminal, que no sirve para un local. · D-10, D-31, RF-05, RF-60, RF-61, RF-62
- **D-17 — Publicada en Vercel, con planes gratis.** Se desarrolla en localhost y se publica con la aplicación terminada, en la fase 7, con la base en Neon. Publicar al terminar la fase 3 habría detectado antes los problemas de Vercel, pero mostraría una aplicación a medias; para bajar ese riesgo, la publicación ya está preparada y se probó compilarla. Vercel [ejecuta NestJS como una función](https://vercel.com/docs/frameworks/backend/nestjs). Lo que cambia entre entornos va en variables de entorno. Alternativas: solo localhost, que nadie probaría, o Railway y Render, con costo fijo. Motivo: un link que se puede probar es más útil en un portafolio. · RNF-06, Sección 6.3
- **D-18 — Modo demo.** La versión pública permite entrar con cualquier rol, paga de mentira y no envía emails. Alternativa: pedir registro como en un local real. Motivo: quien evalúa un portafolio le dedica pocos minutos. Los adapters de D-10 lo permiten sin tocar las reglas de negocio. · RF-80 a RF-85
- **D-19 — Volumen chico.** El caso se dimensiona en 60 viandas por día y 4 pedidos por turno. Alternativa: 120 viandas y 12 pedidos, como en el caso inicial. Motivo: entra con margen en los planes gratis. Stock, cupos y concurrencia se resuelven igual con cualquier volumen. · RN-04, Sección 6.3

---

## 9. Parámetros

«Dónde» se completa al programar.

| Parámetro | Valor | Dónde | Requerimiento |
| --- | --- | --- | --- |
| Hora de cierre | 11:00 del día de retiro | `pickup.ts` | RF-20, RF-30, RF-33 |
| Horario de retiro | 11:30 a 15:00 | Pantalla «Local» | RF-15, RF-21, RF-42 |
| Duración de un turno | 15 minutos | Pantalla «Local» | RF-15, RF-21 |
| Cupo por turno | 4 pedidos | Pantalla «Local» | RF-15, RF-21 |
| Stock guardado para el mostrador | 30 % por plato | Pantalla «Local» | RF-13 |
| Máximo de viandas por pedido | 10 | `order.ts` | RF-20 |
| Plazo para pagar | 10 minutos | `purchases.service.ts` | RF-27 |
| Cuánto se sigue consultando un pago abierto | 24 horas | `purchase-payments.service.ts` | RF-27 |
| Código de retiro | 6 caracteres, sin vocales ni 0, 1 o L | `pickup-code.ts` | RF-25 |
| Validez de una invitación al equipo | 48 horas | `staff.service.ts` | RF-04 |
| Validez de un enlace para cambiar la contraseña | 1 hora | `auth.ts` | RF-05 |
| Recordatorio de retiro | 60 minutos antes del turno; si se reservó con menos tiempo, no se envía. Publicada puede salir más tarde, porque la tarea corre cada 15 minutos | `reminders.service.ts` | RF-60 |
| Pruebas de concurrencia | 4 por minuto, entre todos los visitantes | `concurrency.service.ts` | RF-84 |
| Cuentas nuevas en la demo | 20 por minuto, entre todos los visitantes | `demo-access.service.ts` | RF-80 |
| Inicios de sesión | 3 cada 10 segundos por dirección (valor de Better Auth) | `auth.ts` | RF-02 |
| Renovación de la demo | Todos los días a las 5:00 | `vercel.json` | RF-81 |
| Tareas publicadas | Cada 15 minutos, de lunes a viernes: los pagos vencidos y las fallas del local, de 8:00 a 16:00; los recordatorios, de 10:00 a 15:00, y los pedidos no retirados, de 11:00 a 16:00. Si el local cambia mucho su horario, hay que ajustarlas | `vercel.json` | RF-27, RF-36, RF-42, RF-60 |
| Tamaño máximo de una foto | 200 KB | `dish-photo.ts` | RF-10 |
| Días de atención | Lunes a viernes, salvo feriados | — | RF-14, RF-20 |

---

## 10. Riesgos y preguntas abiertas

### Riesgos

| Id | Riesgo | Probabilidad | Impacto | Mitigación |
| --- | --- | --- | --- | --- |
| R-01 | Se vende dos veces la última vianda o el último lugar de un turno. | Media | Alto | Bloqueo en la base y tests de concurrencia (RNF-01). |
| R-02 | El aviso de un pago llega tarde, repetido o no llega. | Media | Alto | Consultar el pago antes de vencer la compra. Un aviso repetido no cambia nada (D-72). |
| R-03 | Se superan los 100 emails por día del plan gratis, por ejemplo si se cierran varios días juntos con reservas. | Baja | Medio | Los que no salen quedan anotados y se reintentan solos hasta que vencen (D-64). El estado del pedido siempre se ve en la web. |
| R-04 | No hay saldo en Mercado Pago para reembolsar. | Baja | Alto | El reembolso queda como fallido y el administrador lo reintenta (RF-38). |
| R-05 | Las etiquetas de alérgenos se cargan mal y alguien se enferma. | Baja | Alto | Etiquetas obligatorias al crear un plato (aunque sea «sin alérgenos») y aviso de consultar en el local ante una alergia. |
| R-06 | El alcance es grande para una sola persona. | Alta | Medio | Fases que funcionan por separado; desde la fase 4 ya hay algo para mostrar. |
| R-08 | Vercel demora las tareas, o cambia Services o Schedules, que están en beta. | Media | Bajo | Los vencimientos se controlan por fecha (D-16). Lo que depende de Vercel está en `vercel.json`, y las tareas son pedidos comunes que puede hacer cualquier otro servicio. |
| R-09 | Un visitante desordena la demo o carga algo ofensivo que ven los demás. | Media | Medio | Renovación diaria (RF-81), límites de uso y de largo de texto, y datos de otros ocultos (RNF-08). |
| R-10 | Se agota el plan gratis de Neon o la primera visita tarda por la base suspendida. | Media | Medio | Tareas solo en horario del local, consultas acotadas y un indicador de carga. |
| R-11 | El adapter de Mercado Pago falla con el servicio real, porque nunca se usó (D-71). | Media | Alto si el local lo activa; nulo en la demo | Antes de cobrar de verdad hay que probarlo con una cuenta de prueba. Sobre todo: cuánto tarda la búsqueda en mostrar un pago recién hecho; si un reembolso rechazado se puede repetir con la misma clave; y si se puede pagar dos veces el mismo enlace, porque el segundo pago hoy no se detecta. |
| R-12 | El adapter de Resend falla con el servicio real, porque nunca se usó (D-74). | Baja | Medio si el local lo activa; nulo en la demo | Antes de usarlo hay que verificar un dominio propio y enviarse uno de cada tipo. La documentación no aclara si alcanza con el texto, sin una versión HTML; el código de su SDK lo admite. |

### Preguntas abiertas

Las resueltas (P-01 a P-17) están en `docs/historial.md`.

| Id | Pregunta | Para cuándo |
| --- | --- | --- |
| P-18 | ¿Cómo se corrige una venta de mostrador mal registrada? Hoy no se puede anular desde la pantalla. | Antes de los reportes (fase 7) |

---

## 11. Anexo: cálculos con ejemplo

### Stock disponible (RN-05, RN-17, RN-18)

Un plato con 20 viandas y 30 % guardado para el mostrador:

| Momento | Cuenta | Puede vender la web | Puede vender el mostrador |
| --- | --- | --- | --- |
| Al publicar | 20 × 30 % = 6 guardadas | 20 − 6 = 14 | 20 |
| Se reservan 10 en la web | 20 − 10 = 10 sin reservar | 10 − 6 = 4 | 10 |
| Se reservan otras 4 | 10 − 4 = 6 sin reservar | 6 − 6 = 0 | 6 |

Si el 30 % no da entero, se redondea hacia arriba: con 15 viandas, 15 × 30 % = 4,5, así que se guardan 5 y la web puede vender 10.

### Capacidad de retiro (RN-04)

De 11:30 a 15:00 hay 3,5 horas: 210 ÷ 15 = 14 turnos. Con 4 pedidos por turno, el máximo es 14 × 4 = **56 pedidos por día**, más que las 42 viandas que puede vender la web.
