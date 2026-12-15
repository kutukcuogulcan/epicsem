import { Card } from "@/components/ui";
import { PrintButton } from "@/components/tool/PrintButton";
import { ArticleApproval } from "@/components/tool/ArticleApproval";
import { markdownToHtml } from "@/lib/markdown-html";

export interface ArticleSnapshot {
  title: string;
  metaDescription: string;
  bodyMarkdown: string;
  agency: string | null;
  sentAt: string;
}

/** Müşteri onayına gönderilen yazı (girişsiz link). Gönderildiği andaki hali gösterilir. */
export function ArticleShareView({ data, token }: { data: ArticleSnapshot | null; token: string }) {
  if (!data?.bodyMarkdown) return <Card className="mx-auto max-w-3xl text-sm text-sub">Bu yazı bulunamadı ya da linkin süresi dolmuş.</Card>;
  const date = new Date(data.sentAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  // Başlık ayrıca gösterildiği için gövdedeki ilk H1 atlanır.
  const body = data.bodyMarkdown.replace(/^\s*#\s+.*\n/, "");
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-medium uppercase tracking-wide text-sub">Onayınıza sunulan yazı · {date}{data.agency ? ` · ${data.agency}` : ""}</div>
          <PrintButton />
        </div>
        <h1 className="text-2xl font-semibold text-ink md:text-3xl">{data.title}</h1>
        {data.metaDescription && <p className="text-sm text-sub"><span className="font-medium text-ink">Google açıklaması:</span> {data.metaDescription}</p>}
      </header>
      {/* markdownToHtml metni kaçırır (testli); yalnız http(s), # ve / linklerine izin verir. */}
      <Card><div className="share-article" dangerouslySetInnerHTML={{ __html: markdownToHtml(body) }} /></Card>
      <ArticleApproval token={token} />
    </div>
  );
}
