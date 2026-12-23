import ExpenseWorkspace from "../../components/ExpenseWorkspace";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Transactions() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <ExpenseWorkspace email={user.email} initialView="transactions" />;
}
