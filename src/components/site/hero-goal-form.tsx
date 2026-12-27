/**
 * Hero "This year, I want to…" field. Sign up carries the goal to /signup,
 * where it is saved with the new account.
 */
export function HeroGoalForm() {
  return (
    <form
      action="/signup"
      method="get"
      className="mx-auto flex h-[60px] w-full max-w-[534px] items-center rounded-full bg-white p-[7px] pl-6"
    >
      <label htmlFor="first-goal" className="sr-only">
        Your first goal
      </label>
      <input
        id="first-goal"
        name="goal"
        type="text"
        maxLength={200}
        placeholder="This year, I want to…"
        className="h-full min-w-0 flex-1 bg-transparent pr-3 font-[Arial,Helvetica,sans-serif] text-base tracking-normal [font-variation-settings:normal] placeholder:text-placeholder focus:outline-none"
      />
      <button
        type="submit"
        className="flex h-[46px] shrink-0 items-center rounded-full bg-ink px-6 text-lg font-medium tracking-[-0.03em] text-white transition-opacity hover:opacity-85"
      >
        Sign up
      </button>
    </form>
  );
}
