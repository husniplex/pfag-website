import Link from "next/link";

const COLORS = ["#e3262f", "#fcd116", "#1fa35c", "#1c3a2c", "#1c3a2c"];

/** Deterministic "crowd" dots and pitch stripes, so the server render is stable. */
function scene() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const crowd = Array.from({ length: 260 }, (_, i) => ({
    cx: Math.round(rnd() * 1440),
    cy: Math.round(330 + rnd() * 140),
    r: +(2 + rnd() * 3).toFixed(1),
    fill: COLORS[i % 5],
    o: +(0.25 + rnd() * 0.5).toFixed(2),
  }));
  const l = (y: number) => 330 - 330 * ((y - 470) / 390);
  const r = (y: number) => 1110 + 330 * ((y - 470) / 390);
  const stripes = Array.from({ length: 8 }, (_, i) => {
    const y1 = 470 + 390 * (i / 8);
    const y2 = 470 + 390 * ((i + 0.5) / 8);
    return `${l(y1)},${y1} ${r(y1)},${y1} ${r(y2)},${y2} ${l(y2)},${y2}`;
  });
  return { crowd, stripes };
}

export default function Hero() {
  const { crowd, stripes } = scene();
  return (
    <header className="hero">
      <svg className="scene" viewBox="0 0 1440 860" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#020a06" /><stop offset="1" stopColor="#0b2a1c" /></linearGradient>
          <linearGradient id="turf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f4a2d" /><stop offset="1" stopColor="#06321d" /></linearGradient>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6c8" stopOpacity=".5" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0" /></linearGradient>
          <radialGradient id="glow"><stop offset="0" stopColor="#fcd116" stopOpacity=".45" /><stop offset="1" stopColor="#fcd116" stopOpacity="0" /></radialGradient>
          <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#04140d" stopOpacity=".95" /><stop offset=".55" stopColor="#04140d" stopOpacity=".2" /><stop offset="1" stopColor="#04140d" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width="1440" height="860" fill="url(#sky)" />
        <g>{crowd.map((c, i) => <circle key={i} cx={c.cx} cy={c.cy} r={c.r} fill={c.fill} opacity={c.o} />)}</g>
        <g className="beam" style={{ ["--o" as string]: "180px 60px" }}><polygon points="170,60 190,60 760,640 340,640" fill="url(#beam)" /></g>
        <g className="beam" style={{ ["--o" as string]: "1270px 60px", animationDirection: "alternate-reverse" }}><polygon points="1250,60 1270,60 1100,640 680,640" fill="url(#beam)" /></g>
        <g fill="#fff6c8"><rect x="150" y="44" width="60" height="18" rx="4" /><rect x="1230" y="44" width="60" height="18" rx="4" /></g>
        <rect x="176" y="62" width="8" height="300" fill="#13251c" /><rect x="1256" y="62" width="8" height="300" fill="#13251c" />
        <polygon points="330,470 1110,470 1440,860 0,860" fill="url(#turf)" />
        <g>{stripes.map((p, i) => <polygon key={i} points={p} fill="#fff" opacity=".035" />)}</g>
        <g fill="none" stroke="#d9f2e2" strokeOpacity=".55" strokeWidth="3">
          <polygon points="390,500 1050,500 1300,840 140,840" />
          <line x1="720" y1="500" x2="720" y2="840" />
          <ellipse cx="720" cy="640" rx="150" ry="46" />
          <polygon points="610,500 830,500 845,528 595,528" />
        </g>
        <ellipse cx="1010" cy="420" rx="330" ry="240" fill="url(#glow)" />
        <ellipse cx="1010" cy="640" rx="140" ry="20" fill="#000" opacity=".45" />
        <g transform="translate(1010 420)">
          <path d="M0-175 42-58 166-54 68 24 103 143 0 72-103 143-68 24-166-54-42-58z" fill="#050806" stroke="#fcd116" strokeWidth="6" strokeLinejoin="round" />
          <path d="M0-175 42-58 166-54 68 24 0 0z" fill="#fff" opacity=".06" />
        </g>
        <g transform="translate(1150 700)"><circle r="26" fill="#f4f4f0" /><path d="M0-12 11-4 7 9H-7l-4-13z" fill="#111" /><circle r="26" fill="none" stroke="#000" strokeOpacity=".2" strokeWidth="4" /></g>
        <rect width="1440" height="860" fill="url(#fade)" />
        <rect y="0" width="1440" height="10" fill="#e3262f" /><rect y="10" width="1440" height="6" fill="#fcd116" /><rect y="16" width="1440" height="6" fill="#1fa35c" />
      </svg>
      <div className="copy">
        <h1>Supporting, protecting and empowering Ghana&apos;s footballers</h1>
        <p className="lede">The players&apos; union for professionals in the Ghana Premier League, the Women&apos;s Premier League, Ghanaians playing abroad, and the legends who came before them.</p>
        <div className="cta">
          <Link className="btn pri" href="/membership#join">Become a member</Link>
          <Link className="btn" href="/ask">Ask PFAG a question</Link>
        </div>
        <div className="paths">
          <Link href="/membership#local"><b>Playing in Ghana</b><span>Contracts, welfare, unpaid wages</span></Link>
          <Link href="/membership#abroad"><b>Playing abroad</b><span>Transfers, agents, FIFPRO network</span></Link>
          <Link href="/membership#former"><b>Former professionals</b><span>Legends, coaching, life after football</span></Link>
        </div>
      </div>
    </header>
  );
}
