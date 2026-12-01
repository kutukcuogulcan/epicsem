"use client";

import type { SourceDomainStat } from "@/types";
import { Card, CardHeader } from "@/components/ui";

/** Peec "retrieved vs cited": AI'ın aramada okuduğu ama cevapta kaynak göstermediği siteler; en üstte kendi site. */
export function RetrievedVsCited({ sources, answers }: { sources: SourceDomainStat[]; answers: number }) {
  const own = sources.find((d) => d.type === "You");
  const gap = sources
    .filter((d) => d.type !== "You" && (d.chatsRetrieved ?? 0) > 0)
    .sort((a, b) => (b.chatsRetrieved ?? 0) - (a.chatsRetrieved ?? 0))
    .slice(0, 10);
  const pct = (n: number) => (answers ? `%${Math.round((n / answers) * 100)}` : "—");
  return (
    <Card>
      <CardHeader
        title="AI hangi sitelere baktı, hangilerini kaynak gösterdi?"
        subtitle="Baktığı: AI'ın cevap için aramada okuduğu sayfalar. Gösterdiği: cevapta link verdiği sayfalar. Okunup gösterilmeyen site, AI'ın işine yaramayan ya da rakibe yenik düşen içerik demektir."
      />
      <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm text-ink">
        {own
          ? `Senin siten ${own.chatsRetrieved ?? own.chatsCited} cevapta okundu (${pct(own.chatsRetrieved ?? own.chatsCited)}), ${own.chatsCited} cevapta kaynak gösterildi.${(own.chatsRetrieved ?? 0) > own.chatsCited ? " AI siteni okuyor ama çoğu zaman göstermiyor: sayfaların soruyu doğrudan, kısa ve kaynaklı cevaplamıyor olabilir." : ""}`
          : "Bu testte AI senin sitene hiç bakmadı: ilgili sorulara cevap veren sayfan yok ya da aramalarda çıkmıyor."}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-sub">
            <tr>
              <th className="py-1.5 pr-3 font-medium">Site</th>
              <th className="pr-3 text-right font-medium">Baktığı cevap</th>
              <th className="pr-3 text-right font-medium">Gösterdiği cevap</th>
              <th className="text-right font-medium">Gösterme oranı</th>
            </tr>
          </thead>
          <tbody>
            {gap.map((d) => (
              <tr key={d.domain} className="border-t border-border">
                <td className="py-2 pr-3 text-ink">{d.domain}{d.type === "Competitor" ? <span className="ml-1 text-xs text-danger-ink">rakip</span> : null}</td>
                <td className="pr-3 text-right tabular-nums">{d.chatsRetrieved}</td>
                <td className="pr-3 text-right tabular-nums">{d.chatsCited}</td>
                <td className="text-right tabular-nums text-sub">{d.chatsRetrieved ? `%${Math.round((d.chatsCited / d.chatsRetrieved) * 100)}` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
