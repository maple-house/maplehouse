"use client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  LoginEmailValidationSchema,
  TypeLoginEmailValidationSchema,
} from "../../../validation/login";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { ArrowRight, EyeIcon, EyeOffIcon } from "lucide-react";
import { LoginEmailAction } from "@/actions/login";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { useRef, useState } from "react";
import Link from "next/link";
import { Turnstile, TurnstileInstance } from "@marsidev/react-turnstile";
import {
  CAPTCHA_CLIENT_DUMMY_KEY,
  CAPTCHA_CLIENT_KEY,
} from "@/constants/constants";

const EmailLoginForm = () => {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
    setValue,
  } = useForm({
    resolver: zodResolver(LoginEmailValidationSchema),
    defaultValues: {
      email: "",
      password: "",
      turnstileToken: "",
    },
  });

  const turnstileRef = useRef<TurnstileInstance>(null);

  const [visiblePassword, setVisiblePassword] = useState(false);

  async function submit(data: TypeLoginEmailValidationSchema) {
    const { error } = await LoginEmailAction(data);

    if (error) {
      toast.error(error, { position: "top-center" });
      turnstileRef.current?.reset();
      setValue("turnstileToken", "");
    } else {
      toast.success("OTP Sent", { position: "top-center" });
    }
  }

  return (
    <form
      className="flex items-center w-full justify-center"
      onSubmit={handleSubmit(submit)}
    >
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Login to your account</CardTitle>
          <CardDescription>
            Don't have an account yet ?{" "}
            <span className="text-blue-600 underline cursor-pointer">
              Sign Up.
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={control}
            name="email"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel htmlFor="email-login">Email</FieldLabel>
                <Input
                  aria-invalid={fieldState.error ? true : false}
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  id="email-login"
                  placeholder="youremail@example.com"
                  required
                />
                <FieldError>
                  {fieldState.error ? fieldState.error.message : ""}
                </FieldError>
              </Field>
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel htmlFor="password-login">Password</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="password-login"
                    type={visiblePassword ? "text" : "password"}
                    placeholder="Enter password"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                  />
                  <InputGroupAddon
                    align="inline-end"
                    className="cursor-pointer"
                    onClick={() => setVisiblePassword(!visiblePassword)}
                  >
                    {visiblePassword ? <EyeOffIcon /> : <EyeIcon />}
                  </InputGroupAddon>
                </InputGroup>
                <FieldError>
                  {fieldState.error ? fieldState.error.message : ""}
                </FieldError>
              </Field>
            )}
          />
        </CardContent>

        <Controller
          control={control}
          name="turnstileToken"
          render={({ fieldState, field }) => (
            <Field>
              <div className="w-full flex items-center justify-center">
                <Turnstile
                  siteKey={
                    process.env.NODE_ENV === "production"
                      ? CAPTCHA_CLIENT_KEY
                      : CAPTCHA_CLIENT_DUMMY_KEY
                  }
                  ref={turnstileRef}
                  onSuccess={(token) => field.onChange(token)}
                  onExpire={() => field.onChange("")}
                  onError={() => {
                    field.onChange("");
                    toast.error("Verification failed. Please try again.", {
                      position: "top-center",
                    });
                  }}
                  options={{
                    theme: "light",
                  }}
                />
              </div>
              <FieldError className="px-8">
                {fieldState.error ? fieldState.error.message : ""}
              </FieldError>
            </Field>
          )}
        />
        <Link
          href="/"
          className="flex items-center justify-end px-6 text-sm font-medium text-gray-500 underline"
        >
          Forgot Password ?
        </Link>
        <CardFooter className="flex-col gap-2">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            Login {isSubmitting ? <Spinner /> : <ArrowRight />}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
};

export default EmailLoginForm;
