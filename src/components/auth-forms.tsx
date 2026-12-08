"use client";

import Link from "next/link";
import { useFormState } from "react-dom";
import { requestPasswordReset, signIn, signUp } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "./forms";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useFormState(signIn, {});
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="label">Password</label>
          <Link href="/forgot" className="text-xs text-charcoal/60 hover:text-gold-dark">Forgot password?</Link>
        </div>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="field" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingLabel="Signing in…">Sign in</SubmitButton>
    </form>
  );
}

export function SignupForm({ next }: { next: string }) {
  const [state, action] = useFormState(signUp, {});
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="full_name" className="label">Full name</label>
        <input id="full_name" name="full_name" required minLength={2} autoComplete="name" className="field" />
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <label htmlFor="phone" className="label">Phone (optional)</label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" aria-describedby="pw-hint" />
        <p id="pw-hint" className="mt-1.5 text-xs text-charcoal/55">At least 8 characters.</p>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingLabel="Creating account…">Create account</SubmitButton>
      <p className="text-center text-xs text-charcoal/55">By creating an account you agree to our studio policies.</p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useFormState(requestPasswordReset, {});
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingLabel="Sending…">Send reset link</SubmitButton>
    </form>
  );
}
