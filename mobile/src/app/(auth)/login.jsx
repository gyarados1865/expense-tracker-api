import { router } from "expo-router";
import { useEffect, useState } from "react";
import { GoogleIcon } from "../../components/Icon";
import { SignInPage } from "../../components/SignInPage";
import { Button, Field, FormProblem, LinkText } from "../../components/ui";
import { ask, authClient } from "../../lib/auth-client";
import { API_URL } from "../../lib/config";
import rules from "../../lib/rules";
import { useForm } from "../../lib/use-form";

export default function Login() {
  const [hasGoogle, setHasGoogle] = useState(false);
  useEffect(() => {
    fetch(`${API_URL}/api/sign-in-options`)
      .then((response) => response.json())
      .then((options) => setHasGoogle(Boolean(options.google)))
      .catch(() => {}); // the button stays hidden
  }, []);

  const form = useForm({
    initial: { email: "", password: "" },
    checks: { email: rules.checkEmail, password: (value) => (value ? null : "Enter your password") },
    onSubmit: async ({ email, password }) => {
      const address = email.trim();
      try {
        await ask(authClient.signIn.email({ email: address, password }));
      } catch (error) {
        // The password was right but the address was never confirmed. The
        // server has just sent a new code for it.
        if (error.code !== "EMAIL_NOT_VERIFIED") throw error;
        router.push({ pathname: "/code", params: { email: address, type: "email-verification" } });
      }
    },
  });

  async function signInWithGoogle() {
    form.setProblem("");
    try {
      await ask(authClient.signIn.social({ provider: "google", callbackURL: "/" }));
    } catch (error) {
      form.setProblem(error.message);
    }
  }

  return (
    <SignInPage title="Sign in">
      {hasGoogle ? <Button label="Continue with Google" icon={<GoogleIcon />} onPress={signInWithGoogle} /> : null}
      <Field label="Email" inputMode="email" autoCapitalize="none" autoComplete="email" autoCorrect={false} {...form.bind("email")} />
      <Field label="Password" secret autoCapitalize="none" autoComplete="current-password" onSubmitEditing={() => form.submit()} {...form.bind("password")} />
      <FormProblem message={form.problem} />
      <Button kind="primary" label="Sign in" busy={form.busy} onPress={() => form.submit()} />
      <LinkText onPress={() => router.push({ pathname: "/code-login", params: { email: form.values.email.trim() } })}>Email me a code instead</LinkText>
      <LinkText onPress={() => router.push({ pathname: "/reset", params: { email: form.values.email.trim() } })}>Forgot password</LinkText>
      <LinkText onPress={() => router.push("/signup")}>Create an account</LinkText>
    </SignInPage>
  );
}
