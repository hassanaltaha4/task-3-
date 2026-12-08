"use client";

import { useFormStatus } from "react-dom";

function Inner({ label, className }: { label: string; className: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className}>{pending ? "…" : label}</button>;
}

/** A one-button form that asks for confirmation before running a server action. */
export function ConfirmButton({ action, label, confirmText, className = "text-xs font-medium text-red-700 hover:underline" }: { action: () => Promise<void>; label: string; confirmText?: string; className?: string }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (confirmText && !confirm(confirmText)) e.preventDefault();
      }}
      className="inline"
    >
      <Inner label={label} className={className} />
    </form>
  );
}
