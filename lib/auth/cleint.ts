import { headers } from "next/headers";
import { UAParser } from "ua-parser-js";
import { isIP } from "net";
import { DEV_FAKE_IP } from "@/constants/constants";
import { AppError } from "@/utils/error/AppError";

export async function getClientLocation() {

    if (process.env.NODE_ENV === "development") {
        return { country: "IN", region: "MH", city: "Pune", timezone: "Asia/Kolkata" };
    }

    const h = await headers();

    const decode = (v: string | null) => (v ? decodeURIComponent(v) : null);

   

    return {
        country: h.get("x-vercel-ip-country"),               // "IN"
        region: h.get("x-vercel-ip-country-region"),         // "MH"
        city: decode(h.get("x-vercel-ip-city")),             // URL-encoded by Vercel
        timezone: h.get("x-vercel-ip-timezone"),             // "Asia/Kolkata"
    };
}



export async function getClientDevice() {

    if (process.env.NODE_ENV === "development") {
        return { browser : "Chrome", os : "Windows 11", deviceType : "desktop"  };
    }

  const h = await headers();
  const ua = h.get("user-agent") ?? "";
  const r = new UAParser(ua).getResult();



  return {
    browser: r.browser.name ?? "Unknown browser",  // "Chrome"
    os: r.os.name ?? "Unknown OS",                 // "Windows"
    deviceType: r.device.type ?? "desktop",        // "mobile" | "tablet" | undefined
  };
}



export async function getClientIp(): Promise<string> {

    // Local development only: headers are often missing
    if (process.env.NODE_ENV === "development") {
        return DEV_FAKE_IP;
    }

    const h = await headers();

    // On Vercel these are set by the platform, so the client can't spoof them
    const candidate =
        h.get("x-real-ip") ??
        h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        null;

    if (candidate && isIP(candidate)) return candidate;

    // Production with no usable IP: refuse rather than share one bucket
    throw new AppError("Invalid Request",true);
}