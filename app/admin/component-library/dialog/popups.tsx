"use client";

import { useState } from "react";
import { Copy, Eye, Info, LogOut, Settings, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import UserAvatar from "@/components/avatar/UserAvatar";
import BottomSheet from "@/components/bottom-sheet/BottomSheet";
import { Button } from "@/components/buttons/CustomButtons";
import PinGate from "@/components/dialog/PinGate";
import { Input } from "@/components/inputs/CustomInput";
import KeyValueList from "@/components/key-value/KeyValueList";
import Menu from "@/components/menu/Menu";
import Popover from "@/components/popover/Popover";
import SidePanel from "@/components/side-panel/SidePanel";
import Status from "@/components/status/Status";

const PIN = "123456";

export const SidePanelExamples = () => {
	const [open, setOpen] = useState<"view" | "edit" | null>(null);
	const [city, setCity] = useState("Pune");
	const [draft, setDraft] = useState(city);
	const close = () => setOpen(null);

	return (
		<>
			<Button variant="secondary" onClick={() => setOpen("view")}>
				Quick view
			</Button>
			<Button
				variant="secondary"
				onClick={() => {
					setDraft(city);
					setOpen("edit");
				}}
			>
				Edit
			</Button>
			<SidePanel
				open={open === "view"}
				onOpenChange={close}
				title="MH-1042"
				status={<Status of="order" value="confirmed" />}
			>
				<KeyValueList
					groups={[
						[
							{ label: "Partner", value: "Sample Partner" },
							{ label: "City", value: city },
						],
					]}
				/>
			</SidePanel>
			<SidePanel
				open={open === "edit"}
				onOpenChange={close}
				title="Edit MH-1042"
				unsaved={draft !== city}
				footer={
					<>
						<Button variant="ghost" onClick={close}>
							Cancel
						</Button>
						<Button type="submit" form="edit-order">
							Save
						</Button>
					</>
				}
			>
				<form
					id="edit-order"
					onSubmit={(e) => {
						e.preventDefault();
						setCity(draft);
						close();
						toast.success("Saved");
					}}
				>
					<label className="grid gap-2">
						City
						<Input value={draft} onChange={(e) => setDraft(e.target.value)} />
					</label>
				</form>
			</SidePanel>
		</>
	);
};

export const BottomSheetExample = () => (
	<BottomSheet
		trigger={<Button variant="secondary">Requirement summary</Button>}
		title="Requirement summary"
		footer={
			<Button size="lg" fullWidth onClick={() => toast("Sent")}>
				Check stock
			</Button>
		}
	>
		<ul className="divide-y divide-line">
			{Array.from({ length: 20 }, (_, i) => (
				<li key={i} className="flex justify-between py-3">
					<span className="font-bold">EX-{1040 + i}</span>
					<span className="text-ink-2">{i + 1} sheets</span>
				</li>
			))}
		</ul>
	</BottomSheet>
);

export const MenuExamples = () => (
	<>
		<Menu
			align="start"
			trigger={<Button variant="secondary">Row actions</Button>}
			items={[
				{ label: "View", icon: <Eye />, hint: "V", onSelect: () => toast("View") },
				{
					label: "Copy number",
					icon: <Copy />,
					hint: "⌘C",
					onSelect: () => toast("Copied"),
				},
				{
					label: "Delete",
					icon: <Trash2 />,
					hint: "⌫",
					danger: true,
					onSelect: () => toast("Deleted"),
				},
			]}
		/>
		<Menu
			align="start"
			trigger={
				<Button variant="ghost">
					<UserAvatar name="Sample Partner" showName />
				</Button>
			}
			items={[
				{ label: "Profile", icon: <User />, onSelect: () => toast("Profile") },
				{ label: "Settings", icon: <Settings />, onSelect: () => toast("Settings") },
				{ label: "Sign out", icon: <LogOut />, onSelect: () => toast("Signed out") },
			]}
		/>
	</>
);

export const PopoverExample = () => (
	<Popover
		aria-label="About MRP"
		trigger={
			<Button variant="secondary">
				<Info aria-hidden="true" />
				Quick info
			</Button>
		}
	>
		<p className="font-semibold">MRP</p>
		<p className="text-ink-2">
			The highest price a customer can be charged, with GST included.
		</p>
	</Popover>
);

export const PinGateExample = () => {
	const [open, setOpen] = useState(false);
	const [tries, setTries] = useState(3);

	return (
		<>
			<Button variant="secondary" onClick={() => setOpen(true)}>
				Show earnings
			</Button>
			<PinGate
				open={open}
				onOpenChange={setOpen}
				description="Make sure your customer can’t see the screen."
				onVerify={async (pin) => {
					await new Promise((resolve) => setTimeout(resolve, 500));
					if (tries > 0 && pin === PIN) {
						setTries(3);
						return { ok: true };
					}
					const triesLeft = Math.max(0, tries - 1);
					setTries(triesLeft);
					return { ok: false, triesLeft };
				}}
				onUnlock={() => toast.success("Unlocked")}
				onForgot={() => {
					setTries(3);
					toast("Open the PIN reset page");
				}}
			/>
		</>
	);
};
