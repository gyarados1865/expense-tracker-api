import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ask, authClient } from "../lib/auth-client";
import { API_URL } from "../lib/config";
import { GoogleIcon } from "./Icon";
import { Button, FormProblem } from "./ui";

function refusalText(error) {
  if (!error) return "";
  if (/blocked/i.test(error)) return "This account has been blocked by an admin";
  return "Google sign-in didn't finish. Try again or use your email";
}

/** "Continue with Google", once the server says it is set up. */
export function GoogleButton() {
  const [isOffered, setOffered] = useState(false);
  const [isBusy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  // The server opens expensetracker://login?error=... when it didn't work out.
  const { error: refusal } = useLocalSearchParams();

  useEffect(() => {
    fetch(`${API_URL}/api/sign-in-options`)
      .then((response) => response.json())
      .then((options) => setOffered(Boolean(options.google)))
      .catch(() => {}); // the button stays hidden
  }, []);

  async function start() {
    setProblem("");
    if (refusal) router.setParams({ error: undefined });
    setBusy(true);
    try {
      await ask(authClient.signIn.social({ provider: "google", callbackURL: "/", errorCallbackURL: "/login" }));
    } catch (error) {
      setProblem(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (!isOffered) return null;
  return (
    <>
      <Button label="Continue with Google" icon={<GoogleIcon />} busy={isBusy} onPress={start} />
      <FormProblem message={problem || refusalText(refusal)} />
    </>
  );
}
