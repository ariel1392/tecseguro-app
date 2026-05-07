export function money(value) {
  return `RD$${Number(value).toLocaleString("es-DO")}`;
}

export function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}
