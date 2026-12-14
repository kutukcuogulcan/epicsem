import { PageSkeleton } from "@/components/ui";

// Sayfa geçişlerinde (özellikle sunucu soğuk açılışında) boş ekran yerine iskelet.
export default function Loading() {
  return <PageSkeleton />;
}
