"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { Search, X } from "lucide-react";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/inputs/CustomInput";
import { cn } from "@/lib/utils";

const SearchBox = ({
	value,
	onChange,
	placeholder = "Search",
	shortcut,
	delay = 300,
	className,
}: SearchBoxProps) => {
	const inputRef = useRef<HTMLInputElement>(null);
	const [text, setText] = useState(value);
	const [sent, setSent] = useState(value);
	const [seen, setSeen] = useState(value);
	const mac = useSyncExternalStore(
		() => () => {},
		() => /Mac|iPhone|iPad/.test(navigator.userAgent),
		() => true,
	);

	if (value !== seen) {
		setSeen(value);
		if (value !== sent) {
			setSent(value);
			setText(value);
		}
	}

	const send = useEffectEvent((next: string) => {
		setSent(next);
		onChange(next);
	});

	useEffect(() => {
		if (text.trim() === sent) return;
		const timer = setTimeout(() => send(text.trim()), text ? delay : 0);
		return () => clearTimeout(timer);
	}, [text, sent, delay]);

	useEffect(() => {
		if (!shortcut) return;
		const focus = (e: KeyboardEvent) => {
			const typing = (e.target as HTMLElement).closest?.("input,textarea,[contenteditable]");
			const hit =
				shortcut === "k" ?
					(e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k"
				:	e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey;
			if (!hit || e.defaultPrevented) return;
			e.preventDefault();
			inputRef.current?.select();
		};
		document.addEventListener("keydown", focus);
		return () => document.removeEventListener("keydown", focus);
	}, [shortcut]);

	return (
		<InputGroup className={cn("group/search", className)}>
			<InputGroupAddon>
				<Search aria-hidden="true" />
			</InputGroupAddon>
			<InputGroupInput
				ref={inputRef}
				type="text"
				role="searchbox"
				enterKeyHint="search"
				autoComplete="off"
				aria-label={placeholder}
				placeholder={placeholder}
				value={text}
				onChange={(e) => setText(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === "Escape" && text) setText("");
				}}
			/>
			{text ?
				<InputGroupAddon align="inline-end">
					<InputGroupButton
						size="icon-xs"
						aria-label="Clear search"
						className="cursor-pointer"
						onClick={() => {
							setText("");
							inputRef.current?.focus();
						}}
					>
						<X aria-hidden="true" />
					</InputGroupButton>
				</InputGroupAddon>
			: shortcut ?
				<InputGroupAddon align="inline-end" className="max-tablet:hidden">
					<kbd className="rounded-md bg-sunk px-1.5 font-sans text-meta text-ink-3">
						{shortcut === "/" ?
							"/"
						: mac ?
							"⌘K"
						:	"Ctrl K"}
					</kbd>
				</InputGroupAddon>
			:	null}
		</InputGroup>
	);
};

export { SearchBox };
