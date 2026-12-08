"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { cancelBooking } from "@/app/actions/booking";

export function BookingActions({ bookingId, canReschedule }: { bookingId: string; canReschedule: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: boolean; text: string } | null>(null);
  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex gap-2">
        {canReschedule && <Link href={`/schedule?reschedule=${bookingId}`} className="btn-outline btn-sm">Reschedule</Link>}
        <button
          type="button"
          className="btn-sm btn border border-red-200 text-red-800 hover:bg-red-50"
          disabled={pending}
          onClick={() => {
            if (!confirm("Cancel this booking?")) return;
            start(async () => {
              const r = await cancelBooking(bookingId);
              setMsg({ ok: r.ok, text: r.message ?? r.error ?? "" });
            });
          }}
        >
          {pending ? "Cancelling…" : "Cancel"}
        </button>
      </div>
      {msg && <p role="status" className={`text-xs ${msg.ok ? "text-sage-dark" : "text-red-700"}`}>{msg.text}</p>}
    </div>
  );
}
