"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Image from "next/image";
import { useDropzone } from "react-dropzone";
import { FileText, RotateCw, Upload, X } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const MB = 1024 * 1024;
const sizeText = (bytes: number) =>
	bytes < MB ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / MB).toFixed(1)} MB`;

const FileUpload = ({
	id,
	ref,
	value,
	onChange,
	onBlur,
	onUpload,
	onBusyChange,
	accept,
	maxMb,
	maxFiles = 1,
	tone,
	disabled,
	className,
	"aria-describedby": describedBy,
}: FileUploadProps) => {
	const [rows, setRows] = useState<UploadRow[]>([]);
	const boxRef = useRef<HTMLDivElement>(null);
	const nextKey = useRef(0);
	const uploads = useRef(new Map<number, AbortController>());
	const previews = useRef(new Map<number, string>());

	const ids = useRef<string[]>([]);
	useEffect(() => {
		ids.current = value ?? [];
	}, [value]);

	const saved = value ?? [];
	const shown = rows.filter((row) => row.status !== "done" || saved.includes(row.id ?? ""));
	const unknown = saved.filter((fileId) => !rows.some((row) => row.id === fileId));
	const uploading = rows.filter((row) => row.status === "uploading").length;
	const room = maxFiles - saved.length - uploading;
	const busy = uploading > 0;

	const tellBusy = useEffectEvent((now: boolean) => onBusyChange?.(now));
	useEffect(() => tellBusy(busy), [busy]);

	useEffect(() => {
		const running = uploads.current;
		const urls = previews.current;
		return () => {
			running.forEach((upload) => upload.abort());
			urls.forEach((url) => URL.revokeObjectURL(url));
		};
	}, []);

	const patch = (key: number, change: Partial<UploadRow>) =>
		setRows((all) => all.map((row) => (row.key === key ? { ...row, ...change } : row)));

	const start = async (key: number, file: File) => {
		const upload = new AbortController();
		uploads.current.set(key, upload);
		patch(key, { status: "uploading", progress: 0 });
		try {
			const fileId = await onUpload(file, {
				signal: upload.signal,
				onProgress: (progress) => patch(key, { progress }),
			});
			if (upload.signal.aborted) return;
			patch(key, { status: "done", id: fileId });
			ids.current = [...ids.current, fileId];
			onChange?.(ids.current);
		} catch {
			if (upload.signal.aborted) return;
			patch(key, { status: "failed", message: "Upload failed. Try again." });
		}
	};

	const removeId = (fileId: string) => {
		boxRef.current?.focus();
		ids.current = ids.current.filter((other) => other !== fileId);
		onChange?.(ids.current);
	};

	const remove = (row: UploadRow) => {
		uploads.current.get(row.key)?.abort();
		URL.revokeObjectURL(previews.current.get(row.key) ?? "");
		previews.current.delete(row.key);
		setRows((all) => all.filter((other) => other.key !== row.key));
		if (row.id) removeId(row.id);
		else boxRef.current?.focus();
	};

	const retry = (row: UploadRow) => {
		boxRef.current?.focus();
		start(row.key, row.file);
	};

	const types = Object.values(accept).flat();
	const typeText = types.map((type) => type.slice(1).toUpperCase()).join(", ");
	const limitText = maxFiles === 1 ? "Only 1 file allowed." : `Only ${maxFiles} files allowed.`;
	const reasons: Record<string, string> = {
		"file-invalid-type": `Use ${typeText}.`,
		"file-too-large": `Larger than ${maxMb} MB.`,
		"file-too-small": "This file is empty.",
		"too-many-files": limitText,
	};

	const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
		accept,
		minSize: 1,
		maxSize: maxMb * MB,
		multiple: maxFiles > 1,
		noClick: true,
		noKeyboard: true,
		onDrop: (accepted, rejected) => {
			if (disabled) return;
			const newRow = (file: File, message?: string): UploadRow => {
				const key = nextKey.current++;
				if (!message && file.type.startsWith("image/")) {
					previews.current.set(key, URL.createObjectURL(file));
				}
				return {
					key,
					file,
					preview: previews.current.get(key),
					status: message ? "rejected" : "uploading",
					progress: 0,
					message,
				};
			};
			const good = accepted.slice(0, Math.max(room, 0)).map((file) => newRow(file));
			const bad = [
				...accepted.slice(Math.max(room, 0)).map((file) => newRow(file, limitText)),
				...rejected.map(({ file, errors }) =>
					newRow(file, reasons[errors[0].code] ?? "This file cannot be used."),
				),
			];
			boxRef.current?.focus();
			setRows((all) => [...all.filter((row) => row.status !== "rejected"), ...good, ...bad]);
			good.forEach((row) => start(row.key, row.file));
		},
	});

	return (
		<div {...getRootProps()}>
			<div
				ref={boxRef}
				role="group"
				tabIndex={-1}
				aria-labelledby={id && `${id}-label`}
				className={cn("grid gap-2 outline-none", className)}
				onBlur={(e) => {
					// The file window also takes focus away, but the field is still in use.
					const next = e.relatedTarget ?? document.activeElement;
					if (!busy && !e.currentTarget.contains(next)) onBlur?.();
				}}
			>
				<input {...getInputProps()} />
				{room > 0 && (
					<button
						ref={ref}
						type="button"
						id={id}
						onClick={open}
						disabled={disabled}
						aria-labelledby={id && `${id}-label ${id}-text`}
						aria-describedby={describedBy}
						className={cn(
							"grid cursor-pointer justify-items-center gap-1 rounded-chip border border-dashed border-line-strong bg-board px-4 py-6 text-center transition-colors duration-150 outline-none hover:bg-sunk focus-visible:border-info disabled:cursor-not-allowed disabled:opacity-50",
							tone === "bad" && "border-bad",
							isDragActive && "border-info bg-info-soft",
						)}
					>
						<Upload aria-hidden="true" className="mb-1 size-5 text-ink-3" />
						<span id={id && `${id}-text`} className="grid gap-0.5">
							<span className="text-body text-ink">
								{isDragActive ?
									"Drop to upload"
								:	<>
										<span className="font-medium">
											Choose {maxFiles > 1 ? "files" : "a file"}
										</span>{" "}
										or drop {maxFiles > 1 ? "them" : "it"} here
									</>
								}
							</span>
							<span className="text-meta text-ink-3">
								{typeText} · up to {maxMb} MB
								{maxFiles > 1 && ` each · ${maxFiles} files at most`}
							</span>
						</span>
					</button>
				)}
				<p role="status" className="sr-only">
					{busy ?
						"Uploading"
					: saved.length > 0 ?
						"Upload finished"
					:	""}
				</p>
				{shown.length + unknown.length > 0 && (
					<ul className="grid gap-2">
						{unknown.map((fileId) => (
							<FileRow
								key={fileId}
								name="Uploaded file"
								disabled={disabled}
								onRemove={() => removeId(fileId)}
							/>
						))}
						{shown.map((row) => (
							<FileRow
								key={row.key}
								name={row.file.name}
								size={sizeText(row.file.size)}
								row={row}
								disabled={disabled}
								onRetry={
									row.status === "failed" && room > 0 ?
										() => retry(row)
									:	undefined
								}
								onRemove={() => remove(row)}
							/>
						))}
					</ul>
				)}
			</div>
		</div>
	);
};

const FileRow = ({ name, size, row, disabled, onRetry, onRemove }: FileRowProps) => {
	const wrong = row?.status === "failed" || row?.status === "rejected";

	return (
		<li
			className={cn(
				"flex items-center gap-3 rounded-chip border border-line-strong bg-board p-2",
				wrong && "border-bad",
			)}
		>
			<span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-control bg-sunk text-ink-3">
				{row?.preview ?
					<Image
						unoptimized
						src={row.preview}
						alt=""
						width={40}
						height={40}
						className="size-full object-cover"
					/>
				:	<FileText aria-hidden="true" className="size-5" />}
			</span>
			<span className="grid min-w-0 flex-1 gap-0.5">
				<span className="truncate text-body text-ink" title={name}>
					{name}
				</span>
				{wrong ?
					<span role="alert" className="text-meta text-bad">
						{row.message}
					</span>
				:	<span className="text-meta text-ink-3 tabular-nums">
						{size}
						{row?.status === "uploading" && ` · ${Math.round(row.progress)}%`}
					</span>
				}
				{row?.status === "uploading" && (
					<Progress
						value={row.progress}
						aria-valuenow={Math.round(row.progress)}
						aria-label={`Uploading ${name}`}
						className="mt-1 [--primary:var(--ink)]"
					/>
				)}
			</span>
			{onRetry && (
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={`Retry ${name}`}
					disabled={disabled}
					onClick={onRetry}
				>
					<RotateCw aria-hidden="true" />
				</Button>
			)}
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label={`Remove ${name}`}
				disabled={disabled}
				onClick={onRemove}
			>
				<X aria-hidden="true" />
			</Button>
		</li>
	);
};

export { FileUpload };
