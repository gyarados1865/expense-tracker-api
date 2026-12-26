import { router, useLocalSearchParams } from "expo-router";
import { ResendCode } from "../../components/ResendCode";
import { SignInPage } from "../../components/SignInPage";
import { Button, Field, FormProblem, LinkText } from "../../components/ui";
import { ask, authClient } from "../../lib/auth-client";
import rules from "../../lib/rules";
import { useForm } from "../../lib/use-form";

export default function Code() {
  const { email, type } = useLocalSearchParams(); // type is "sign-in" or "email-verification"
  const form = useForm({
    initial: { otp: "" },
    checks: { otp: rules.checkCode },
    // A right code starts the session, and the app then opens the book by itself.
    onSubmit: ({ otp }) => ask(type === "sign-in"
      ? authClient.signIn.emailOtp({ email, otp })
      : authClient.emailOtp.verifyEmail({ email, otp })),
  });

  function typeCode(text) {
    const next = form.change("otp", text.replace(/\D/g, "").slice(0, rules.CODE_LENGTH));
    if (next.otp.length === rules.CODE_LENGTH) form.submit(next);
  }

  return (
    <SignInPage picture="envelope" title="Enter your code" intro={`We sent it to ${email}. It works for 5 minutes`}>
      <Field
        label="6-digit code" inputMode="numeric" autoComplete="one-time-code" autoFocus
        style={{ fontSize: 24, letterSpacing: 10 }} {...form.bind("otp")} onChangeText={typeCode}
      />
      <FormProblem message={form.problem} />
      <Button kind="primary" label="Continue" busy={form.busy} onPress={() => form.submit()} />
      <ResendCode send={() => ask(authClient.emailOtp.sendVerificationOtp({ email, type }))} onProblem={form.setProblem} />
      <LinkText onPress={() => router.back()}>Use a different email</LinkText>
    </SignInPage>
  );
}
