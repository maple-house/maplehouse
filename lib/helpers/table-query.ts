type Params = Record<string, string | string[] | undefined>;

export const EMPTY_QUERY: TableQuery = { search: "", sort: null, page: 1, filters: {} };

export const readTableQuery = (params: Params): TableQuery => {
	const one = (key: string) => [params[key]].flat()[0] ?? "";
	const sort = one("sort");
	const page = Math.trunc(Number(one("page")));

	return {
		search: one("q"),
		sort: sort ? { id: sort.replace(/^-/, ""), desc: sort.startsWith("-") } : null,
		page: page >= 1 && page <= 1_000_000 ? page : 1,
		filters: Object.fromEntries(
			Object.entries(params)
				.filter(([key, value]) => key.startsWith("f.") && value?.length)
				.map(([key, value]) => [key.slice(2), [value ?? []].flat()]),
		),
	};
};

export const writeTableQuery = (current: string, query: TableQuery) => {
	const params = new URLSearchParams(current);
	for (const key of [...params.keys()])
		if (["q", "sort", "page"].includes(key) || key.startsWith("f.")) params.delete(key);

	if (query.search) params.set("q", query.search);
	if (query.sort) params.set("sort", `${query.sort.desc ? "-" : ""}${query.sort.id}`);
	if (query.page > 1) params.set("page", String(query.page));
	for (const [id, values] of Object.entries(query.filters))
		for (const value of values) params.append(`f.${id}`, value);

	return params.size ? `?${params}` : "";
};

// Range filters are one value, "from..to". Either end may be empty
export const readRange = (text = "") => {
	const [from, to = ""] = text.split("..");
	return { from, to };
};

const inRange = (value: unknown, text: string) => {
	if (value == null) return false;
	const { from, to } = readRange(text);
	if (typeof value !== "number") return (!from || String(value) >= from) && (!to || String(value) <= to);
	// Written so that an end that is not a number is ignored
	return !(from && value < Number(from)) && !(to && value > Number(to));
};

const words = new Intl.Collator("en-IN", { numeric: true, sensitivity: "base" });

const compare = (a: unknown, b: unknown) =>
	typeof a === "string" && typeof b === "string" ? words.compare(a, b)
	: (a as number) < (b as number) ? -1
	: (a as number) > (b as number) ? 1
	: 0;

export const applyTableQuery = <T>(
	rows: T[],
	{ search, sort, page, filters }: TableQuery,
	pageSize: number,
	columnIds: string[],
	read: (row: T, id: string) => unknown,
) => {
	const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
	const active = Object.entries(filters).filter(([, values]) => values.length > 0);

	const found = rows.filter((row) => {
		const kept = active.every(([id, values]) => {
			const value = read(row, id);
			return values.some((v) => (v.includes("..") ? inRange(value, v) : v === String(value)));
		});
		if (!kept) return false;
		if (terms.length === 0) return true;
		const text = columnIds
			.map((id) => read(row, id))
			.filter((value) => typeof value === "string")
			.join(" ")
			.toLowerCase();
		return terms.every((term) => text.includes(term));
	});

	if (sort)
		found.sort((rowA, rowB) => {
			const [a, b] = [read(rowA, sort.id), read(rowB, sort.id)];
			if (a == null || b == null) return Number(a == null) - Number(b == null);
			return sort.desc ? compare(b, a) : compare(a, b);
		});

	const last = Math.max(1, Math.ceil(found.length / pageSize));
	const start = (Math.min(page, last) - 1) * pageSize;
	return { rows: found.slice(start, start + pageSize), total: found.length };
};
