import z from "zod";
import { validate_big_int } from "./general";
import { APP_ROLES } from "@/constants/constants";


export const InsertSessionSchema = z.object({
    user_id : validate_big_int(),
    user_type : z.enum(APP_ROLES),
    auth_state : z.enum(["otp" , "complete"], {error : "Invalid Auth State"}),
    expiry_time : z.number({error : "Invalid Expiry"}).int({error : "Invalid Expiry"}).min(1, {error : "Invalid Expiry"})
})

export type TypeInsertSessionSchema = z.infer<typeof InsertSessionSchema>;