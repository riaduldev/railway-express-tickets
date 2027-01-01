import type { Metadata } from "next";
import { requireServerSession } from "@/lib/auth-session";
import { getUserRole } from "@/lib/auth-roles";
import { ProfileForm } from "@/components/profile-form";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const session = await requireServerSession();
  const role = getUserRole(session.user);

  return (
    <ProfileForm
      user={{
        name: session.user.name || "",
        email: session.user.email || "",
        image: session.user.image || null,
        role,
      }}
    />
  );
}
