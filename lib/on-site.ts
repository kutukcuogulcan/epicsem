/** Adres, projenin sitesine (ya da alt alan adına) mı ait? Proje yoksa her şey gösterilir. */
export function onSite(url: string, domain: string | null | undefined): boolean {
  if (!domain) return true;
  const d = domain.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  let h = "";
  try {
    h = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return false;
  }
  return h === d || h.endsWith(`.${d}`);
}

/** İzlenen sayfa bu projenin mi: projenin sitesinde ya da bu projeye eklenmiş (ör. AI'ın kaynak gösterdiği rakip sayfası). */
export function inProject(page: { url: string; projectDomain?: string | null }, domain: string | null | undefined): boolean {
  if (!domain) return true;
  const clean = (d: string) => d.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  return page.projectDomain ? clean(page.projectDomain) === clean(domain) : onSite(page.url, domain);
}
