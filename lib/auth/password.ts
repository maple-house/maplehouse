import { hash, verify } from "argon2";
import { MEMORY_COST, TIME_COST, PARALLELISM } from "@/constants/constants";
import { AppError } from "@/utils/error/AppError";



const pepperEnv = process.env.PASSWORD_PEPPER;
if (!pepperEnv) throw new AppError("Password pepper is not set", false);
const PASSWORD_PEPPER = Buffer.from(pepperEnv, "base64");

type PASSWORD_META = {
  attempts : string;
  next_attempt : string;
}


export async function hashPassword(password: string) {
  return hash(password, {
    memoryCost: MEMORY_COST,
    timeCost: TIME_COST,
    parallelism: PARALLELISM,
    secret: PASSWORD_PEPPER,
  });
}

export async function verifyPassword(
  storedHash: string,
  password: string
) {

    //Verify the password
    const result = await verify(storedHash,password,{secret : PASSWORD_PEPPER});

    return result
    
}