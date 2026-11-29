import { redirect } from "next/navigation";

/** Eski monitör detay linkleri GEO'ya gider. */
export default function Removed() {
  redirect("/geo");
}
