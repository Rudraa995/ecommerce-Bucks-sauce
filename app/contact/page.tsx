import type { Metadata } from "next";
import { ContactPage } from "@/components/contact-page";

export const metadata: Metadata = {
  title: "Contact — Bucks Sauce",
  description: "Get in touch with Bucks Sauce.",
};

export default function ContactRoute() {
  return <ContactPage />;
}
