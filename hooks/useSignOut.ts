import { signOut } from "@/actions/auth.action";
import ROUTES from "@/constants/ROUTES";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export const useSignOut = () => {
	const router = useRouter();

	return async () => {
		const result = await signOut().catch(() => null);
		if (result?.ok) router.replace(ROUTES.LOGIN);
		else toast.error("Could not log out. Try again.");
	};
};
