import { RemindersToggle } from "@/components/pwa/reminders";
import { vapidPublicKey } from "@/lib/push";

export const metadata = { title: "Settings" };

const card = "mt-6 max-w-[620px] rounded-[22px] bg-white p-7 shadow-[0_8px_30px_rgba(43,48,40,0.06)]";

export default function SettingsPage() {
  return (
    <main className="px-5 pt-8 pb-16 md:px-10 md:pt-[37px]">
      <h1 className="text-[36px] leading-[40px] font-semibold tracking-[-0.07em]">Settings</h1>

      <section className={card} aria-labelledby="reminders">
        <h2 id="reminders" className="text-[22px] leading-7 font-semibold tracking-[-0.06em]">
          Check-in reminders
        </h2>
        <p className="mt-1 text-[14px] leading-5 text-muted">
          A notification when a check-in is due. Tapping it opens that goal&rsquo;s chat.
        </p>
        <RemindersToggle vapidKey={vapidPublicKey()} />
      </section>

      <section className={card} aria-labelledby="modes">
        <h2 id="modes" className="text-[22px] leading-7 font-semibold tracking-[-0.06em]">
          Modes
        </h2>
        <p className="mt-1 text-[14px] leading-5 text-muted">
          Each goal has its own mode. Change it from the goal, or from the top of its chat.
        </p>
      </section>
    </main>
  );
}
