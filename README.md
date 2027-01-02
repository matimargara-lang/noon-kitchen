# Noon Kitchen

[![CI](https://github.com/matimargara-lang/noon-kitchen/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/matimargara-lang/noon-kitchen/actions/workflows/ci.yml)

Aplicación web para reservar y pagar viandas que se retiran en el local.

Es un proyecto de aprendizaje y portafolio: el local y su dueño son ficticios.

## El problema

Noon Kitchen vende comida preparada en una zona de oficinas. Al mediodía se arman filas, a veces se vende comida que ya estaba reservada, y se tira la que nadie pasa a buscar.

La aplicación permite elegir los platos y un turno de retiro, y pagar por adelantado. La web y el mostrador comparten el mismo stock.

## Estado

En desarrollo. El local ya puede cargar sus platos, armar y publicar el menú de la semana, marcar los días cerrados e invitar a su equipo. Los clientes pueden crear su cuenta, filtrar el menú por alérgenos y dieta, reservar viandas con su horario de retiro, pagar, recibir un código por cada pedido y, hasta las 11:00 del día del retiro, cambiar su horario o cancelarlo con reembolso. Si el local cierra un día o se queda sin un plato, la aplicación avisa por email y devuelve la plata, o deja elegir otro plato sin pagar de más. La cocina ve cuánto preparar y marca los pedidos listos; el mostrador los busca por su código, los entrega y registra las ventas sin reserva, con el mismo stock que la web. **Los pagos y los emails son simulados**: la demo no cobra nada y muestra los emails en una bandeja propia.

El plan completo está en las [fases de la ERS](docs/ers.md#7-fases).

## Cómo probarlo

Hace falta [Node.js](https://nodejs.org) 24.15 o una versión 24 más nueva, [pnpm](https://pnpm.io/installation) 12 y [Docker](https://www.docker.com/products/docker-desktop/) abierto.

```sh
git clone https://github.com/matimargara-lang/noon-kitchen.git
cd noon-kitchen
pnpm install
cp .env.example .env
pnpm db:up
pnpm db:migrate
pnpm demo:reset
pnpm dev
```

`pnpm demo:reset` carga platos, menús y pedidos de ejemplo. Antes **borra todo lo que haya en la base**, así que pide confirmarlo.

Abrí <http://localhost:5173> y tocá «Elegir un rol» para entrar como cliente, cocina, mostrador o administrador. Para ver un pedido de punta a punta, seguí ese orden. Si la web no puede conectarse, esperá unos segundos a que arranque la API y recargá.

Ese acceso sin contraseña es del modo demo. Para apagarlo, poné `DEMO_MODE=false` en `.env`, y creá tu administrador con `pnpm admin:create`.

Los emails, como las invitaciones, no se envían: aparecen en la terminal donde corre `pnpm dev`.

| Comando                       | Qué hace                                                 |
| ----------------------------- | -------------------------------------------------------- |
| `pnpm dev`                    | Levanta la web y la API, y las actualiza con cada cambio |
| `pnpm check`                  | Corre los controles: ESLint, formato, tipos y tests      |
| `pnpm build`                  | Compila todo                                             |
| `pnpm db:up` / `pnpm db:down` | Prende o apaga la base, sin perder los datos             |
| `pnpm db:migrate`             | Crea o actualiza las tablas                              |
| `pnpm demo:reset`             | Borra todo y vuelve a cargar los datos de ejemplo        |
| `pnpm admin:create`           | Crea una cuenta de administrador                         |

Los tests de la API crean su propia base temporal con Docker, así que no tocan los datos de desarrollo.

## Cómo está armado

| Carpeta              | Contenido                                         |
| -------------------- | ------------------------------------------------- |
| `apps/web`           | La web: React, Vite y Tailwind CSS                |
| `apps/api`           | La API: NestJS, Drizzle y PostgreSQL              |
| `packages/contracts` | Lo que comparten: validaciones y límites, con Zod |
| `packages/tray-3d`   | Bandeja 3D de la portada, con three.js            |

La API es un **monolito modular**: una sola aplicación, dividida en módulos que solo se usan entre sí por su entrada pública. Las flechas son las únicas dependencias permitidas, y ESLint rechaza las demás.

```mermaid
flowchart LR
  orders --> catalog
  orders --> payments
  orders --> notifications
  reports --> orders
  reports --> catalog
  identity --> notifications
  demo --> catalog
  demo --> identity
  demo --> orders
  demo --> payments
```

## Algunas decisiones

- **Monolito modular y no microservicios.** El stock, el turno y el pedido tienen que guardarse juntos o no guardarse. Con una sola base alcanza una transacción.
- **Rutas cerradas por defecto.** Si alguien olvida indicar quién puede usar una ruta de la API, no entra nadie. Un olvido se nota enseguida en lugar de abrir un hueco de seguridad.
- **Tests contra PostgreSQL real.** Una base simulada no reproduce los bloqueos, que son los que evitan vender dos veces la misma vianda. En <http://localhost:5173/demo/concurrencia> se puede ver en vivo: 20 compras a la vez por la última.

- **Un proveedor de pagos que se puede cambiar.** Las reservas no saben quién cobra: hablan con una interfaz, y detrás hay pagos simulados o Mercado Pago. Con los emails es igual.

Las demás, con sus alternativas, están en las [decisiones de la ERS](docs/ers.md#8-decisiones).

## Mercado Pago y Resend

La API incluye las dos integraciones. Con Mercado Pago prepara el cobro, valida la firma de los avisos, consulta el resultado y reembolsa; con Resend envía los emails. Se activan con las claves que explica [.env.example](.env.example).

**Nunca se usaron con los servicios reales**, porque el proyecto no tiene cuentas. Están escritas con su documentación y probadas contra servidores falsos que los imitan ([Mercado Pago](apps/api/test/fake-mercado-pago.ts) y [Resend](apps/api/test/fake-resend.ts)). Antes de usarlas en un local habría que probarlas con cuentas de prueba; la [ERS](docs/ers.md#10-riesgos-y-preguntas-abiertas) dice qué mirar primero (R-11 y R-12).

## Publicarlo

Todavía no está publicado: se hace con la aplicación terminada. La web y la API van juntas en Vercel, con la base en Neon.

## Documentación

- [ERS](docs/ers.md): qué tiene que hacer la aplicación y con qué reglas.
- [Historial](docs/historial.md): cómo cambió ese documento.
- [Estándares de código](docs/estandares.md).
