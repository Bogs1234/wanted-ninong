import type { Metadata } from "next";
import { RestoreFlow } from "@/components/join/RestoreFlow";

export const metadata: Metadata = { title: "Welcome back · Wanted: Ninong", robots: { index: false } };

/** "I've played before": phone OTP sign-in on a new phone. */
export default function RestorePage() {
  return <RestoreFlow />;
}
