import { useState } from "react";
import { View } from "react-native";
import { Rise } from "../../../components/Rise";
import { Initial } from "../../../components/TopBar";
import { Button, Card, Field, FormProblem, LimeCard, Page, Picture, Segmented, Text, Title } from "../../../components/ui";
import { ask, authClient } from "../../../lib/auth-client";
import rules from "../../../lib/rules";
import { INK, LIME, useTheme } from "../../../lib/theme";
import { useForm } from "../../../lib/use-form";

export default function Account() {
  const { choice, choose } = useTheme();
  const { data: session } = authClient.useSession();
  const [isSigningOut, setSigningOut] = useState(false);

  if (!session) return null; // for the moment between signing out and leaving
  const { name, email } = session.user;
  return (
    <Page hasDock>
      <Title>Account</Title>
      <Rise>
        <LimeCard style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Initial name={name || email} size={68} back={INK} color={LIME} />
          <View style={{ flex: 1 }}>
            {name ? <Text light size={28} numberOfLines={2}>{name}</Text> : null}
            <Text tone="text2">{email}</Text>
          </View>
        </LimeCard>
      </Rise>
      <Rise index={1}>
        <Card style={{ gap: 16 }}><NameForm name={name} /></Card>
      </Rise>
      <Rise index={2}>
        <Card style={{ gap: 12 }}>
          <Text size={18} medium accessibilityRole="header">Theme</Text>
          <Segmented label="Theme" value={choice} onChange={choose} options={[["system", "Phone's"], ["light", "Light"], ["dark", "Dark"]]} />
        </Card>
      </Rise>
      <Rise index={3}>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 20 }}>
          <Picture name="padlock" height={84} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text medium>Only you can read your entries</Text>
            <Text size={14} tone="text2">Admins see your name, email, number of entries and total.</Text>
          </View>
        </Card>
      </Rise>
      <Button
        label="Sign out" busy={isSigningOut}
        onPress={async () => {
          setSigningOut(true);
          await authClient.signOut().catch(() => {});
          setSigningOut(false);
        }}
      />
    </Page>
  );
}

function NameForm({ name }) {
  const [isSaved, setSaved] = useState(false);
  const form = useForm({
    initial: { name },
    checks: { name: rules.checkName },
    onSubmit: async (values) => {
      setSaved(false);
      await ask(authClient.updateUser({ name: values.name.trim() }));
      setSaved(true);
    },
  });
  return (
    <>
      <Field label="Name" autoComplete="name" {...form.bind("name")} />
      <FormProblem message={form.problem} />
      <Button label="Save name" busy={form.busy} onPress={() => form.submit()} />
      {isSaved ? <Text size={14} tone="text3" accessibilityLiveRegion="polite">Name saved</Text> : null}
    </>
  );
}
