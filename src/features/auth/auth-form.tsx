"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { signIn, signUp, type AuthActionResult } from "./actions";

type AuthFormProps = {
  mode: "login" | "signup";
  returnTo?: string;
};

export function AuthForm({ mode, returnTo }: AuthFormProps) {
  const [result, setResult] = useState<AuthActionResult | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, startTransition] = useTransition();
  const isLogin = mode === "login";

  function submit(formData: FormData) {
    startTransition(async () => {
      const nextResult = isLogin ? await signIn(formData) : await signUp(formData);
      setResult(nextResult);
      setEmail(nextResult.values.email);
      setPassword("");
    });
  }

  return (
    <form action={submit} className="grid gap-5" noValidate>
      {isLogin && returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      {result?.formError ? (
        <p
          role="alert"
          className="rounded-[var(--radius-control)] bg-[color-mix(in_srgb,var(--danger)_10%,white)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {result.formError}
        </p>
      ) : null}

      <Input
        label="邮箱"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={result?.fieldErrors.email?.[0]}
        required
      />
      <Input
        label="密码"
        name="password"
        type="password"
        autoComplete={isLogin ? "current-password" : "new-password"}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        description={isLogin ? undefined : "至少 6 个字符"}
        error={result?.fieldErrors.password?.[0]}
        required
      />

      <Button type="submit" size="lg" loading={isPending}>
        {isLogin ? "登录" : "创建账号"}
      </Button>

      <p className="text-center text-sm text-[var(--text-secondary)]">
        {isLogin ? "还没有账号？" : "已经有账号？"}{" "}
        <Link
          href={isLogin ? "/signup" : "/login"}
          className="font-semibold text-[var(--brand-primary)] underline-offset-4 hover:underline"
        >
          {isLogin ? "注册" : "登录"}
        </Link>
      </p>
    </form>
  );
}
