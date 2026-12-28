# Estándares de código

Cómo se escribe el código de Noon Kitchen. Lo que no cumpla se corrige al tocarlo.

Se basa en guías reconocidas, adaptadas a este stack:

- [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html): lenguaje, nombres, tipos, errores y comentarios.
- [Reglas de React](https://react.dev/reference/rules) y [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect): componentes, hooks y estado.
- [Documentación de NestJS](https://docs.nestjs.com): módulos, inyección de dependencias y guards.
- _Refactoring_, de Martin Fowler (cap. 3): los malos olores del código.
- _Software Engineering at Google_ (cap. 12, «Unit Testing»): tests.

Las reglas del negocio y de la arquitectura están en `docs/ers.md`; este documento no las repite.

**Cómo leerlo.** **Debe**: se cumple siempre; si no se puede, un comentario explica por qué. **Conviene**: se cumple salvo que haya una razón clara. Cada regla tiene un código (E-01) para citarla en una revisión.

**Qué no se toma de las guías.** El formato (comillas, sangría, punto y coma, largo de línea) lo decide Prettier. Tampoco las reglas de Angular.

---

## 1. Nombres

- **E-01 (Debe).** Los nombres dicen qué son para alguien que llega nuevo: sin abreviaturas ambiguas ni letras comidas (`movementCount`, no `mvCnt`). Excepción: variables que viven menos de 10 líneas (`i`, `p` en un `map` corto).
- **E-02 (Debe).** Casing: `UpperCamelCase` para tipos, interfaces y componentes; `lowerCamelCase` para variables, funciones y propiedades; `CONSTANT_CASE` solo para constantes del nivel del módulo. Las siglas van como palabras (`apiUrl`, `orderId`, no `orderID`).
- **E-03 (Debe).** El nombre no repite el tipo (`priceMoney`, `IOrder`, `userList: User[]` → `price`, `Order`, `users`).
- **E-04 (Debe).** Identificadores en inglés; comentarios, textos de la interfaz y nombres de tests en español rioplatense.
- **E-05 (Conviene).** Las funciones se nombran con un verbo (`reserveStock`, `readFilters`); las que devuelven booleano, como pregunta (`isPublished`, `hasFreeSlots`).

## 2. Módulos, imports y exports

- **E-06 (Debe).** Exports con nombre, nunca `export default`. Excepción: los archivos de configuración que lo exigen.
- **E-07 (Debe).** Se exporta solo lo que se usa afuera del archivo. Lo que es interno queda sin `export`.
- **E-08 (Debe).** Nada de `export let` ni de estado mutable exportado. Si hace falta, una función que lo devuelva.
- **E-09 (Debe).** Clases solo para lo que NestJS maneja (módulos, controladores, servicios, adapters y guards), para errores propios y para objetos del dominio con estado y reglas. Nada de clases que solo agrupan funciones estáticas: se exportan las funciones sueltas.
- **E-10 (Debe).** `import type` para lo que solo se usa como tipo. Excepción: una clase que se inyecta por el constructor va con `import` común, porque NestJS la necesita al ejecutar.

## 3. Variables y funciones

- **E-11 (Debe).** `const` por defecto; `let` solo si se reasigna. Nunca `var`.
- **E-12 (Conviene).** Las funciones con nombre se declaran con `function`. Las flechas, para callbacks y funciones cortas dentro de otra.
- **E-13 (Debe).** Una flecha devuelve con cuerpo corto (`=>` sin llaves) solo si el valor se usa; si no, lleva llaves.
- **E-14 (Conviene).** Funciones chicas, con una sola responsabilidad. Más de unas 40 líneas, varios niveles de anidamiento o bloques separados por comentarios son señal de partirla.
- **E-15 (Conviene).** Más de dos parámetros, o dos del mismo tipo que se pueden confundir: un objeto de opciones (`reserveStock({ dishId, quantity })`).
- **E-16 (Debe).** Los valores por defecto de parámetros son simples y sin efectos.
- **E-17 (Conviene).** Al pasar una función a `map`, `filter` y similares, una flecha que diga qué argumentos usa (`items.map((item) => toRow(item))`) salvo que la firma sea estable.
- **E-18 (Debe).** Las funciones de cálculo y las reglas del dominio son puras: no leen la hora, la red ni la base; lo que necesiten entra por parámetro (por ejemplo, `now`).

## 4. Tipos

- **E-19 (Debe).** Nada de `any`. Si el tipo no se conoce, `unknown` y se valida (con Zod o un type guard) antes de usarlo.
- **E-20 (Debe).** Nada de `as` ni `!` para callar al compilador. Se prefiere una verificación real; si el `as` es inevitable, un comentario explica por qué es seguro.
- **E-21 (Debe).** Nada de `@ts-ignore`, `@ts-expect-error` ni `@ts-nocheck` fuera de los tests.
- **E-22 (Debe).** Un objeto literal se tipa con anotación (`const x: Order = {...}`), no con `as Order`: así avisa si sobra o falta un campo.
- **E-23 (Debe).** Un tipo se define una sola vez: si sale de un esquema de Zod o de Drizzle, se infiere (`z.infer`, `$inferSelect`) en vez de escribirlo de nuevo.
- **E-24 (Debe).** Los estados posibles son una unión de textos (`"confirmed" | "ready" | "delivered"`), no varios booleanos que pueden contradecirse.
- **E-25 (Debe).** Un alias de tipo no incluye `| null` ni `| undefined`; se agrega donde se usa. El «no hay» se resuelve cerca de donde aparece.
- **E-26 (Conviene).** Cada archivo elige `null` o `undefined` para «no hay» y no los mezcla para lo mismo.
- **E-27 (Conviene).** Lo más simple que exprese el tipo: un poco de repetición es mejor que tipos condicionales o mapeados difíciles de leer.
- **E-28 (Conviene).** Las funciones exportadas de dominio y de los módulos declaran su tipo de retorno.

## 5. Lenguaje

- **E-29 (Debe).** Siempre `===` y `!==`. Excepción: `== null` para cubrir `null` y `undefined`.
- **E-30 (Debe).** Texto a número con `Number()` y verificando `NaN`; nada de `+texto` ni `parseFloat`. `parseInt` solo con base distinta de 10. (Para montos, siempre el tipo decimal exacto del proyecto.)
- **E-31 (Debe).** Nada de `for...in` sobre arreglos; para objetos, `Object.entries` con `for...of`.
- **E-32 (Conviene).** `Map` y `Set` en vez de objetos usados como diccionario de claves dinámicas; `Record` cuando las claves se conocen.
- **E-33 (Debe).** Un `switch` sobre una unión cubre todos los casos; si no, tiene `default`.
- **E-34 (Debe).** Template literals en vez de concatenar varias piezas con `+`.
- **E-35 (Debe).** Nada de `eval`, `new Function`, `debugger` ni modificar objetos globales.

## 6. Errores

- **E-36 (Debe).** Solo se lanzan `Error` o subclases, con `new`. Nunca textos ni objetos sueltos.
- **E-37 (Debe).** `catch (error: unknown)` y se reduce con `instanceof` antes de usarlo. Si se relanza con contexto, `new Error(mensaje, { cause: error })`.
- **E-38 (Debe).** Ningún `catch` vacío ni que se trague el error en silencio. Si de verdad se ignora, un comentario dice por qué.
- **E-39 (Conviene).** El `try` envuelve solo lo que puede fallar.
- **E-40 (Debe).** Un error esperado por la persona (un turno completo, un plato agotado) llega a la pantalla con un mensaje claro en español; uno inesperado no muestra detalles internos.

## 7. React

- **E-41 (Debe).** Componentes y hooks puros: con las mismas props, estado y contexto devuelven lo mismo. Nada de `Date.now()`, `Math.random()`, tocar el DOM ni mutar props durante el render.
- **E-42 (Debe).** Las reglas de los hooks: siempre arriba, antes de cualquier `return`, nunca dentro de condiciones, bucles ni callbacks.
- **E-43 (Debe).** Nada de `useEffect` para lo que no sincroniza con algo externo. En particular:
  - lo que se calcula de props o estado, se calcula en el render;
  - lo que responde a un clic, va en el manejador del evento;
  - para reiniciar el estado cuando cambia algo, `key`;
  - avisarle al padre, en el mismo manejador que cambia el estado.
- **E-44 (Debe).** El estado no guarda lo que se puede calcular ni copias de props u objetos: se guarda el id (`selectedId`) y se busca el objeto.
- **E-45 (Debe).** Nunca se muta el estado: se crea uno nuevo.
- **E-46 (Debe).** El acceso a la API vive en un solo lugar por pantalla o recurso, separado de los componentes que dibujan. Se contemplan siempre los estados de carga, error y vacío.
- **E-47 (Conviene).** El estado vive lo más cerca posible de donde se usa; se sube solo cuando dos componentes lo comparten.
- **E-48 (Debe).** Cada ruta de la API es pública hasta que se demuestre lo contrario: valida la entrada con Zod y verifica la sesión, el rol y que lo pedido sea de la persona, aunque la pantalla ya lo haga.
- **E-49 (Debe).** El código de servidor (base, claves, proveedores) nunca se importa desde el frontend.
- **E-50 (Conviene).** `useMemo` y `useCallback` solo cuando se midió que hace falta.
- **E-51 (Debe).** Las listas tienen `key` estable (un id), no el índice, salvo listas fijas que nunca se reordenan.
- **E-72 (Debe).** `ui/` no conoce el negocio ni importa de una funcionalidad: `Button` va ahí; `DishCard`, en la suya.
- **E-73 (Conviene).** Un componente pasa a `ui/` cuando lo usan dos funcionalidades o más. Antes, queda en la que lo necesita.
- **E-74 (Debe).** Los componentes de `ui/` no reciben `className`: el aspecto se elige con una variante con nombre, y el lugar y el ancho los da quien los contiene.

## 8. Comentarios

- **E-52 (Debe).** `/** JSDoc */` para lo que lee quien usa el código (exports, tipos, campos no obvios); `//` para notas de implementación.
- **E-53 (Conviene).** Todo export de un módulo o de `shared` tiene una línea de JSDoc que dice qué es o para qué sirve, sin repetir el nombre.
- **E-54 (Debe).** Los comentarios explican el porqué o dan un ejemplo («15 viandas al 30 %: se guardan 5»); no cuentan lo que el código ya dice.
- **E-55 (Debe).** Nada de código comentado ni de comentarios desactualizados: se borran.
- **E-56 (Debe).** En JSDoc no se repiten los tipos (`@param {string}`): ya están en TypeScript.

## 9. Tests

- **E-57 (Debe).** Cada test prueba un comportamiento, no un método, y su nombre lo dice en español («no deja reservar un turno completo»).
- **E-58 (Debe).** Se prueba por la API pública (lo exportado), no por detalles internos: si se refactoriza sin cambiar el comportamiento, el test no se rompe.
- **E-59 (Debe).** Tests sin lógica (sin `if`, bucles ni cálculos que repitan el código): los valores esperados se escriben a mano.
- **E-60 (Conviene).** Claridad antes que no repetir: cada test se entiende solo, aunque repita un poco de preparación.
- **E-61 (Debe).** Nada de tests que dependan de la hora, la red o el orden: la fecha entra por parámetro y los servicios externos se reemplazan por su adapter simulado. La base sí es real, con Testcontainers.
- **E-62 (Debe).** Un bug arreglado suma un test que lo reproduce.

## 10. Malos olores

De _Refactoring_ (cap. 3). Son señales, no errores: se marcan como «posible» y se decide caso por caso.

| Olor | Señal |
| --- | --- |
| Nombre misterioso | No se entiende qué es sin leer el código. |
| Código duplicado | La misma lógica en dos lugares. |
| Función larga | Hay que leerla dos veces para seguirla. |
| Lista larga de parámetros | Más de tres, o siempre los mismos juntos. |
| Envidia de funciones | Usa más datos de otro módulo que del propio. |
| Grupos de datos | Los mismos tres o cuatro valores viajan siempre juntos: son un tipo. |
| Obsesión por los primitivos | Un texto o número donde corresponde un tipo propio (monto, fecha, código de retiro). |
| Switches repetidos | El mismo `switch` sobre el mismo valor en varios lugares. |
| Cirugía de escopeta | Un cambio chico obliga a tocar muchos archivos. |
| Cambio divergente | Un archivo cambia por motivos que no tienen que ver entre sí. |
| Generalidad especulativa | Parámetros, opciones o capas «por si algún día»; nadie los usa. |
| Cadenas de mensajes | `a.b().c().d()`: conoce demasiado de la estructura de otro. |
| Intermediario | Una función o módulo que solo pasa todo a otro. |
| Datos mutables compartidos | Varios lugares modifican el mismo objeto. |

## 11. NestJS y módulos

Cada regla dice además por qué, porque son las que sostienen la arquitectura (D-09 y D-10 de la ERS).

- **E-63 (Debe).** Un controlador solo valida, llama a un servicio y responde. _Por qué:_ las reglas se pueden probar sin HTTP y reusar desde una tarea programada.
- **E-64 (Debe).** Las dependencias entran por el constructor; nada de `new` para un servicio o un adapter dentro de otro. _Por qué:_ se pueden reemplazar en los tests y en la demo.
- **E-65 (Debe).** Un servicio externo se usa por su interfaz, inyectada con un token. _Por qué:_ las interfaces de TypeScript no existen al ejecutar, y NestJS necesita algo real para saber qué inyectar.
- **E-66 (Debe).** Un módulo exporta solo su API pública, y los demás importan solo eso. _Por qué:_ lo interno puede cambiar sin romper a otros.
- **E-67 (Debe).** Nada de dependencias circulares entre módulos ni `forwardRef` para taparlas. _Por qué:_ indican que una responsabilidad está mal ubicada.
- **E-68 (Debe).** Un evento se nombra en pasado (`PaymentApproved`) y quien lo recibe soporta recibirlo dos veces. _Por qué:_ avisa algo que ya ocurrió, y los avisos se pueden repetir.
- **E-69 (Debe).** La transacción se abre en el servicio que coordina la operación, y dentro de ella no se llama a servicios externos. _Por qué:_ una red lenta dejaría bloqueadas las filas de stock para todos.
- **E-70 (Debe).** Las reglas del dominio no importan NestJS, Drizzle ni proveedores. _Por qué:_ cambian por motivos del negocio, no de la tecnología.
- **E-71 (Debe).** Los permisos por rol se controlan con guards en el servidor. _Por qué:_ ocultar un botón no impide llamar a la API.
