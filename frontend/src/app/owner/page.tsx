import { redirect } from "next/navigation";

export default function OwnerDashboard() {
  redirect("/owner/users?view=residents");
}
