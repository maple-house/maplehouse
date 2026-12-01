import { hash, verify } from "argon2";
import { MEMORY_COST, TIME_COST, PARALLELISM } from "@/constants/constants";
import { redis } from "../redis/config";
import { AppError } from "@/utils/error/AppError";
import {PASSWORD_FREE_ATTEMPTS,PASSWORD_LOCK_SEC,PASSWORD_MAX_ATTEMPTS,PASSWORD_PREFIX,PASSWORD_STEP_MS,PASSWORD_WINDOW_SEC} from "@/constants/constants"
import { after } from "next/server";
import { lockdown_mail } from "../mail/lockdown_mail";

const pepperEnv = process.env.PASSWORD_PEPPER;
if (!pepperEnv) throw new AppError("Password pepper is not set", false);
const PASSWORD_PEPPER = Buffer.from(pepperEnv, "base64");



export async function hashPassword(password: string) {
  return hash(password, {
    memoryCost: MEMORY_COST,
    timeCost: TIME_COST,
    parallelism: PARALLELISM,
    secret: PASSWORD_PEPPER,
  });
}

export async function verifyPassword(
  ip: string,
  name : string,
  email: string,
  location : string,
  device : string,
  storedHash: string,
  password: string
) {
  const key = `${PASSWORD_PREFIX}${email.trim().toLowerCase()}:${ip}`;
  const now = Date.now();

  const meta = await redis.hgetall(key);
  const attempts = Number(meta.attempts ?? 0);
  const nextAt = Number(meta.next_attempt_timestamp ?? 0);

  // Locked. Don't touch the TTL here, so the lock ends 24h after it started.
  if (attempts >= PASSWORD_MAX_ATTEMPTS) {

    after(async () => {
        try {

          //Log a lockdown
          console.warn(`Lockdown Detected : ${email} : ${name} : ${ip} : ${location} : ${device}`);

          //Send Lockdown Mail
          await lockdown_mail(email,name,new Date(),location,device,ip)
        } catch (error : any) {
          console.error(`verifyPassword : ${error.message}`);
        }
      });

    throw new AppError("Too many attempts. Try again later.", true);
  }

  if (now < nextAt) {
    const mins = Math.ceil((nextAt - now) / 60_000);
    throw new AppError(`Too many attempts. Try again in ${mins} minute(s).`, true);
  }

  const ok = await verify(storedHash, password, { secret: PASSWORD_PEPPER });

  if (ok) {
    await redis.del(key);
    return
  }

  const failures = attempts + 1;
  const delay = failures > PASSWORD_FREE_ATTEMPTS ? (failures - PASSWORD_FREE_ATTEMPTS) * PASSWORD_STEP_MS : 0;

  await redis
    .multi()
    .hincrby(key, "attempts", 1)
    .hset(key, "next_attempt_timestamp", now + delay)
    .expire(key, failures >= PASSWORD_MAX_ATTEMPTS ? PASSWORD_LOCK_SEC : PASSWORD_WINDOW_SEC)
    .exec();

  if (failures >= PASSWORD_MAX_ATTEMPTS) {
    throw new AppError("Too many failed attempts. Try again in 24 hours.", true);
  }

  throw new AppError("Invalid Password",true) 
  
}