import type { Metadata } from "next";
import { RestoreFlow } from "@/components/join/RestoreFlow";

export const metadata: Metadata = { title: "Welcome back · Wanted: Ninong", robots: { index: false } };

/** "I've played before": a host signs in on a new phone with family code + host password. */
export default function RestorePage() {
  return <RestoreFlow />;
}
