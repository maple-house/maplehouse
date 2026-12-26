"use client";

import { useOptimistic, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { readTableQuery, writeTableQuery } from "@/lib/helpers/table-query";

export const useTableQuery = () => {
	const router = useRouter();
	const pathname = usePathname();
	const params = useSearchParams();
	const [pending, startTransition] = useTransition();
	const [query, setQuery] = useOptimistic(
		readTableQuery(
			Object.fromEntries([...new Set(params.keys())].map((key) => [key, params.getAll(key)])),
		),
	);

	const onQueryChange = (next: TableQuery) => {
		const url = pathname + writeTableQuery(params.toString(), next);
		const go = next.search === query.search ? router.push : router.replace;
		startTransition(() => {
			setQuery(next);
			go(url, { scroll: false });
		});
	};

	return { query, pending, onQueryChange };
};
