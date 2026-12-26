import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { Initial } from "../../components/TopBar";
import { Button, Empty, Facts, FormProblem, IconButton, Page, Text } from "../../components/ui";
import { statusOf, useAdmin } from "../../lib/admin";
import { confirm } from "../../lib/confirm";
import { formatInstant, formatMoney, formatNumber } from "../../lib/format";
import { INK, LIME } from "../../lib/theme";

function noteFor(user, isMe) {
  if (isMe) return "Another admin has to change your role or block you";
  if (user.isOwner) return "The owner is always an admin and can't be blocked";
  return user.blocked ? "They can't sign in. Their entries are kept" : "Blocking signs them out everywhere and keeps their entries";
}

export default function ManageUser() {
  const { id } = useLocalSearchParams();
  const { me, users, error, load, change } = useAdmin();
  const [running, setRunning] = useState(null); // "role" or "blocked"
  const [problem, setProblem] = useState("");
  const user = users?.find((item) => item.id === id);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/admin"));

  useEffect(() => {
    if (!users) load();
  }, [users, load]);

  async function run(changes) {
    setProblem("");
    setRunning(Object.keys(changes)[0]);
    try {
      await change(id, changes);
    } catch (failure) {
      setProblem(failure.message);
    } finally {
      setRunning(null);
    }
  }

  const name = user ? user.name || user.email : "Account";
  const header = (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
      {user ? <Initial name={name} size={64} back={LIME} color={INK} /> : null}
      <Text size={24} accessibilityRole="header" numberOfLines={2} style={{ flex: 1 }}>{name}</Text>
      <IconButton name="close" label="Close" onPress={close} />
    </View>
  );
  if (!user) {
    return (
      <Page isForm top={Platform.OS !== "ios"}>
        {header}
        <Empty title={users ? "This account no longer exists" : error || "Loading the account"} />
      </Page>
    );
  }

  const isAdmin = user.role === "admin";
  const isMe = user.id === me?.id;
  const canChange = !isMe && !user.isOwner;
  const canChangeRole = canChange && user.confirmed && (isAdmin || !user.blocked);

  function changeRole() {
    if (isAdmin) return run({ role: "user" });
    return confirm({
      title: `Make ${name} an admin`,
      text: "They will see everyone's name, email and totals, and can block people.",
      action: "Make admin",
    }, () => run({ role: "admin" }));
  }

  function changeBlocked() {
    if (user.blocked) return run({ blocked: false });
    return confirm({
      title: `Block ${name}`,
      text: "This signs them out everywhere. Their entries are kept, and you can unblock them later.",
      action: "Block",
      destructive: true,
    }, () => run({ blocked: true }));
  }

  return (
    <Page isForm top={Platform.OS !== "ios"}>
      {header}
      <Facts
        items={[
          ["Email", user.email],
          ["Status", statusOf(user)],
          ["Joined", formatInstant(user.joinedAt)],
          ["Last active", user.lastActiveAt ? formatInstant(user.lastActiveAt) : "Never"],
          ["Entries", formatNumber(user.entries)],
          ["Total", formatMoney(user.total)],
        ]}
      />
      <Text size={14} tone="text3" accessibilityLiveRegion="polite">{noteFor(user, isMe)}</Text>
      <FormProblem message={problem} />
      {canChangeRole ? <Button label={isAdmin ? "Remove as admin" : "Make admin"} busy={running === "role"} disabled={Boolean(running)} onPress={changeRole} /> : null}
      {canChange ? <Button kind={user.blocked ? "plain" : "danger"} label={user.blocked ? "Unblock" : "Block"} busy={running === "blocked"} disabled={Boolean(running)} onPress={changeBlocked} /> : null}
    </Page>
  );
}
