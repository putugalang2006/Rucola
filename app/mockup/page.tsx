import type { Metadata } from "next";
import MockupShowcase from "@/components/MockupShowcase";

export const metadata: Metadata = {
  title: "Showcase",
  description:
    "Presentasi tampilan sistem manajemen order & keuangan B2B RUCOLA FOOD SUPLIER.",
};

export default function MockupPage() {
  return <MockupShowcase />;
}
