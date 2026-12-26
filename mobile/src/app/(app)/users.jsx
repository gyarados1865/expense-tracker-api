import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Initial } from "../../components/TopBar";
import { Button, Card, Choices, Empty, IconButton, PAGE_WIDTH, SearchField, Text, Title, useRefresh } from "../../components/ui";
import { statusOf, useAdmin } from "../../lib/admin";
import { countEntries, countOf, formatMoney, formatNumber } from "../../lib/format";
import { RADIUS, useTheme } from "../../lib/theme";

const FILTERS = {
  Everyone: () => true,
  Admins: (user) => user.role === "admin",
  Blocked: (user) => user.blocked,
  "Not confirmed": (user) => !user.confirmed,
};

function UserRow({ user, isMe, isFirst, isLast }) {
  const { colors } = useTheme();
  const status = statusOf(user);
  const name = user.name || user.email;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${status}, ${formatMoney(user.total)}, ${countEntries(user.entries)}`}
      accessibilityHint="Opens the account to manage it"
      onPress={() => router.push({ pathname: "/user", params: { id: user.id } })}
      style={({ pressed }) => ({
        flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12,
        backgroundColor: pressed ? colors.raised : colors.surface, borderTopWidth: isFirst ? 0 : 1, borderTopColor: colors.line,
        borderTopLeftRadius: isFirst ? RADIUS.card : 0, borderTopRightRadius: isFirst ? RADIUS.card : 0,
        borderBottomLeftRadius: isLast ? RADIUS.card : 0, borderBottomRightRadius: isLast ? RADIUS.card : 0,
      })}
    >
      <Initial name={name} size={40} back={colors.raised} color={colors.text} />
      <View style={{ flex: 1 }}>
        <Text medium numberOfLines={1}>{name}{isMe ? <Text tone="text3"> (you)</Text> : null}</Text>
        {user.name ? <Text size={14} tone="text2" numberOfLines={1}>{user.email}</Text> : null}
        {status === "User" ? null : <Text size={14} tone={user.blocked ? "danger" : "text3"}>{status}</Text>}
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text light size={20}>{formatNumber(user.total)}</Text>
        <Text size={14} tone="text3">{countEntries(user.entries)}</Text>
      </View>
    </Pressable>
  );
}

export default function Users() {
  const insets = useSafeAreaInsets();
  const { me, users, error, load } = useAdmin();
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("Everyone");
  const [refresh, refreshControl] = useRefresh(load);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const wanted = search.trim().toLowerCase();
  const visible = (users || []).filter((user) => FILTERS[show](user) && `${user.name} ${user.email}`.toLowerCase().includes(wanted));
  const everyone = countOf(users?.length || 0, "account", "accounts");

  let empty = <Empty picture="magnifier" title="Nobody matches" action={<Button small label="Show everyone" onPress={() => { setSearch(""); setShow("Everyone"); }} />} />;
  if (!users) empty = error ? <Empty title="Couldn't load the users" text={error} action={<Button small label="Try again" onPress={refresh} />} /> : <Empty title="Loading users" />;

  return (
    <FlatList
      data={visible}
      keyExtractor={(user) => user.id}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
      contentContainerStyle={{ width: "100%", maxWidth: PAGE_WIDTH, alignSelf: "center", padding: 16, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }}
      ListHeaderComponent={(
        <View style={{ gap: 16, paddingBottom: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <IconButton name="left" label="Back to the overview" onPress={() => router.dismissTo("/admin")} />
            <Title style={{ flex: 1 }}>Users</Title>
            {users ? <Text size={14} tone="text3">{visible.length === users.length ? everyone : `${visible.length} of ${everyone}`}</Text> : null}
          </View>
          <SearchField label="Search names and emails" value={search} onChange={setSearch} />
          <Choices isScrolling options={Object.keys(FILTERS)} value={show} onChange={setShow} />
          {error && users ? <Text tone="danger">{error}</Text> : null}
        </View>
      )}
      ListEmptyComponent={<Card style={{ padding: 0 }}>{empty}</Card>}
      renderItem={({ item, index }) => <UserRow user={item} isMe={item.id === me?.id} isFirst={index === 0} isLast={index === visible.length - 1} />}
      ListFooterComponent={<Text size={14} tone="text3" style={{ paddingTop: 16 }}>Totals only. Admins never see single entries.</Text>}
    />
  );
}
