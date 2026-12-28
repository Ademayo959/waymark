"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { discardGoal, saveSchedules, scanGoals, type ActionState } from "@/app/dashboard/actions";
import { showError, toast } from "@/components/toast";
import { FrequencySelect, ModeSelect, nativeControl } from "./pickers";
import { CameraIcon } from "./icons";

const MAX_SIDE = 1600;

/**
 * Shrinks the photo in the browser before upload: phone photos are often
 * 4-10 MB, and Server Actions accept 1 MB by default.
 */
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], "goals.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // Format the browser can't draw (e.g. HEIC on desktop): send as is.
  }
}

function inTwoWeeks() {
  const d = new Date(Date.now() + 14 * 86_400_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function ScanGoalsButton() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [scanning, start] = useTransition();
  const [found, setFound] = useState<{ id: string; title: string }[] | null>(null);

  function onPick(file: File | undefined) {
    if (!file) return;
    start(async () => {
      const loading = toast.loading("Reading your photo…");
      try {
        const data = new FormData();
        data.set("image", await shrink(file));
        const res = await scanGoals({ status: "idle" }, data);
        if (res.status === "error") toast.error(res.message, { id: res.message });
        if (res.status === "ok") setFound(res.goals);
      } catch (error) {
        showError(error);
      } finally {
        toast.dismiss(loading);
        if (inputRef.current) inputRef.current.value = "";
      }
    });
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => onPick(e.currentTarget.files?.[0])}
      />
      <button
        type="button"
        disabled={scanning}
        onClick={() => inputRef.current?.click()}
        title="Add goals from a photo of your list"
        aria-label="Add goals from a photo"
        className="mr-2 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-white transition-opacity hover:opacity-80 disabled:animate-pulse"
      >
        <CameraIcon width={18} height={18} />
      </button>
      {found && createPortal(<SetupDialog goals={found} onClose={() => setFound(null)} />, document.body)}
    </>
  );
}

/** After a scan: choose how often, and in which mode, each new goal is checked. */
function SetupDialog({ goals: initial, onClose }: { goals: { id: string; title: string }[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [goals, setGoals] = useState(initial);
  const [saving, start] = useTransition();
  const [removing, startRemove] = useTransition();
  const date = inTwoWeeks();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  useEffect(() => {
    if (goals.length === 0) onClose();
  }, [goals.length, onClose]);

  function remove(id: string) {
    startRemove(async () => {
      try {
        const res = await discardGoal(id);
        if (res.status === "error") toast.error(res.message, { id: res.message });
        else setGoals((g) => g.filter((x) => x.id !== id));
      } catch (error) {
        showError(error);
      }
    });
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="scan-title"
      className="m-auto w-[min(640px,calc(100vw-24px))] rounded-[22px] bg-white p-0 text-ink shadow-xl backdrop:bg-ink/40"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          start(async () => {
            try {
              const res: ActionState = await saveSchedules({ status: "idle" }, data);
              if (res.status === "error") toast.error(res.message, { id: res.message });
              else {
                toast.success(goals.length === 1 ? "Check-in set" : `${goals.length} check-ins set`);
                ref.current?.close();
              }
            } catch (error) {
              showError(error);
            }
          });
        }}
        className="p-6"
      >
        <input type="hidden" name="tz" value={tz} />
        <h2 id="scan-title" className="text-[24px] leading-8 font-semibold tracking-[-0.06em]">
          {goals.length === 1 ? "We added 1 goal" : `We added ${goals.length} goals`}
        </h2>
        <p className="mt-1 text-[14px] text-muted">
          Choose how often to check in, and who does the checking. Remove any we got wrong.
        </p>

        <ul className="mt-4 max-h-[55vh] overflow-y-auto border-t border-[#ecebe6]">
          {goals.map((g) => (
            <li key={g.id} className="border-b border-[#ecebe6] py-3">
              <input type="hidden" name="goalId" value={g.id} />
              <div className="flex items-start justify-between gap-3">
                <span className="text-[16px] font-semibold tracking-[-0.03em]">{g.title}</span>
                <button
                  type="button"
                  disabled={removing}
                  onClick={() => remove(g.id)}
                  className="shrink-0 text-[13px] text-muted underline underline-offset-2 hover:text-ink disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  type="date"
                  name="date"
                  defaultValue={date}
                  required
                  aria-label={`First check-in date for ${g.title}`}
                  className={`${nativeControl} w-[142px]`}
                />
                <input
                  type="time"
                  name="time"
                  defaultValue="18:00"
                  required
                  aria-label={`Check-in time for ${g.title}`}
                  className={`${nativeControl} w-[110px]`}
                />
                <FrequencySelect defaultValue="weekly" label={`How often to check in on ${g.title}`} />
                <ModeSelect defaultValue="normal" label={`Who checks in on ${g.title}`} />
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="h-[40px] rounded-full border border-ink px-5 text-[15px] transition-colors hover:bg-ink hover:text-white"
          >
            Later
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-[40px] rounded-full bg-ink px-5 text-[15px] text-white transition-opacity hover:opacity-85 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save check-ins"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
