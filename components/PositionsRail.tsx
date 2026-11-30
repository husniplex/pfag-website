import Link from "next/link";

const PLAYERS = [
  { pos: "ST", label: "Ask PFAG", href: "/ask", x: 50, y: 14, c: "var(--gold)" },
  { pos: "W", label: "Former pros", href: "/membership#former", x: 20, y: 25, c: "#fff" },
  { pos: "AM", label: "Events", href: "/events", x: 76, y: 31, c: "var(--red)" },
  { pos: "CM", label: "News", href: "/news", x: 32, y: 47, c: "var(--red)" },
  { pos: "CM", label: "Resource library", href: "/library", x: 68, y: 51, c: "var(--red)" },
  { pos: "LB", label: "Playing in Ghana", href: "/membership#local", x: 18, y: 70, c: "#fff" },
  { pos: "CB", label: "Membership", href: "/membership", x: 50, y: 74, c: "#fff" },
  { pos: "RB", label: "Playing abroad", href: "/membership#abroad", x: 82, y: 70, c: "#fff" },
  { pos: "GK", label: "About PFAG", href: "/about", x: 50, y: 91, c: "var(--gold)" },
];

/** Left column: the site map drawn as a formation on an upright pitch. */
export default function PositionsRail() {
  return (
    <div className="rail" id="positions">
      <h2>Pick your <b>position</b></h2>
      <div className="board vert">
        <svg className="lines" viewBox="0 0 680 1000" preserveAspectRatio="none" aria-hidden="true">
          <g fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="5">
            <rect x="24" y="24" width="632" height="952" />
            <line x1="24" y1="500" x2="656" y2="500" />
            <circle cx="340" cy="500" r="90" />
            <rect x="170" y="24" width="340" height="150" />
            <rect x="170" y="826" width="340" height="150" />
          </g>
          <g className="pass" fill="none" stroke="#fcd116" strokeWidth="6" strokeDasharray="14 12" strokeLinecap="round">
            <path d="M340 720C250 640 220 560 230 480" />
            <path d="M235 470C260 330 300 220 330 170" />
          </g>
        </svg>
        {PLAYERS.map((p) => (
          <Link key={p.label} className="pl" href={p.href} style={{ left: `${p.x}%`, top: `${p.y}%`, ["--c" as string]: p.c }} aria-label={`${p.pos}: ${p.label}`}>
            <i aria-hidden="true">{p.pos}</i>
          </Link>
        ))}
      </div>
      <ul className="squad">
        {PLAYERS.map((p) => (
          <li key={p.label}>
            <Link href={p.href}><i style={{ ["--c" as string]: p.c }}>{p.pos}</i>{p.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
