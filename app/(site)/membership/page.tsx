import Link from "next/link";
import type { Metadata } from "next";
import MembershipForm from "@/components/MembershipForm";
import Tiers from "@/components/Tiers";
import { oldFilesAvailable } from "@/lib/wordpress";

export const metadata: Metadata = { title: "Membership" };

export default function MembershipPage() {
  const pdfUrl = oldFilesAvailable ? "/wp-uploads/2015/07/PFAG-Membership-Form.pdf" : undefined;
  return (
    <section className="band">
      <div className="wrap">
        <div className="mem-intro">
          <div>
            <h1 style={{ fontSize: "clamp(32px,5vw,52px)" }}>Join the players&apos; union</h1>
            <p className="lede">
              Every professional footballer in Ghana can join: local and international, current and former. Fill in the PFAG
              membership form below. It goes straight to the PFAG membership team. Already a member? <Link href="/players/login">Sign in to your player account</Link> or <Link href="/players/register">register as a player</Link>.
            </p>
          </div>
          <Tiers />
        </div>
        <MembershipForm pdfUrl={pdfUrl} />
      </div>
    </section>
  );
}
