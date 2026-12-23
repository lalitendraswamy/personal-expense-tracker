import ExpenseWorkspace from "../components/ExpenseWorkspace";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <ExpenseWorkspace email={user.email} />;
}
