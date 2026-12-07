import Link from "next/link";
import { notFound } from "next/navigation";
import ReplyBox from "@/components/staff/ReplyBox";
import { callMemberApi } from "@/lib/memberApi";
import { requireStaff } from "@/lib/staff/auth";
import { contactLinks, statusLabel, StatusForm, Thread, when, type Reply, type Row } from "../../_inbox";

export const metadata = { title: "Message" };

type Got = { item: Row; replies: Reply[]; memberFound: boolean; mailEnabled: boolean };

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("membership");
  const { id } = await params;
  const got = await callMemberApi<Got>("inbox_get", { type: "message", id: Number(id) }).catch(() => null);
  if (!got) notFound();
  const m = got.item;
  return (
    <>
      <p><Link href="/staff/messages">← All messages</Link></p>
      <div className="stitle row">
        <div>
          <h1>{m.name}</h1>
          <p className="lede">
            {got.memberFound ? "PFAG member (found in the members list)" : Number(m.is_member) ? "Says they are a member, but their phone number is not in the members list" : "Not a member"}
            {" · "}{when(m.created_at)} · <span className={`st st-${m.status}`}>{statusLabel("message", m.status)}</span>
          </p>
          <p>{contactLinks(m.phone, m.email)}</p>
        </div>
        <StatusForm type="message" id={m.id} status={m.status} />
      </div>
      <div className="cols">
        <section className="scard">
          {m.topic && <span className="tag">{m.topic}</span>}
          <p className="body">{m.message}</p>
        </section>
        <section>
          <div className="scard">
            <h2 className="h3">Reply</h2>
            <ReplyBox type="message" id={m.id} person={{ name: m.name, email: m.email as string | null, phone: m.phone as string | null }} staffName={me.name} mailEnabled={got.mailEnabled} />
          </div>
          <div className="scard">
            <h2 className="h3">History</h2>
            <Thread replies={got.replies} />
          </div>
        </section>
      </div>
    </>
  );
}
