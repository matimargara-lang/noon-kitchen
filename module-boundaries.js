/**
 * Qué módulos puede usar cada uno (ERS 2.1). Es el mapa de la arquitectura:
 * sumar una flecha acá es una decisión de diseño.
 */
const ALLOWED_DEPENDENCIES = {
  identity: ["notifications"],
  catalog: [],
  payments: [],
  notifications: [],
  orders: ["catalog", "identity", "notifications", "payments"],
  reports: ["catalog", "orders"],
  demo: ["catalog", "identity", "notifications", "orders", "payments"],
};

const MODULES_PATH = "apps/api/src/modules";
const moduleNames = Object.keys(ALLOWED_DEPENDENCIES);

function restrictImports(patterns) {
  return { "no-restricted-imports": ["error", { patterns }] };
}

/** Desde afuera de los módulos, solo se entra por el index.ts de cada uno. */
const outsideModules = {
  files: ["apps/api/src/**/*.ts"],
  ignores: [`${MODULES_PATH}/**`],
  rules: restrictImports([
    {
      regex: "(^|/)modules/[^/]+/(?!index\\.js$)",
      message: "Importá el módulo por su API pública (index.js), no por un archivo interno.",
    },
  ]),
};

const insideModules = moduleNames.map((name) => {
  const others = moduleNames.filter((other) => other !== name);
  const forbidden = others.filter((other) => !ALLOWED_DEPENDENCIES[name].includes(other));

  return {
    files: [`${MODULES_PATH}/${name}/**/*.ts`],
    rules: restrictImports([
      {
        regex: `^(\\.\\./)+(modules/)?(${forbidden.join("|")})/`,
        message: `«${name}» no puede depender de ese módulo. Mirá module-boundaries.js y la sección 2.1 de la ERS.`,
      },
      {
        regex: `^(\\.\\./)+(modules/)?(${others.join("|")})/(?!index\\.js$)`,
        message: "Importá el módulo por su API pública (index.js), no por un archivo interno.",
      },
    ]),
  };
});

/** Las piezas de la interfaz se reutilizan en toda la web: no conocen ninguna funcionalidad (E-72). */
const uiComponents = {
  files: ["apps/web/src/ui/**/*.{ts,tsx}"],
  rules: restrictImports([
    {
      regex: "^\\.\\./(?!api/)",
      message: "«ui/» no puede depender de una funcionalidad. Mové el componente a la suya (E-72).",
    },
  ]),
};

export const moduleBoundaries = [outsideModules, ...insideModules, uiComponents];
