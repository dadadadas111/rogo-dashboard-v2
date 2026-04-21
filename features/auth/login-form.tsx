"use client";

import { z } from "zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { login } from "@/lib/api/auth";
import { Field, Notice, Panel, PrimaryButton, TextInput } from "@/features/shared/ui";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login(values);
      toast.success("Signed in successfully.");
      router.push("/");
      router.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed.";
      toast.error(message);
    }
  });

  return (
    <Panel
      title="Partner dashboard login"
      description="Sign in with a partner dashboard account to verify the staging APIs end to end."
      className="mx-auto w-full max-w-md"
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        <Field label="Email" error={errors.email?.message}>
          <TextInput placeholder="you@partner.com" invalid={Boolean(errors.email)} {...register("email")} />
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <TextInput type="password" invalid={Boolean(errors.password)} {...register("password")} />
        </Field>

        <Notice tone="warn">
          Tokens are stored in httpOnly cookies. If the upstream API returns 401, the dashboard will retry once using the refresh token and then send you back here.
        </Notice>

        <PrimaryButton type="submit" loading={isSubmitting} className="w-full">
          Sign in
        </PrimaryButton>
      </form>
    </Panel>
  );
}
