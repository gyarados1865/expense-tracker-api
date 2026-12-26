import { useEffect, useState } from "react";
import { View } from "react-native";
import { LinkText, Text } from "./ui";

const WAIT_SECONDS = 60;

/** Offers a new code once the last one has had time to arrive. */
export function ResendCode({ send, onProblem }) {
  const [seconds, setSeconds] = useState(WAIT_SECONDS);

  useEffect(() => {
    if (!seconds) return undefined;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function resend() {
    try {
      await send();
      onProblem("");
      setSeconds(WAIT_SECONDS);
    } catch (error) {
      onProblem(error.message);
    }
  }

  return (
    <View style={{ minHeight: 32, justifyContent: "center" }}>
      {seconds ? <Text tone="text3">You can send a new code in {seconds} s</Text> : <LinkText onPress={resend}>Send a new code</LinkText>}
    </View>
  );
}
