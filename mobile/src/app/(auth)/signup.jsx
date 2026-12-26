import { router } from "expo-router";
import { GoogleButton } from "../../components/GoogleButton";
import { SignInPage } from "../../components/SignInPage";
import { Button, Field, FormProblem, LinkText, Text } from "../../components/ui";
import { ask, authClient } from "../../lib/auth-client";
import rules from "../../lib/rules";
import { useForm } from "../../lib/use-form";

export default function SignUp() {
  const form = useForm({
    initial: { name: "", email: "", password: "", repeat: "" },
    checks: {
      name: rules.checkName,
      email: rules.checkEmail,
      password: (value, all) => rules.checkNewPassword(value, all.email),
      repeat: (value, all) => rules.checkPasswordsMatch(all.password, value),
    },
    onSubmit: async ({ name, email, password }) => {
      const address = email.trim();
      await ask(authClient.signUp.email({ name: name.trim(), email: address, password }));
      router.push({ pathname: "/code", params: { email: address, type: "email-verification" } });
    },
  });

  // The headline speaks to them by name as it is typed.
  const typedName = form.values.name.trim().slice(0, 24);
  return (
    <SignInPage title="Create an account" headline={typedName ? `${typedName}, see where every rupee goes` : undefined}>
      <GoogleButton />
      <Field label="Name" autoComplete="name" {...form.bind("name")} />
      <Field label="Email" inputMode="email" autoCapitalize="none" autoComplete="email" autoCorrect={false} {...form.bind("email")} />
      <Field label="Password" secret autoCapitalize="none" autoComplete="new-password" hint={`At least ${rules.PASSWORD_MIN} characters, with a letter and a number`} {...form.bind("password")} />
      <Field label="Repeat password" secret autoCapitalize="none" autoComplete="new-password" onSubmitEditing={() => form.submit()} {...form.bind("repeat")} />
      <FormProblem message={form.problem} />
      <Button kind="primary" label="Create account" busy={form.busy} onPress={() => form.submit()} />
      <Text size={14} tone="text3">Admins can see your name, email and totals, never your entries</Text>
      <LinkText onPress={() => router.dismissTo("/login")}>Sign in instead</LinkText>
    </SignInPage>
  );
}
