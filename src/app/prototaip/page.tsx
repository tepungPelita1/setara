// PROTOTYPE ONLY: clickable mock of every screen with in-memory dummy data. Throwaway.
import type { Metadata } from "next";
import PrototaipApp from "./prototaip-app";

export const metadata: Metadata = { title: "Setara · Prototaip" };

export default function Page() {
  return <PrototaipApp />;
}
