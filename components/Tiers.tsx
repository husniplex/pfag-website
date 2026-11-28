const TIERS = [
  { id: "local", code: "GH", bg: "var(--gold)", ink: "#0a0a0a", title: "Local professionals", text: "Standard contract checks, wage dispute support, club engagement visits, Out-of-Contract Training Program." },
  { id: "abroad", code: "INT", bg: "var(--red)", ink: "#fff", title: "Ghanaians abroad", text: "Advice before you sign overseas, links to sister unions through FIFPRO, and a line home when things go wrong." },
  { id: "former", code: "LGD", bg: "var(--grn)", ink: "#fff", title: "Former professionals", text: "PFAG Legends network, coaching courses, mentoring young players, and support with life after the game." },
];

export default function Tiers() {
  return (
    <div className="tiers">
      {TIERS.map((t) => (
        <div className="tier" id={t.id} key={t.id}>
          <i style={{ background: t.bg, color: t.ink }}>{t.code}</i>
          <div><h3>{t.title}</h3><p>{t.text}</p></div>
        </div>
      ))}
    </div>
  );
}
