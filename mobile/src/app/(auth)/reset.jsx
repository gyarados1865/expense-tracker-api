import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ResendCode } from "../../components/ResendCode";
import { SignInPage } from "../../components/SignInPage";
import { Button, Field, FormProblem, LinkText } from "../../components/ui";
import { ask, authClient } from "../../lib/auth-client";
import rules from "../../lib/rules";
import { useForm } from "../../lib/use-form";

export default function Reset() {
  const { email: startEmail = "" } = useLocalSearchParams();
  const [sentTo, setSentTo] = useState("");
  return sentTo
    ? <NewPassword email={sentTo} onBack={() => setSentTo("")} />
    : <AskForCode startEmail={startEmail} onSent={setSentTo} />;
}

function AskForCode({ startEmail, onSent }) {
  const form = useForm({
    initial: { email: startEmail },
    checks: { email: rules.checkEmail },
    onSubmit: async ({ email }) => {
      await ask(authClient.emailOtp.requestPasswordReset({ email: email.trim() }));
      onSent(email.trim());
    },
  });
  return (
    <SignInPage picture="padlock" title="Set a new password" intro="We email you a code to make sure it's you">
      <Field label="Email" inputMode="email" autoCapitalize="none" autoComplete="email" autoCorrect={false} onSubmitEditing={() => form.submit()} {...form.bind("email")} />
      <FormProblem message={form.problem} />
      <Button kind="primary" label="Send code" busy={form.busy} onPress={() => form.submit()} />
      <LinkText onPress={() => router.dismissTo("/login")}>Back to sign in</LinkText>
    </SignInPage>
  );
}

function NewPassword({ email, onBack }) {
  const form = useForm({
    initial: { otp: "", password: "", repeat: "" },
    checks: {
      otp: rules.checkCode,
      password: (value) => rules.checkNewPassword(value, email),
      repeat: (value, all) => rules.checkPasswordsMatch(all.password, value),
    },
    onSubmit: async ({ otp, password }) => {
      await ask(authClient.emailOtp.resetPassword({ email, otp: otp.trim(), password }));
      await ask(authClient.signIn.email({ email, password }));
    },
  });
  return (
    <SignInPage picture="padlock" title="Set a new password" intro={`If ${email} has an account, we sent it a code. It works for 5 minutes`}>
      <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={rules.CODE_LENGTH} {...form.bind("otp")} />
      <Field label="New password" secret autoCapitalize="none" autoComplete="new-password" hint={`At least ${rules.PASSWORD_MIN} characters, with a letter and a number`} {...form.bind("password")} />
      <Field label="Repeat password" secret autoCapitalize="none" autoComplete="new-password" onSubmitEditing={() => form.submit()} {...form.bind("repeat")} />
      <FormProblem message={form.problem} />
      <Button kind="primary" label="Save password" busy={form.busy} onPress={() => form.submit()} />
      <ResendCode send={() => ask(authClient.emailOtp.requestPasswordReset({ email }))} onProblem={form.setProblem} />
      <LinkText onPress={onBack}>Use a different email</LinkText>
    </SignInPage>
  );
}
