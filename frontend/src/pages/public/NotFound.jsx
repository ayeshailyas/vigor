import { Link } from "react-router-dom";
import { usePageTitle } from "../../utils/usePageTitle";

const BLUSH = "#E9B4CB";

// Rest at the bottom, pull up, hold, and lower more slowly. Every moving part shares
// this timing, so the arms stay attached to the body.
const cycle = { dur: "3.6s", repeatCount: "indefinite", keyTimes: "0; 0.14; 0.44; 0.6; 1" };
const timing = { ...cycle, calcMode: "spline", keySplines: "0 0 1 1; 0.4 0 0.2 1; 0 0 1 1; 0.45 0 0.35 1" };
const moves = (down, up) => [down, down, up, up, down].join("; ");

// Hand, elbow, and shoulder. `side` is -1 for the left arm and 1 for the right.
const arm = (side, elbowX, elbowY, shoulderY) =>
  `M${180 + side * 56} 92Q${180 + side * elbowX} ${elbowY} ${180 + side * 18} ${shoulderY}`;

function Arm({ side, animated }) {
  const down = arm(side, 50, 168, 217);
  const up = arm(side, 60, 122, 108);
  // A wide dark line with a narrower white one on top makes an outlined arm.
  return [["stroke-text", 17], ["stroke-white", 12]].map(([color, width]) => (
    <path key={color} d={down} strokeWidth={width} className={color}>
      {animated && <animate attributeName="d" values={moves(down, up)} {...timing} />}
    </path>
  ));
}

// A steel bar with grips, clamped to two green posts.
function PullUpBar() {
  return (
    <g strokeWidth="2.75" strokeLinejoin="round" className="stroke-text">
      <rect x="26" y="87" width="308" height="10" fill="#DCE6DF" />
      <path d="M34 90.5H326" strokeWidth="2" className="stroke-white" />
      {[102, 214].map((x) => <rect key={x} x={x} y="86" width="44" height="12" rx="3" className="fill-primary" />)}
      {[22, 338].map((x) => (
        <g key={x}>
          <rect x={x - 6} y="76" width="12" height="204" rx="4" className="fill-primary" />
          <path d={`M${x - 2} 110V268`} strokeWidth="2" strokeLinecap="round" className="stroke-secondary/60" />
          <rect x={x - 10} y="82" width="20" height="20" rx="5" className="fill-success" />
          <circle cx={x} cy="92" r="2.5" stroke="none" className="fill-text" />
          <rect x={x - 16} y="276" width="32" height="9" rx="4.5" className="fill-success" />
        </g>
      ))}
    </g>
  );
}

// The Vigor mascot doing pull-ups in front of a large "404".
function PullUps() {
  const animated = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Relaxed while hanging, and scrunched up while pulling.
  const showFor = (values) => animated && <animate attributeName="opacity" values={values} calcMode="discrete" {...cycle} />;

  return (
    <svg viewBox="0 -16 360 304" className="mx-auto w-full max-w-md" aria-hidden="true">
      <text x="180" y="272" textAnchor="middle" fontSize="180" fontWeight="800" letterSpacing="-4" className="fill-primary/10">404</text>

      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Arm side={-1} animated={animated} />
        <Arm side={1} animated={animated} />
      </g>

      <g strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" className="fill-white stroke-text" transform="translate(0 11)">
        {animated && <animateTransform attributeName="transform" type="translate" values={moves("0 11", "0 -108")} {...timing} />}
        {/* Body */}
        <path d="M156 186C150 206 149 228 151 249C152 260 166 261 169 251Q171 244 180 244Q189 244 191 251C194 261 208 260 209 249C211 228 210 206 204 186Z" />
        {/* Tuft of hair, then the head, left open at the chin so it runs into the body */}
        <path d="M178 116C166 106 168 95 174 96C180 97 180 107 181 116C178 105 182 95 187 97C193 100 188 109 186 116Z" />
        <path d="M198 193.5C217 189 229 177 229 160C229 130 208 113 180 113C152 113 131 130 131 160C131 177 143 189 162 193.5" />
        <path d="M134.5 143Q180 128 225.5 143L228.5 154Q180 139 131.5 154Z" className="fill-primary" />

        <g fill={BLUSH} stroke="none">
          <ellipse cx="148" cy="175" rx="6.5" ry="4" />
          <ellipse cx="212" cy="175" rx="6.5" ry="4" />
        </g>
        <path d="M175 174q5 6 10 0" fill="none" />
        <g fill="none">
          {showFor("0; 1; 1; 1; 0")}
          <path d="M156 161l9 4.500l-9 4.500M204 161l-9 4.500l9 4.5" />
        </g>
        {animated && (
          <g stroke="none" className="fill-text" opacity="0">
            {showFor("1; 0; 0; 0; 1")}
            <circle cx="161" cy="166" r="3.2" />
            <circle cx="199" cy="166" r="3.2" />
          </g>
        )}
        {/* Sweat */}
        <g className="fill-white">
          {showFor("0; 1; 1; 1; 0")}
          <path d="M121 137q-9 -2 -11 -8q8 0 11 8zM119 150q-7 3 -12 0q5 -5 12 0z" />
          <path d="M239 137q9 -2 11 -8q-8 0 -11 8zM241 150q7 3 12 0q-5 -5 -12 0z" />
        </g>
      </g>

      {/* In front, so the face comes up behind it */}
      <PullUpBar />
      <g strokeWidth="2.75" className="fill-white stroke-text">
        <rect x="114" y="84" width="20" height="16" rx="8" />
        <rect x="226" y="84" width="20" height="16" rx="8" />
      </g>
    </svg>
  );
}

export default function NotFound() {
  usePageTitle("Page not found");

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 text-center sm:px-6 lg:py-16">
      <PullUps />
      <h1 className="mt-8 text-3xl font-bold text-primary sm:text-4xl">Page not found</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">
        The link may be broken, or the page may have moved.
      </p>
      <Link to="/gyms" className="mt-8 inline-block rounded-lg bg-primary px-5 py-2.5 font-medium text-white transition-colors hover:bg-primary-hover">
        Explore gyms
      </Link>
    </section>
  );
}
