"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

type Layout = { pins: string[]; hidden: string[]; widths: Record<string, number> };

const never = () => () => {};

const load = (key: string) => {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
};

const parse = (raw: string | null): Partial<Layout> => {
	try {
		const { pins, hidden, widths } = JSON.parse(raw ?? "{}");
		return {
			pins: Array.isArray(pins) ? pins : undefined,
			hidden: Array.isArray(hidden) ? hidden : undefined,
			widths: widths && typeof widths === "object" ? widths : undefined,
		};
	} catch {
		return {};
	}
};

const toggle = (list: string[], id: string) =>
	list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

export const useColumnLayout = <T extends TableRecord>(
	id: string | undefined,
	columns: TableColumn<T>[],
) => {
	const key = `table:${id}`;
	const stored = useSyncExternalStore(
		never,
		() => (id ? load(key) : null),
		() => null,
	);
	const [changed, setChanged] = useState<string | null>(null);
	const raw = changed ?? stored;

	const layout = useMemo(() => {
		const saved = parse(raw);
		const known = (ids: string[]) => ids.filter((id) => columns.some((c) => c.id === id));
		return {
			pins: known(saved.pins ?? columns.filter((c) => c.pinned).map((c) => c.id)),
			hidden: known(saved.hidden ?? columns.filter((c) => c.hidden).map((c) => c.id)),
			widths: saved.widths ?? {},
		};
	}, [raw, columns]);

	const visible = useMemo(() => {
		const shown = columns.filter((c) => !layout.hidden.includes(c.id));
		return [
			...layout.pins.flatMap((id) => shown.filter((c) => c.id === id)),
			...shown.filter((c) => !layout.pins.includes(c.id)),
		];
	}, [columns, layout]);

	const save = (next: Partial<Layout>) => {
		const text = JSON.stringify({ ...layout, ...next });
		setChanged(text);
		if (!id) return;
		try {
			localStorage.setItem(key, text);
		} catch {}
	};

	return {
		...layout,
		visible,
		togglePin: (columnId: string) => save({ pins: toggle(layout.pins, columnId) }),
		toggleHidden: (columnId: string) => save({ hidden: toggle(layout.hidden, columnId) }),
		setWidth: (columnId: string, width: number | undefined) => {
			const widths = { ...layout.widths };
			if (width) widths[columnId] = width;
			else delete widths[columnId];
			save({ widths });
		},
		reset: () => {
			setChanged("{}");
			if (id)
				try {
					localStorage.removeItem(key);
				} catch {}
		},
	};
};
