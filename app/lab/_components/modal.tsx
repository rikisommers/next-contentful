"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";

/**
 * The case study over the work grid: a native modal <dialog> (focus trapped, Esc, the page behind
 * inert). Closing it goes back, so the URL returns to /lab/work and Back and Esc agree.
 */
export default function LabModal({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  // A layout effect: the dialog must be open before React takes the view transition's new snapshot,
  // or the cover inside it isn't rendered and can't take part in the morph.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={() => router.back()}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}
      className="lab-modal"
    >
      <button type="button" className="lab-modal__close" aria-label="Close" onClick={() => ref.current?.close()}>
        ✕
      </button>
      {children}
    </dialog>
  );
}
