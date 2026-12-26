import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { Button, Card, Field, FormProblem, Page, Segmented, Text } from "../../../components/ui";
import { apiRequest } from "../../../lib/api";
import { ask, authClient } from "../../../lib/auth-client";
import { API_URL } from "../../../lib/config";
import rules from "../../../lib/rules";
import { useTheme } from "../../../lib/theme";
import { useForm } from "../../../lib/use-form";

export default function Account() {
  const { choice, choose } = useTheme();
  const { data: session } = authClient.useSession();
  const [isAdmin, setAdmin] = useState(false);
  const [isSigningOut, setSigningOut] = useState(false);

  useEffect(() => {
    apiRequest("GET", "/me").then((me) => setAdmin(me.role === "admin")).catch(() => {});
  }, []);

  if (!session) return null; // for the moment between signing out and leaving
  return (
    <Page>
      <Text size={28} medium accessibilityRole="header">Account</Text>
      <Card style={{ gap: 16 }}>
        <Text tone="text2">{session.user.email}</Text>
        <NameForm name={session.user.name} />
      </Card>
      <Card style={{ gap: 12 }}>
        <Text size={16} medium>Theme</Text>
        <Segmented label="Theme" value={choice} onChange={choose} options={[["system", "Phone's"], ["light", "Light"], ["dark", "Dark"]]} />
      </Card>
      {isAdmin ? (
        <Card style={{ gap: 12 }}>
          <Text size={16} medium>Admin</Text>
          <Text tone="text2">Users and their totals are managed on the website</Text>
          <Button label="Open the admin pages" onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/admin`)} />
        </Card>
      ) : null}
      <Text size={13} tone="text3">Only you can read your entries. Admins see your name, email, number of entries and total.</Text>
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
      {isSaved ? <Text size={13} tone="text3" accessibilityLiveRegion="polite">Name saved</Text> : null}
    </>
  );
}
