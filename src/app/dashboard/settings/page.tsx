import { Suspense } from "react";
import { signOut } from "@/app/dashboard/actions";
import { DemoNote } from "@/components/dashboard/demo-note";
import { DeleteAccountForm, NameForm } from "@/components/dashboard/settings-forms";
import { RemindersToggle } from "@/components/pwa/reminders";
import { getViewer } from "@/lib/goals";
import { MODES } from "@/lib/options";
import { vapidPublicKey } from "@/lib/push";

export const metadata = { title: "Settings" };

const card = "rounded-[22px] bg-white p-[26px] shadow-[0_8px_30px_rgba(43,48,40,0.06)]";
const title = "text-[22px] leading-7 font-semibold tracking-[-0.06em]";
const sub = "mt-[3px] text-[14px] leading-5 tracking-[-0.01em] text-muted";

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-[760px] px-5 pt-8 pb-16 md:px-10 md:pt-[37px]">
      <h1 className="text-[32px] leading-[38px] font-semibold tracking-[-0.065em] md:text-[38px] md:leading-[42px]">
        Settings
      </h1>
      <Suspense fallback={<div className="mt-6 h-[600px] animate-pulse rounded-[22px] bg-white" />}>
        <Settings />
      </Suspense>
    </main>
  );
}

async function Settings() {
  const viewer = await getViewer();
  const demo = viewer.mode === "demo";
  const email = viewer.mode === "live" ? viewer.email : "ada@example.com";

  return (
    <div className="mt-6 space-y-6">
      <section className={card} aria-labelledby="profile">
        <h2 id="profile" className={title}>
          Profile
        </h2>
        <p className={sub}>Your check-ins use your first name.</p>
        <NameForm name={viewer.name} disabled={demo} />
        <p className="mt-3 text-[14px] text-muted">
          Signed in as <span className="text-ink">{email}</span> · Time zone {viewer.tz.replace(/_/g, " ")}
        </p>
      </section>

      <section className={card} aria-labelledby="reminders">
        <h2 id="reminders" className={title}>
          Check-in reminders
        </h2>
        <p className={sub}>A notification when a check-in is due. Tapping it opens that goal&rsquo;s chat.</p>
        <RemindersToggle vapidKey={vapidPublicKey()} />
      </section>

      <section className={card} aria-labelledby="modes">
        <h2 id="modes" className={title}>
          Modes
        </h2>
        <p className={sub}>Each goal has its own mode. Change it on the goal, or at the top of its chat.</p>
        <ul className="mt-4 divide-y divide-[#ecebe6] border-t border-[#ecebe6]">
          {MODES.map((m) => (
            <li key={m.value} className="flex items-baseline justify-between gap-4 py-3">
              <span className="text-[16px] font-semibold tracking-[-0.03em]">{m.label}</span>
              <span className="text-right text-[14px] text-muted">{m.tagline}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={card} aria-labelledby="data">
        <h2 id="data" className={title}>
          Your data
        </h2>
        <p className={sub}>Download everything: goals, history and check-in chats, as a JSON file.</p>
        {demo ? (
          <p className="mt-4 text-[14px] text-muted">Available once you&rsquo;re signed in.</p>
        ) : (
          <a
            href="/dashboard/settings/export"
            download
            className="mt-4 inline-flex h-[40px] items-center rounded-full border border-ink px-5 text-[15px] transition-colors hover:bg-ink hover:text-white"
          >
            Download my data
          </a>
        )}
      </section>

      <section className={card} aria-labelledby="account">
        <h2 id="account" className={title}>
          Account
        </h2>
        {!demo && (
          <form action={signOut} className="mt-4">
            <button
              type="submit"
              className="h-[40px] rounded-full border border-ink px-5 text-[15px] transition-colors hover:bg-ink hover:text-white"
            >
              Log out
            </button>
          </form>
        )}
        <div className="mt-6 border-t border-[#ecebe6] pt-5">
          <h3 className="text-[17px] font-semibold tracking-[-0.03em]">Delete account</h3>
          <p className={sub}>Removes your account and everything in it, for good.</p>
          <DeleteAccountForm disabled={demo} />
        </div>
      </section>
      {demo && <DemoNote />}
    </div>
  );
}
