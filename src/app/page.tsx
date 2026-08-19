import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/queries/profile";
import { APP_ROUTES } from "@/lib/constants";

export default async function Home() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect(APP_ROUTES.login);
  }

  redirect(profile.role === "ADMIN" ? APP_ROUTES.adminDashboard : APP_ROUTES.agentRoute);
}
