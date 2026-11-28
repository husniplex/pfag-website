import type { Metadata } from "next";
import JoinForm from "@/components/JoinForm";
import Tiers from "@/components/Tiers";

export const metadata: Metadata = { title: "Membership" };

export default function MembershipPage() {
  return (
    <section className="band">
      <div className="wrap mem">
        <div>
          <h1 style={{ fontSize: "clamp(32px,5vw,52px)" }}>Join the players&apos; union</h1>
          <p className="lede">
            Every professional footballer in Ghana can join: local and international, current and former. Your application goes
            straight to the PFAG membership team, and the same record powers the PFAG App.
          </p>
          <Tiers />
        </div>
        <JoinForm />
      </div>
    </section>
  );
}
