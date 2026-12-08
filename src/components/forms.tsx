"use client";

import { useEffect, useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { subscribeNewsletter, submitContact } from "@/app/actions/forms";
import type { FormState } from "@/app/actions/auth";
import { Notice } from "./ui";

export function SubmitButton({ children, className = "btn-primary", pendingLabel = "Please wait…" }: { children: React.ReactNode; className?: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? pendingLabel : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (state.error) return <Notice tone="error">{state.error}</Notice>;
  if (state.message) return <Notice tone="success">{state.message}</Notice>;
  return null;
}

export function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const [state, action] = useFormState(subscribeNewsletter, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="w-full" noValidate>
      <label htmlFor="newsletter-email" className="sr-only">Email address</label>
      <div className={`flex overflow-hidden rounded-full border ${dark ? "border-white/25 bg-white/5" : "border-charcoal/15 bg-white"}`}>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email address"
          className={`min-w-0 flex-1 bg-transparent px-5 py-3 text-sm focus:outline-none ${dark ? "text-white placeholder:text-white/50" : "placeholder:text-charcoal/40"}`}
        />
        <SubmitButton className="btn-gold btn-sm m-1" pendingLabel="…">Subscribe</SubmitButton>
      </div>
      <p className={`mt-2 text-xs ${state.error ? "text-red-300" : dark ? "text-white/60" : "text-charcoal/60"}`} aria-live="polite">
        {state.error || state.message || "News, events and seasonal offers. Unsubscribe any time."}
      </p>
    </form>
  );
}

export function ContactForm() {
  const [state, action] = useFormState(submitContact, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="grid gap-5 sm:grid-cols-2">
      <div>
        <label htmlFor="c-name" className="label">Name *</label>
        <input id="c-name" name="name" required minLength={2} autoComplete="name" className="field" />
      </div>
      <div>
        <label htmlFor="c-email" className="label">Email *</label>
        <input id="c-email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <label htmlFor="c-phone" className="label">Phone</label>
        <input id="c-phone" name="phone" type="tel" autoComplete="tel" className="field" />
      </div>
      <div>
        <label htmlFor="c-subject" className="label">Subject</label>
        <select id="c-subject" name="subject" className="field">
          <option>General enquiry</option>
          <option>Classes & booking</option>
          <option>Private sessions</option>
          <option>Memberships</option>
          <option>Corporate & events</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-message" className="label">Message *</label>
        <textarea id="c-message" name="message" required minLength={10} rows={5} className="field resize-y" />
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="flex flex-col gap-4 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton className="btn-primary self-start" pendingLabel="Sending…">Send message</SubmitButton>
      </div>
    </form>
  );
}
