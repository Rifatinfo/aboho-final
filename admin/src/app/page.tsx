import { redirect } from "next/navigation";

/** The admin portal lives under /admin. */
export default function RootPage() {
  redirect("/admin/dashboard");
}
