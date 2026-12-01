import { VerifyRole } from "@/actions/auth";
import Logo from "@/app/components/Logo";
import LogoutButton from "@/app/components/LogoutButton";
import { db } from "@/lib/drizzle/config";
import { UserTable } from "@/lib/drizzle/schema";
import { eq } from "drizzle-orm";

async function ClientPage() {
  const { user_id } = await VerifyRole("client");

  const data = await db
    .select()
    .from(UserTable)
    .where(eq(UserTable.id, user_id));

  const user = data[0];

  return (
    <div className="w-screen h-screen flex items-center justify-center flex-col bg-main">
      <Logo classname="w-50 h-auto" />
      <p className="text-accent font-bold text-3xl font-aelo mt-5 tracking-widest">
        MAPLE HOUSE
      </p>
      <p className="text-lg tracking-widest text-accent font-aelo">
        Interior and Decor Studio
      </p>
      <p className="mt-10 font-medium text-accent text-xl tracking-wide">
        {`Welcome ${user.first_name} ${user.last_name}`}
      </p>
      <p className="font-medium text-accent tracking-wide">{user.role}</p>
      <LogoutButton />
    </div>
  );
}

export default ClientPage;
