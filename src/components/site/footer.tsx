import Link from "next/link";
import type { ReactNode } from "react";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/#how-it-works", label: "Reminders" },
      { href: "/#modes", label: "Modes" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/signup", label: "Sign up" },
      { href: "/login", label: "Log in" },
      { href: "/waitlist", label: "Waitlist" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/#questions", label: "Questions" },
      // TODO: replace with the real support address.
      { href: "mailto:hello@waymark.app", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      // TODO: these pages don't exist yet.
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

async function getYear() {
  "use cache";
  return new Date().getFullYear();
}

export async function Footer({ children }: { children: ReactNode }) {
  const year = await getYear();

  return (
    <footer className="overflow-hidden bg-ink text-white">
      <div className="px-5 pt-16 md:px-8 md:pt-16">
        {children}

        <nav
          aria-label="Footer"
          className="mt-12 grid grid-cols-2 gap-y-10 border-t border-rule pt-10 md:mt-[46px] md:grid-cols-4 md:gap-x-8 md:pt-[50px]"
        >
          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="text-lg leading-6 tracking-[-0.025em] text-fog">{column.title}</h2>
              <ul className="mt-[17px] space-y-[9px] text-lg leading-6 tracking-[-0.025em]">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="transition-opacity hover:opacity-70">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <Wordmark />

      <p className="px-5 pt-2 pb-[25px] text-sm leading-[18px] tracking-[-0.01em] text-fog md:px-8">
        © {year} Waymark
      </p>
    </footer>
  );
}

const goals =
  "run 5k by June · finish my portfolio · read 12 books · call mum weekly · learn Flutter · save for a laptop · sleep before 12 · ship the app · pray more · write daily · pass all courses · learn to swim · ";

/* Giant wordmark filled with handwritten sample goals. */
function Wordmark() {
  const lines = Array.from({ length: 17 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 1280 330"
      className="mt-10 block w-full md:mt-[39px]"
      role="img"
      aria-label="Waymark"
    >
      <defs>
        <clipPath id="wordmark-clip">
          <text
            x="38"
            y="240"
            textLength="1184"
            lengthAdjust="spacingAndGlyphs"
            fontSize="312"
            fontWeight="600"
            style={{ fontFamily: "var(--font-inter)", letterSpacing: "-0.06em" }}
          >
            waymark
          </text>
        </clipPath>
      </defs>
      <g clipPath="url(#wordmark-clip)">
        <rect width="1280" height="330" fill="#494d46" />
        {lines.map((i) => (
          <text
            key={i}
            x={-((i * 137) % 420)}
            y={14 + i * 20}
            fontSize="22"
            fill="#f3f1ea"
            style={{ fontFamily: "var(--font-caveat)", fontWeight: 700 }}
          >
            {goals.repeat(3)}
          </text>
        ))}
      </g>
    </svg>
  );
}
