/** Ücretsiz araç sayfalarındaki SSS ve görünen metinle birebir aynı FAQPage şeması (Google ve AI motorları soru-cevabı buradan okur). */
export default function ToolFaq({ items }: { items: [string, string][] }) {
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return (
    <div className="mx-auto mt-14 max-w-2xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <h2 className="text-lg font-semibold">Sık sorulanlar</h2>
      <div className="mt-3 divide-y divide-border">
        {items.map(([q, a]) => (
          <details key={q} className="group py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-medium">
              {q}
              <span className="text-sub transition group-open:rotate-180">▾</span>
            </summary>
            <p className="mt-2 text-[13px] leading-6 text-sub">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
