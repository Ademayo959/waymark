import Image from "next/image";
import Link from "next/link";

const container = "mx-auto w-full max-w-[1280px] px-5 md:px-10 lg:px-[104px]";
const h2 =
  "text-[40px] leading-[42px] font-semibold tracking-[-0.06em] md:text-[58px] md:leading-[59px]";

function PhotoPill({ src, position = "center" }: { src: string; position?: string }) {
  return (
    <span
      aria-hidden="true"
      className="photo-pill"
      style={{ backgroundImage: `url(${src})`, backgroundPosition: position }}
    />
  );
}

/* ---------- Every year starts with a list ---------- */

export function YearSection() {
  const months = [
    { month: "January", note: "The goal feels clear and urgent." },
    { month: "April", note: "Life gets busy. Nobody asks." },
    { month: "December", note: "You remember, and the year is gone." },
  ];

  return (
    <section className="bg-paper py-16 md:py-20">
      <div className={container}>
        <h2 className="text-center text-[34px] leading-[40px] font-normal tracking-[-0.062em] md:text-[64px] md:leading-[71px]">
          Every year starts with a list.{" "}
          <PhotoPill src="/images/peakEnhanced.jpeg" position="50% 30%" /> Then life
          happens, <PhotoPill src="/images/deersEnhanced.jpeg" position="50% 75%" />{" "}
          <span className="text-grey">and nobody asks how it&rsquo;s going.</span>
        </h2>
        <dl className="mt-14 grid border-t border-ink sm:grid-cols-3 md:mt-12">
          {months.map((item) => (
            <div key={item.month} className="pt-5 md:pt-[18px]">
              <dt className="text-[26px] leading-[30px] font-medium tracking-[-0.055em]">
                {item.month}
              </dt>
              <dd className="mt-1 text-[17px] leading-[26px] tracking-[-0.02em] text-muted">
                {item.note}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ---------- Three steps, all year ---------- */

export function ThreeSteps() {
  const steps = [
    { title: "Add your goals", body: "In your own words, with what “done” looks like." },
    { title: "Choose your checkpoints", body: "Pick dates across your year." },
    { title: "Talk it through", body: "Done? Tick it. Not yet? Work out why." },
  ];

  return (
    <section
      id="how-it-works"
      className="scroll-mt-4 bg-stone py-16 md:py-20"
    >
      <div className={`${container} grid items-center gap-10 md:grid-cols-2 md:gap-14`}>
        <div className="relative aspect-[508/560] overflow-hidden rounded-2xl">
          <Image
            src="/images/peakEnhanced.jpeg"
            alt="A hiker walking a narrow ridge towards a green mountain peak"
            fill
            sizes="(min-width: 768px) 508px, 100vw"
            className="object-cover"
          />
        </div>
        <div>
          <h2 className={h2}>
            Three steps,
            <br />
            <span className="text-taupe">all year.</span>
          </h2>
          <ol className="mt-8 md:mt-[36px]">
            {steps.map((step, i) => (
              <li
                key={step.title}
                className="flex gap-[26px] border-t border-line pt-7 pb-8 md:h-[117px] md:pt-[27px] md:pb-0"
              >
                <span className="text-[40px] leading-[44px] font-normal tracking-[-0.05em] text-grey">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-2xl leading-[30px] font-medium tracking-[-0.05em]">
                    {step.title}
                  </h3>
                  <p className="mt-[6px] text-lg leading-[24px] tracking-[-0.025em] text-muted">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------- Your goals, your way ---------- */

export function YourWay({ cta }: { cta: { href: string; label: string } }) {
  return (
    <section className="bg-white py-16 md:py-20">
      <div className={`${container} grid items-center gap-12 md:grid-cols-2 md:gap-14`}>
        <div className="md:order-2">
          <div className="relative aspect-[508/600] overflow-hidden rounded-2xl">
            <Image
              src="/images/deersEnhanced.jpeg"
              alt="Two deer grazing on a hillside below a pine forest"
              fill
              sizes="(min-width: 768px) 508px, 100vw"
              className="object-cover"
            />
            <figure className="absolute top-7 left-7 w-[294px] max-w-[calc(100%-56px)] rounded-[14px] bg-paper/95 px-[22px] pt-[22px] pb-[22px]">
              <ul className="font-hand text-[26px] leading-[31px] tracking-normal [font-variation-settings:normal]">
                <li>run 5k by June</li>
                <li>finish portfolio</li>
                <li>read more!!</li>
              </ul>
              <figcaption className="mt-3 border-t-2 border-[#dcdad3] pt-3 text-[15px] leading-5 tracking-[-0.02em]">
                3 drafts found. Confirm?
              </figcaption>
            </figure>
          </div>
        </div>
        <div className="md:order-1">
          <h2 className={h2}>
            Your goals,
            <br />
            <span className="text-taupe">your way.</span>
          </h2>
          <p className="mt-6 max-w-[510px] text-lg leading-[26px] tracking-[-0.028em] text-muted md:mt-[19px]">
            Type them, or photograph the page you scribbled them on. Waymark
            drafts them and saves nothing until you confirm.
          </p>
          <Link
            href={cta.href}
            className="mt-6 inline-flex h-[46px] items-center rounded-full bg-ink px-6 text-lg font-medium tracking-[-0.03em] text-white transition-opacity hover:opacity-85 md:mt-[23px]"
          >
            {cta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---------- We remind you ---------- */

export function Reminders() {
  const reminders = [
    { when: "7 days before", what: "An email heads-up." },
    { when: "3 days before", what: "Your goals, back in view." },
    { when: "On the day", what: "A link to your chat." },
    { when: "Weekly, if you like", what: "How far have you come?" },
  ];

  return (
    <section className="relative isolate overflow-hidden bg-ink text-white">
      <Image
        src="/images/bgTreeEnhanced.jpeg"
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover object-[50%_74%]"
      />
      <div className="absolute inset-0 -z-10 bg-black/25" />
      <div
        className={`${container} flex min-h-[520px] flex-col justify-between pt-16 pb-10 md:h-[620px] md:pt-20 md:pb-[44px]`}
      >
        <h2 className={h2}>
          We remind you,
          <br />
          so you don&rsquo;t forget.
        </h2>
        <dl className="grid grid-cols-2 gap-y-6 border-t border-white/40 md:grid-cols-4">
          {reminders.map((item) => (
            <div key={item.when} className="pt-4 md:pt-[17px]">
              <dt className="text-2xl leading-[32px] font-medium tracking-[-0.055em]">
                {item.when}
              </dt>
              <dd className="text-lg leading-[26px] tracking-[-0.025em]">{item.what}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ---------- Pick who checks on you ---------- */

export function Modes() {
  const modes = [
    {
      name: "Soft",
      tagline: "Gentle and encouraging.",
      sample: "No rush. What got in the way this month?",
      bubble: "bg-sage",
    },
    {
      name: "Normal",
      tagline: "Like a friend who remembers.",
      sample: "How far did you get, and what’s next?",
      bubble: "bg-paper",
    },
    {
      name: "Strict father",
      tagline: "High standards, never insulting.",
      sample: "You said this mattered. So what happened?",
      bubble: "bg-white",
    },
  ];

  return (
    <section
      id="modes"
      className="scroll-mt-4 bg-ink py-16 text-white md:py-20"
    >
      <div className={container}>
        <h2 className="text-[40px] leading-[42px] font-semibold tracking-[-0.075em] md:text-[60px] md:leading-[60px]">
          Pick who
          <br />
          <span className="text-taupe">checks on you.</span>
        </h2>
        <ul className="mt-10 border-t border-rule md:mt-10">
          {modes.map((mode, i) => (
            <li
              key={mode.name}
              className={`grid items-start gap-5 py-8 md:grid-cols-2 md:gap-6 md:py-8 ${
                i > 0 ? "border-t border-rule-soft" : ""
              }`}
            >
              <div>
                <h3 className="text-[44px] leading-[48px] font-semibold tracking-[-0.075em] md:text-[66px] md:leading-[60px]">
                  {mode.name}
                </h3>
                <p className="mt-1 text-[17px] leading-[22px] tracking-[-0.02em] text-mist md:mt-[5px]">
                  {mode.tagline}
                </p>
              </div>
              <p
                className={`${mode.bubble} flex min-h-[77px] w-full items-center rounded-[24px] md:mt-[6px] rounded-bl-none px-7 py-4 text-[21px] leading-7 tracking-[-0.02em] text-ink md:max-w-[524px] md:justify-self-end`}
              >
                {mode.sample}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- See how far you've come (fictional sample) ---------- */

function StoneMark() {
  // The Waymark stones, drawn to match the design (32 x 36).
  return (
    <svg aria-hidden="true" viewBox="0 0 32 36" className="relative z-10 block h-9 w-8">
      <rect width="32" height="36" fill="var(--color-stone)" />
      <ellipse cx="11.5" cy="5" rx="8" ry="5" fill="var(--color-ink)" />
      <ellipse cx="20" cy="17" rx="11" ry="6" fill="var(--color-ink)" />
      <ellipse cx="16" cy="30" rx="16" ry="6" fill="var(--color-ink)" />
    </svg>
  );
}

export function Timeline() {
  const entries = [
    { date: "31 March", title: "Portfolio started", note: "Two projects drafted." },
    { date: "30 June", title: "Goal changed", note: "One language instead of three." },
    { date: "30 September", title: "Goal done", note: "Portfolio is live." },
  ];

  return (
    <section className="bg-stone py-16 md:py-20">
      <div className={`${container} grid gap-12 md:grid-cols-2 md:gap-14`}>
        <div>
          <h2 className={h2}>
            See how far
            <br />
            <span className="text-taupe">you&rsquo;ve come.</span>
          </h2>
          <p className="mt-5 max-w-[440px] text-lg leading-[26px] tracking-[-0.025em] text-muted">
            Every checkpoint, change and finished goal lands on your own timeline.
            No scores, no streaks. Just the path you took.
          </p>
          <ol className="relative mt-10">
            <span
              aria-hidden="true"
              className="absolute top-4 bottom-4 left-[18px] w-0.5 bg-[#c4c1b8]"
            />
            {entries.map((entry) => (
              <li key={entry.title} className="relative flex gap-[31px] pb-8 last:pb-0">
                <span className="pt-[9px] pl-[3px]">
                  <StoneMark />
                </span>
                <div className="pt-[10px]">
                  <p className="text-lg leading-6 tracking-[-0.025em] text-muted">{entry.date}</p>
                  <p className="-mt-px text-[30px] leading-[34px] font-medium tracking-[-0.07em]">
                    {entry.title}
                  </p>
                  <p className="mt-[3px] text-lg leading-6 tracking-[-0.025em]">{entry.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-col gap-5 md:pt-2">
          {/* Next checkpoint */}
          <div className="rounded-2xl bg-ink p-7 text-white">
            <p className="text-[15px] tracking-[-0.01em] text-mist">Next checkpoint</p>
            <p className="mt-2 text-[34px] leading-[38px] font-semibold tracking-[-0.06em]">
              31 December
            </p>
            <p className="mt-1 text-lg tracking-[-0.025em] text-mist">Year-end check-in · Normal mode</p>
            <div className="mt-6 flex gap-1.5" aria-label="3 of 4 checkpoints done this year">
              {["Mar", "Jun", "Sep", "Dec"].map((m, i) => (
                <div key={m} className="flex-1">
                  <div className={`h-1.5 rounded-full ${i < 3 ? "bg-sage" : "bg-white/20"}`} />
                  <p className="mt-2 text-sm tracking-[-0.01em] text-mist">{m}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Future-self note */}
          <figure className="rounded-2xl bg-paper p-7">
            <figcaption className="text-[15px] tracking-[-0.01em] text-muted">
              Note to future you · opens 31 December
            </figcaption>
            <blockquote className="mt-3 font-hand text-[28px] leading-[34px] tracking-normal [font-variation-settings:normal]">
              Hey December me. Did the portfolio go live? If not, that&rsquo;s okay.
              Just pick one thing and start again.
            </blockquote>
            <p className="mt-4 border-t-2 border-[#dcdad3] pt-3 text-[15px] tracking-[-0.01em] text-muted">
              Written at your 31 March checkpoint.
            </p>
          </figure>

          <p className="text-sm tracking-[-0.01em] text-muted">Sample entries, for illustration.</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Privacy statement (waitlist page) ---------- */

export function PrivacyStatement() {
  return (
    <section className="bg-paper py-16 md:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-5 md:px-10 lg:px-[100px]">
        <h2 className="text-center text-[34px] leading-[40px] font-normal tracking-[-0.05em] md:text-[64px] md:leading-[71px]">
          Your goals are yours.{" "}
          <PhotoPill src="/images/bgTreeEnhanced.jpeg" position="50% 30%" /> Private
          by default,{" "}
          <PhotoPill src="/images/deersEnhanced.jpeg" position="50% 75%" />{" "}
          <span className="text-grey">and you can edit, export or delete them.</span>
        </h2>
      </div>
    </section>
  );
}

/* ---------- Questions, answered ---------- */

export function Faq() {
  const questions = [
    {
      q: "Do I have to add goals?",
      a: "No. Add as many or as few as you like. Checkpoints still work without them.",
    },
    {
      q: "Can anyone see my goals?",
      a: "No. Your goals and reflections are private by default, and nothing is shared publicly.",
    },
    {
      q: "Can I turn emails off?",
      a: "Yes. You choose when reminders arrive, and you can switch off any that aren’t essential.",
    },
    {
      q: "Is this therapy or coaching?",
      a: "No. Waymark helps you look back and plan what’s next. It isn’t a mental health service.",
    },
  ];

  return (
    <section
      id="questions"
      className="scroll-mt-4 bg-paper py-16 md:py-20"
    >
      <div className="mx-auto w-full max-w-[800px] px-5">
        <h2 className="text-center text-[40px] leading-[44px] font-medium tracking-[-0.06em] md:text-[60px] md:leading-[60px]">
          Questions, <span className="text-grey">answered.</span>
        </h2>
        <div className="mt-8 md:mt-10">
          {questions.map((item, i) => (
            <details
              key={item.q}
              className={`border-line text-center ${i < questions.length - 1 ? "border-b" : ""} ${
                i === 0 ? "border-t" : ""
              }`}
            >
              <summary className="cursor-pointer py-[21px] text-[21px] leading-[30px] tracking-[-0.01em] md:h-[70px]">
                {item.q}
              </summary>
              <p className="mx-auto max-w-[560px] pb-6 text-lg leading-[26px] tracking-[-0.025em] text-muted">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
