import { Pressable, View } from "react-native";
import { formatNumber } from "../lib/format";
import { useTheme } from "../lib/theme";
import { Text } from "./ui";

/** items: [{ name, value, note }], highest first */
export function RankedList({ items, selected, onSelect }) {
  const { colors } = useTheme();
  if (!items.length) return <Text tone="text3" style={{ paddingVertical: 24, textAlign: "center" }}>Nothing to compare yet</Text>;

  const highest = items[0].value;
  return (
    <View style={{ marginHorizontal: -12 }}>
      {items.map(({ name, value, note }) => {
        const isOn = name === selected;
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn }}
            accessibilityLabel={`${name}, ${formatNumber(value)} rupees${note ? `, ${note}` : ""}`}
            onPress={() => onSelect(name)}
            style={({ pressed }) => ({ gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: isOn || pressed ? colors.raised : "transparent" })}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
              <View style={{ flex: 1 }}>
                <Text medium={isOn} numberOfLines={1}>{name}</Text>
                {note ? <Text size={13} tone="text3">{note}</Text> : null}
              </View>
              <Text medium={isOn}>{formatNumber(value)}</Text>
            </View>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: isOn ? colors.lineStrong : colors.raised }}>
              <View style={{ width: `${(value / highest) * 100}%`, height: 4, borderRadius: 2, backgroundColor: isOn ? colors.accent : colors.bar }} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
