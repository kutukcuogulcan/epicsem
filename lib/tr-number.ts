/** "%22'sinde" gibi: sayının okunuşunun son kelimesine göre iyelik + bulunma eki ("yüzde yirmi ikisinde"). */
const IN = ["ında", "inde", "sinde", "ünde", "ünde", "inde", "sında", "sinde", "inde", "unda"]; // sıfır, bir … dokuz
const TENS_IN = ["", "unda", "sinde", "unda", "ında", "sinde", "ında", "inde", "inde", "ında"]; // —, on, yirmi … doksan
export function pctIn(n: number): string {
  const v = Math.round(Math.abs(n));
  const ek = v % 10 ? IN[v % 10] : v % 100 ? TENS_IN[(v % 100) / 10] : v ? "ünde" /* yüz, bin… için yeterli */ : IN[0];
  return `%${v}'${ek}`;
}
