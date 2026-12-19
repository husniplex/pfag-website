import Link from "next/link";
import { notFound } from "next/navigation";
import PrintButton from "@/components/staff/PrintButton";
import ActionForm from "@/components/staff/ActionForm";
import ReplyBox from "@/components/staff/ReplyBox";
import { applicationFiles, inboxGet } from "@/lib/inbox";
import { requireStaff } from "@/lib/staff/auth";
import { createFromApplication } from "../../_actions/players";
import { contactLinks, statusLabel, StatusForm, Thread, when, type Reply, type Row } from "../../_inbox";

export const metadata = { title: "Application" };

type Got = { item: Row; replies: Reply[]; memberFound: boolean; player: { id: number; status: string } | null; mailEnabled: boolean };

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
  const got = (await inboxGet("application", Number(id)).catch(() => null)) as unknown as Got | null;
  if (!got) notFound();
  const a = got.item;
  const files = await applicationFiles(a.id).catch(() => []);
  const photo = files.find((f) => f.kind === "photo" && f.mime.startsWith("image/"));
  const fileUrl = (fid: number) => `/staff/applications/${a.id}/files/${fid}`;
  const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
  return (
    <>
      <p className="noprint"><Link href="/staff/applications">← All applications</Link></p>
      <div className="stitle row">
        <div>
          <h1>{a.name}</h1>
          <p className="lede">
            Application {a.id} · received {when(a.created_at)} · <span className={`st st-${a.status}`}>{statusLabel("application", a.status)}</span>
            {got.memberFound && <> · <b>already a registered player</b></>}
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
          {photo && (
            <a className="app-photo" href={fileUrl(photo.id)} target="_blank" rel="noopener">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl(photo.id)} alt={`Passport picture of ${a.name}`} />
            </a>
          )}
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
          <h3 className="h3" style={{ marginTop: 18 }}>Attachments</h3>
          {files.length ? (
            <ul className="app-files">
              {files.map((f) => (
                <li key={f.id}>
                  <b>{f.kind === "photo" ? "Passport picture" : "Membership form"}</b> · {f.filename} · {size(f.size)}
                  <span className="noprint"> · <a href={fileUrl(f.id)} target="_blank" rel="noopener">Open</a> · <a href={`${fileUrl(f.id)}?download`}>Download</a></span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hint">No passport picture or membership form was attached.</p>
          )}
        </section>
        <section className="noprint">
          <div className="scard">
            <h2 className="h3">Player account</h2>
            {a.player_id || got.player ? (
              <p>This person has a player account. <Link className="btn sm" href={`/staff/players/${a.player_id || got.player?.id}`}>Open player</Link></p>
            ) : (
              <ActionForm action={createFromApplication} submit="Approve and create player account">
                <input type="hidden" name="id" value={a.id} />
                <p className="hint">Makes an active player account from this application, with a temporary password for them to sign in at /players.</p>
              </ActionForm>
            )}
          </div>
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
