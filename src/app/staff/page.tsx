import type { Metadata } from "next";
import { StaffPage } from "@/features/staff/StaffPage";

export const metadata: Metadata = { title: "Staff orders", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function Page() {
  return <StaffPage />;
}
