"use client";

/** A submit button that asks first, for deletes. */
export default function Confirm({ label, question, className = "btn sm danger" }: { label: string; question: string; className?: string }) {
  return (
    <button className={className} type="submit" onClick={(e) => { if (!window.confirm(question)) e.preventDefault(); }}>
      {label}
    </button>
  );
}
