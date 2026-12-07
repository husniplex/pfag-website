import Link from "next/link";
import { notFound } from "next/navigation";
import PrintButton from "@/components/staff/PrintButton";
import ReplyBox from "@/components/staff/ReplyBox";
import { callMemberApi } from "@/lib/memberApi";
import { requireStaff } from "@/lib/staff/auth";
import { contactLinks, statusLabel, StatusForm, Thread, when, type Reply, type Row } from "../../_inbox";

export const metadata = { title: "Application" };

type Got = { item: Row; replies: Reply[]; memberFound: boolean; mailEnabled: boolean };

const FIELDS: [string, string][] = [
  ["surname", "Surname"],
  ["first_name", "First name"],
  ["date_of_birth", "Date of birth"],
  ["phone", "Mobile"],
  ["email", "Email"],
  ["address", "Address"],
  ["id_number", "ID number"],
  ["member_type", "Membership category"],
  ["club", "Current or last club"],
  ["position", "Position"],
  ["country", "Country they play in"],
];

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("membership");
  const { id } = await params;
  const got = await callMemberApi<Got>("inbox_get", { type: "application", id: Number(id) }).catch(() => null);
  if (!got) notFound();
  const a = got.item;
  return (
    <>
      <p className="noprint"><Link href="/staff/applications">← All applications</Link></p>
      <div className="stitle row">
        <div>
          <h1>{a.name}</h1>
          <p className="lede">
            Application {a.id} · received {when(a.created_at)} · <span className={`st st-${a.status}`}>{statusLabel("application", a.status)}</span>
            {got.memberFound && <> · <b>already in the PFAG members list</b></>}
          </p>
        </div>
        <div className="acts noprint">
          <PrintButton />
          <StatusForm type="application" id={a.id} status={a.status} />
        </div>
      </div>
      <div className="cols">
        <section className="scard printable">
          <h2 className="h3 printonly">PFAG membership application {a.id}</h2>
          <dl className="fields">
            {FIELDS.filter(([k]) => a[k]).map(([k, label]) => (
              <div key={k}><dt>{label}</dt><dd>{k === "phone" || k === "email" ? contactLinks(k === "phone" ? a.phone : null, k === "email" ? a.email : null) : a[k]}</dd></div>
            ))}
            {a.surname ? (
              <>
                <div><dt>Agreed to the conditions of membership</dt><dd>{Number(a.conditions_agreed) ? "Yes" : "No"}</dd></div>
                <div><dt>Signature</dt><dd className="sig">{a.signature}</dd></div>
                <div><dt>Signed on</dt><dd>{a.signed_on}</dd></div>
              </>
            ) : (
              <div><dt>Form</dt><dd>Quick application (short form on the home page)</dd></div>
            )}
          </dl>
        </section>
        <section className="noprint">
          <div className="scard">
            <h2 className="h3">Reply</h2>
            <ReplyBox type="application" id={a.id} person={{ name: String(a.first_name || a.name), email: a.email as string | null, phone: a.phone as string | null }} staffName={me.name} mailEnabled={got.mailEnabled} />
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
