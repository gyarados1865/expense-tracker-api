import { router, useLocalSearchParams } from "expo-router";
import { SignInPage } from "../../components/SignInPage";
import { Button, Field, FormProblem, LinkText } from "../../components/ui";
import { ask, authClient } from "../../lib/auth-client";
import rules from "../../lib/rules";
import { useForm } from "../../lib/use-form";

export default function CodeLogin() {
  const { email: startEmail = "" } = useLocalSearchParams();
  const form = useForm({
    initial: { email: startEmail },
    checks: { email: rules.checkEmail },
    onSubmit: async ({ email }) => {
      const address = email.trim();
      await ask(authClient.emailOtp.sendVerificationOtp({ email: address, type: "sign-in" }));
      router.push({ pathname: "/code", params: { email: address, type: "sign-in" } });
    },
  });

  return (
    <SignInPage picture="envelope" title="Sign in with a code" intro="We email you a 6-digit code. If you're new, it also creates your account">
      <Field label="Email" inputMode="email" autoCapitalize="none" autoComplete="email" autoCorrect={false} onSubmitEditing={() => form.submit()} {...form.bind("email")} />
      <FormProblem message={form.problem} />
      <Button kind="primary" label="Send code" busy={form.busy} onPress={() => form.submit()} />
      <LinkText onPress={() => router.dismissTo("/login")}>Use a password instead</LinkText>
    </SignInPage>
  );
}
