/** Kılavuz metni: **kalın** = ekrandaki düğme/sekme adı. */
export default function HelpText({ text }: { text: string }) {
  return <>{text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-ink">{part}</strong> : part))}</>;
}
