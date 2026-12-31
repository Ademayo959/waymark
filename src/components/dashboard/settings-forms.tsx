"use client";

import { useActionState, useEffect, useState } from "react";
import { deleteAccount, updateName, type SettingsState } from "@/app/dashboard/settings/actions";
import { guard, toast, useResultToast } from "@/components/toast";

const idle: SettingsState = { status: "idle" };
const safeUpdateName = guard(updateName);
const safeDeleteAccount = guard(deleteAccount);

const input =
  "h-[42px] w-full rounded-[10px] border border-[#d5d6d4] bg-white px-4 text-[15px] text-ink placeholder:text-placeholder focus:border-ink focus:outline-none";
const primary =
  "h-[40px] shrink-0 rounded-full bg-ink px-5 text-[15px] tracking-[-0.01em] text-white transition-opacity hover:opacity-85 disabled:opacity-60";

export function NameForm({ name, disabled }: { name: string; disabled: boolean }) {
  const [state, action, pending] = useActionState(safeUpdateName, idle);
  useResultToast(state);
  useEffect(() => {
    if (state.status === "ok") toast.success("Name saved");
  }, [state]);
  return (
    <form action={action} className="mt-4 flex flex-col gap-2 sm:flex-row">
      <label htmlFor="settings-name" className="sr-only">
        Name
      </label>
      <input
        id="settings-name"
        name="name"
        defaultValue={name}
        maxLength={80}
        autoComplete="name"
        disabled={disabled}
        className={input}
      />
      <button type="submit" disabled={pending || disabled} className={primary}>
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

export function DeleteAccountForm({ disabled }: { disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(safeDeleteAccount, idle);
  useResultToast(state);

  if (!open) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="mt-4 h-[40px] rounded-full border border-[#b4442c] px-5 text-[15px] text-[#b4442c] transition-colors hover:bg-[#b4442c] hover:text-white disabled:opacity-50"
      >
        Delete my account
      </button>
    );
  }
  return (
    <form action={action} className="mt-4 rounded-[14px] bg-[#fbeee9] p-4">
      <p className="text-[14px] leading-5 text-[#7a2e1d]">
        This permanently deletes your account, goals, chats and history. It can&rsquo;t be undone. Type{" "}
        <strong>DELETE</strong> to confirm.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="confirm-delete" className="sr-only">
          Type DELETE to confirm
        </label>
        <input id="confirm-delete" name="confirm" autoComplete="off" placeholder="DELETE" className={input} />
        <button
          type="submit"
          disabled={pending}
          className="h-[40px] shrink-0 rounded-full bg-[#b4442c] px-5 text-[15px] text-white transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {pending ? "Deleting…" : "Delete forever"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="h-[40px] px-3 text-[15px] text-muted hover:text-ink">
          Cancel
        </button>
      </div>
    </form>
  );
}
