"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Logo } from "@/components/ui/Logo";
import { api } from "@/features/shared/api";
import styles from "./Staff.module.css";

export function LoginForm({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const fail = (message: string) => {
    setError(message);
    form.current?.querySelector("input")?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    if (!password) return fail("Enter the staff password.");
    setSending(true);
    const result = await api<{ ok: true }>("/api/staff/login", { method: "POST", body: { password } });
    setSending(false);
    if (result.ok) onLoggedIn();
    else fail(result.message);
  };

  return (
    <form ref={form} className={styles.login} method="post" onSubmit={submit} noValidate>
      <Logo size={96} />
      <h1>Staff login</h1>
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        enterKeyHint="go"
        required
        value={password}
        error={error}
        onChange={(event) => {
          setPassword(event.target.value);
          setError(undefined);
        }}
      />
      <Button type="submit" variant="primary" size="lg" full loading={sending}>
        Log in
      </Button>
    </form>
  );
}
