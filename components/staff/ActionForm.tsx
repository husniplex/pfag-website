"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/staff/_actions/state";

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

/** A form wired to a server action, with its message shown underneath. */
export default function ActionForm({
  action,
  children,
  submit,
  className,
  resetOnOk,
}: {
  action: Action;
  children: React.ReactNode;
  submit: string;
  className?: string;
  resetOnOk?: boolean;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnOk) {
      ref.current?.reset();
      ref.current?.dispatchEvent(new Event("staff-reset"));
    }
  }, [state, resetOnOk]);
  return (
    <form
      ref={ref}
      className={className ?? "sform"}
      onSubmit={(e) => {
        // Submitting this way (not <form action>) keeps what people typed when there is an error.
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => run(fd));
      }}
    >
      {children}
      <div className="sactions">
        <button className="btn pri" type="submit" disabled={pending}>
          {pending ? "Working…" : submit}
        </button>
        <p className={state?.error ? "err" : "okmsg"} role={state?.error ? "alert" : "status"}>
          {state?.error ?? state?.ok}
          {state?.link && (
            <>
              {" "}
              <a className="btn pri" href={state.link} target="_blank" rel="noopener noreferrer">Open</a>
            </>
          )}
        </p>
      </div>
    </form>
  );
}

export function Submit({ label, className = "btn pri" }: { label: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? "Working…" : label}
    </button>
  );
}
