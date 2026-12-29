interface TextPart {
  text: string;
  isLink: boolean;
}

/** Separa las direcciones del resto del texto, para mostrarlas como enlaces. */
export function splitLinks(text: string): TextPart[] {
  // Con el paréntesis, `split` también devuelve las direcciones: quedan en los lugares impares.
  return text
    .split(/(https?:\/\/\S+)/)
    .map((part, index) => ({ text: part, isLink: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}
