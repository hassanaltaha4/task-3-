import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile-form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };

export default async function ProfilePage() {
  const { profile, user } = await requireUser();
  return (
    <section className="max-w-xl">
      <h2 className="text-3xl">Personal details</h2>
      <p className="mb-8 mt-2 text-sm text-charcoal/60">Signed in as {user.email}</p>
      <ProfileForm
        fullName={profile?.full_name ?? ""}
        phone={profile?.phone ?? ""}
        whatsapp={profile?.whatsapp_opt_in ?? false}
        marketing={profile?.marketing_opt_in ?? false}
      />
    </section>
  );
}
