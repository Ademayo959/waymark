import Image from "next/image";
import Link from "next/link";

const links = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/#modes", label: "Modes" },
  { href: "/#questions", label: "Questions" },
];

type NavProps =
  | { variant: "main" }
  | { variant: "waitlist" };

export function Nav(props: NavProps) {
  return (
    <header className="relative z-20 h-[88px] border-b-2 border-nav-line bg-paper">
      <nav
        aria-label="Main"
        className="flex h-[86px] items-center justify-between pr-5 pl-5 md:pr-10 md:pl-[42px]"
      >
        <Link href="/" aria-label="Waymark home" className="shrink-0">
          <Image
            src="/brand/waymark-lockup-dark.png"
            alt="Waymark"
            width={2400}
            height={494}
            preload
            className="h-[26px] w-auto"
          />
        </Link>

        <ul className="hidden items-center gap-8 text-lg leading-none tracking-[-0.025em] md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="transition-opacity hover:opacity-70">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {props.variant === "main" ? (
          <div className="flex items-center gap-[22px]">
            <Link
              href="/login"
              className="text-lg leading-none tracking-[-0.025em] transition-opacity hover:opacity-70"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="flex h-[46px] items-center rounded-full bg-ink px-6 text-lg leading-none font-medium tracking-[-0.03em] text-white transition-opacity hover:opacity-85"
            >
              Sign up
            </Link>
          </div>
        ) : (
          <a
            href="#join"
            className="flex h-[46px] items-center rounded-full bg-ink px-6 text-lg leading-none font-medium tracking-[-0.03em] text-white transition-opacity hover:opacity-85"
          >
            Join waitlist
          </a>
        )}
      </nav>
    </header>
  );
}
