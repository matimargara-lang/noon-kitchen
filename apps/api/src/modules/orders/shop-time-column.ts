import { customType } from "drizzle-orm/pg-core";

/** Hora del local, como `11:30`. PostgreSQL la devuelve con segundos, que acá no se usan. */
export const shopTime = customType<{ data: string; driverData: string }>({
  dataType: () => "time",
  fromDriver: (value) => value.slice(0, "11:30".length),
});
