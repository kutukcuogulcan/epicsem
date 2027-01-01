import { PageSkeleton } from "@/components/ui";

// Sunucuda veri bekleyen sayfada boş ekran yerine iskelet. Kökte durmaz: kökteki iskelet notFound() sayfalarının 404 yerine 200 dönmesine yol açıyordu.
export default function Loading() {
  return <PageSkeleton />;
}
