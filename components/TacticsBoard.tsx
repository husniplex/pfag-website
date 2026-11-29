import Link from "next/link";

const PLAYERS = [
  { pos: "GK", label: "About PFAG", href: "/about", x: 9, y: 50, c: "var(--gold)" },
  { pos: "LB", label: "Playing in Ghana", href: "/membership#local", x: 25, y: 22, c: "#fff" },
  { pos: "CB", label: "Membership", href: "/membership", x: 23, y: 50, c: "#fff" },
  { pos: "RB", label: "Playing abroad", href: "/membership#abroad", x: 25, y: 78, c: "#fff" },
  { pos: "CM", label: "News", href: "/news", x: 47, y: 27, c: "var(--red)" },
  { pos: "CM", label: "Resource library", href: "/library", x: 45, y: 63, c: "var(--red)" },
  { pos: "AM", label: "Events", href: "/events", x: 65, y: 81, c: "var(--red)" },
  { pos: "W", label: "Former pros", href: "/membership#former", x: 70, y: 17, c: "#fff" },
  { pos: "ST", label: "Ask PFAG", href: "/ask", x: 80, y: 45, c: "var(--gold)" },
];

const LINEUP = [
  { code: "GH", c: "var(--gold)", title: "Playing in Ghana", text: "Contract checks, unpaid wages, club engagement visits.", href: "/membership#local" },
  { code: "INT", c: "#ffb3b6", title: "Playing abroad", text: "Advice before you sign overseas, links through FIFPRO.", href: "/membership#abroad" },
  { code: "LGD", c: "#bfe6cf", title: "Former professionals", text: "PFAG Legends, coaching and life after football.", href: "/membership#former" },
];

/** The site map drawn as a formation. Each player is a section of the site. */
export default function TacticsBoard() {
  return (
    <section className="band tactics" id="positions">
      <div className="wrap">
        <div className="tac">
          <div>
            <h2>Pick your <b>position</b></h2>
            <p className="lede">PFAG lines up behind you on and off the pitch. Tap a player on the board to go straight to that part of the union.</p>
            <div className="lineup">
              {LINEUP.map((l) => (
                <Link key={l.code} className="pos" href={l.href} style={{ ["--c" as string]: l.c }}>
                  <i>{l.code}</i>
                  <div><h3>{l.title}</h3><p>{l.text}</p></div>
                </Link>
              ))}
            </div>
          </div>
          <div>
            <div className="board">
              <svg className="lines" viewBox="0 0 1450 1000" preserveAspectRatio="none" aria-hidden="true">
                <g fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="5">
                  <rect x="30" y="30" width="1390" height="940" />
                  <line x1="725" y1="30" x2="725" y2="970" />
                  <circle cx="725" cy="500" r="120" />
                  <rect x="30" y="250" width="210" height="500" />
                  <rect x="1210" y="250" width="210" height="500" />
                </g>
                <g className="pass" fill="none" stroke="#fcd116" strokeWidth="6" strokeDasharray="14 12" strokeLinecap="round">
                  <path d="M340 500C480 420 560 320 680 270" />
                  <path d="M690 270C900 250 1020 330 1130 430" />
                </g>
                <path d="M1140 440l-32-4 16-24z" fill="#fcd116" />
              </svg>
              {PLAYERS.map((p) => (
                <Link key={p.label} className="pl" href={p.href} style={{ left: `${p.x}%`, top: `${p.y}%`, ["--c" as string]: p.c }} aria-label={`${p.pos}: ${p.label}`}>
                  <i aria-hidden="true">{p.pos}</i>
                  <span aria-hidden="true">{p.label}</span>
                </Link>
              ))}
            </div>
            <p className="legend">
              <span className="d">Tap a player to open that section.</span>
              <span className="m">GK About · CB Membership · LB Ghana · RB Abroad · CM News · CM Library · AM Events · W Former pros · ST Ask PFAG</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
