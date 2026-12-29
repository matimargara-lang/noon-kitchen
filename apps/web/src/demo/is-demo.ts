/**
 * Si esta es la versión pública de prueba (D-18). Se sabe al compilar y no se le pregunta a la API:
 * así el aviso está desde el primer momento y no empuja la pantalla al aparecer.
 */
export const IS_DEMO = import.meta.env.DEMO_MODE === "true";
