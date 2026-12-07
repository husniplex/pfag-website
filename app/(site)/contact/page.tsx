import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import { getSettings } from "@/lib/content";

export const metadata: Metadata = { title: "Contact PFAG", description: "Send a message to the PFAG team. Members and players who want to join are welcome." };
export const revalidate = 300;

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <>
      <div className="pagehead wrap">
        <h1>Contact PFAG</h1>
        <p className="lede">Members, players thinking of joining, clubs and partners: send us a message and the PFAG team will reply.</p>
      </div>
      <section className="band" style={{ paddingTop: 16 }}>
        <div className="wrap mem">
          <div className="card" style={{ padding: 28 }}><ContactForm /></div>
          <div className="card">
            <h3>Other ways to reach us</h3>
            <p>Phone and WhatsApp: <a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></p>
            <p>Email: <a href={`mailto:${s.email}`}>{s.email}</a></p>
            <p style={{ whiteSpace: "pre-line" }}>{s.address}</p>
            <p className="note">For an urgent issue about your safety, contact the emergency services first.</p>
          </div>
        </div>
      </section>
    </>
  );
}
