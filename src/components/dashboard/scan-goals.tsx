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
  const [camera, setCamera] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [found, setFound] = useState<{ id: string; title: string }[] | null>(null);

  function scan(file: File) {
    const url = URL.createObjectURL(file);
    setPreview(url);
    start(async () => {
      try {
        const data = new FormData();
        data.set("image", await shrink(file));
        const res = await scanGoals({ status: "idle" }, data);
        if (res.status === "error") toast.error(res.message, { id: res.message });
        if (res.status === "ok") setFound(res.goals);
      } catch (error) {
        showError(error);
      } finally {
        setPreview(null);
        URL.revokeObjectURL(url);
        if (inputRef.current) inputRef.current.value = "";
      }
    });
  }

  function upload() {
    setCamera(false);
    inputRef.current?.click();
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
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (file) scan(file);
        }}
      />
      <button
        type="button"
        disabled={scanning}
        onClick={() => {
          // Live camera where the browser supports it, otherwise the file picker
          // (which on phones offers the camera too).
          if (typeof navigator.mediaDevices?.getUserMedia === "function") setCamera(true);
          else upload();
        }}
        title="Snap your goals with the camera"
        aria-label="Snap your goals with the camera"
        className="mr-2 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-white transition-opacity hover:opacity-80 disabled:animate-pulse"
      >
        <CameraIcon width={18} height={18} />
      </button>
      {camera &&
        createPortal(
          <CameraDialog
            onClose={() => setCamera(false)}
            onUpload={upload}
            onCapture={(file) => {
              setCamera(false);
              scan(file);
            }}
          />,
          document.body,
        )}
      {scanning && createPortal(<ScanningOverlay src={preview} />, document.body)}
      {found && createPortal(<SetupDialog goals={found} onClose={() => setFound(null)} />, document.body)}
    </>
  );
}

const SCAN_STEPS = ["Reading your handwriting…", "Finding your goals…", "Tidying them up…", "Adding them to your list…"];

/** Shown while Gemini reads the photo: the photo with a moving scan line and changing status text. */
function ScanningOverlay({ src }: { src: string | null }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, SCAN_STEPS.length - 1)), 1800);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="scan-status"
      aria-busy="true"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 p-6 backdrop-blur-sm"
    >
      <div className="w-full max-w-[360px] text-center text-white">
        <div className="relative mx-auto aspect-[3/4] w-full max-w-[280px] overflow-hidden rounded-[18px] bg-white/10 shadow-2xl ring-1 ring-white/15">
          {src && (
            // A local blob of the user's own photo, so next/image isn't needed.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="Your photo" className="h-full w-full object-cover opacity-90" />
          )}
          <div aria-hidden="true" className="scan-line absolute inset-x-0 h-16" />
          <div aria-hidden="true" className="absolute inset-0 rounded-[18px] ring-2 ring-inset ring-white/40" />
        </div>
        <div className="mt-6 flex items-center justify-center gap-3">
          <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          <p id="scan-status" aria-live="polite" className="text-[18px] font-semibold tracking-[-0.03em]">
            {SCAN_STEPS[step]}
          </p>
        </div>
        <p className="mt-2 text-[14px] text-white/70">This usually takes a few seconds.</p>
        <div aria-hidden="true" className="mx-auto mt-4 flex max-w-[200px] gap-1.5">
          {SCAN_STEPS.map((_, i) => (
            <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= step ? "bg-white" : "bg-white/25"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

type CameraState = "starting" | "live" | "denied" | "unavailable";

/** Full-screen camera: asks for access, shows the live view, snaps a photo. */
function CameraDialog({
  onClose,
  onCapture,
  onUpload,
}: {
  onClose: () => void;
  onCapture: (file: File) => void;
  onUpload: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CameraState>("starting");
  const [facing, setFacing] = useState<"environment" | "user">("environment");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
        setState("live");
      })
      .catch((error: DOMException) => {
        if (cancelled) return;
        setState(error.name === "NotAllowedError" || error.name === "SecurityError" ? "denied" : "unavailable");
      });
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [facing]);

  function snap() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) onCapture(new File([blob], "goals.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.9,
    );
  }

  const message =
    state === "denied"
      ? "Camera access is blocked. Allow the camera for this site in your browser settings, or upload a photo instead."
      : state === "unavailable"
        ? "We couldn't find a camera. Upload a photo of your goals instead."
        : null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="Snap your goals"
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-white backdrop:bg-black md:m-auto md:h-[min(720px,90dvh)] md:w-[min(560px,92vw)] md:rounded-[22px]"
    >
      <div className="relative flex h-full flex-col">
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-full w-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`}
          />
          {state === "live" && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[8%] rounded-[18px] border-2 border-white/70 shadow-[0_0_0_9999px_rgba(0,0,0,0.25)]"
            />
          )}
          <p className="absolute top-4 right-14 left-4 text-[15px] leading-5 drop-shadow md:top-5">
            {state === "starting" && "Asking for camera access…"}
            {state === "live" && "Fit your list inside the frame, then snap."}
          </p>
          {message && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8 text-center">
              <p className="max-w-[320px] text-[16px] leading-6">{message}</p>
              <button
                type="button"
                onClick={onUpload}
                className="h-11 rounded-full bg-white px-6 text-[15px] text-ink transition-opacity hover:opacity-90"
              >
                Upload a photo
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close camera"
            className="absolute top-3 right-3 flex size-10 items-center justify-center rounded-full bg-black/40 hover:bg-black/60"
          >
            <svg width="16" height="16" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M2 2l10 10M12 2L2 12" />
            </svg>
          </button>
        </div>

        <div className="flex h-[112px] shrink-0 items-center justify-between px-8 pb-[env(safe-area-inset-bottom)]">
          <button type="button" onClick={onUpload} className="w-20 text-left text-[14px] underline underline-offset-2">
            Upload
          </button>
          <button
            type="button"
            onClick={snap}
            disabled={state !== "live"}
            aria-label="Take photo"
            className="flex size-[72px] items-center justify-center rounded-full border-4 border-white transition-transform active:scale-95 disabled:opacity-40"
          >
            <span className="size-[56px] rounded-full bg-white" />
          </button>
          <button
            type="button"
            onClick={() => {
              setState("starting");
              setFacing((f) => (f === "environment" ? "user" : "environment"));
            }}
            disabled={state === "starting"}
            aria-label="Switch camera"
            className="flex w-20 justify-end disabled:opacity-40"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M20 7h-3l-2-3H9L7 7H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1z" />
              <path d="M9 13a3 3 0 0 1 5.2-2M15 13a3 3 0 0 1-5.2 2M14 9.5V11h-1.5M10 16.5V15h1.5" />
            </svg>
          </button>
        </div>
      </div>
    </dialog>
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
