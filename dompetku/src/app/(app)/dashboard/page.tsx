import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getFinanceData } from "@/actions/finance";
import DompetKu from "@/components/DompetKu";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const data = await getFinanceData();

  return (
    <DompetKu
      initialData={data}
      userName={session.user.name}
    />
  );
}
