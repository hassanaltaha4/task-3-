"use client";

import { useFormState } from "react-dom";
import { updateProfile } from "@/app/actions/forms";
import { FormMessage, SubmitButton } from "./forms";

export function ProfileForm(p: { fullName: string; phone: string; whatsapp: boolean; marketing: boolean }) {
  const [state, action] = useFormState(updateProfile, {});
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="full_name" className="label">Full name</label>
        <input id="full_name" name="full_name" defaultValue={p.fullName} required minLength={2} className="field" />
      </div>
      <div>
        <label htmlFor="phone" className="label">Phone (with country code for WhatsApp)</label>
        <input id="phone" name="phone" type="tel" defaultValue={p.phone} className="field" />
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="whatsapp_opt_in" defaultChecked={p.whatsapp} className="mt-1 accent-gold-dark" />
        Send booking confirmations and reminders by WhatsApp
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="marketing_opt_in" defaultChecked={p.marketing} className="mt-1 accent-gold-dark" />
        Email me about events and special offers
      </label>
      <div className="border-t border-charcoal/10 pt-5">
        <label htmlFor="password" className="label">New password (leave blank to keep)</label>
        <input id="password" name="password" type="password" minLength={8} autoComplete="new-password" className="field" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
    </form>
  );
}
