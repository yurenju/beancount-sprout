/**
 * Insert thousand-separator commas into a numeric string.
 *
 * "10000"       -> "10,000"
 * "1234567.89"  -> "1,234,567.89"
 * "-10000"      -> "-10,000"
 * "1,0,00"      -> "1,000"  (normalizes existing commas)
 */
export function insertCommas(numStr: string): string {
  let sign = "";
  let rest = numStr;

  if (rest.startsWith("-") || rest.startsWith("+")) {
    sign = rest[0];
    rest = rest.slice(1);
  }

  // Strip existing commas for normalization
  rest = rest.replace(/,/g, "");

  const dotIndex = rest.indexOf(".");
  const intPart = dotIndex === -1 ? rest : rest.slice(0, dotIndex);
  const decPart = dotIndex === -1 ? "" : rest.slice(dotIndex);

  // Insert commas from right to left in the integer part
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  return sign + withCommas + decPart;
}
