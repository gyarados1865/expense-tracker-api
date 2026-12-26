import { Pressable, View } from "react-native";
import { formatNumber } from "../lib/format";
import { useTheme } from "../lib/theme";
import { Meter } from "./Stripes";
import { Dot, Text } from "./ui";

/** items: [{ name, value, note, color }], highest first */
export function RankedList({ items, selected, onSelect }) {
  const { colors } = useTheme();
  if (!items.length) return <Text tone="text3" style={{ paddingVertical: 24, textAlign: "center" }}>Nothing to compare yet</Text>;

  const highest = items[0].value;
  return (
    <View style={{ gap: 4, marginHorizontal: -12 }}>
      {items.map(({ name, value, note, color }) => {
        const isOn = name === selected;
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn }}
            accessibilityLabel={`${name}, ${formatNumber(value)} rupees${note ? `, ${note}` : ""}`}
            onPress={() => onSelect(name)}
            style={({ pressed }) => ({ gap: 8, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, borderRadius: 16, backgroundColor: isOn || pressed ? colors.raised : "transparent" })}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {color ? <Dot color={color} /> : null}
              <Text medium={isOn} numberOfLines={1} style={{ flex: 1 }}>{name}</Text>
              <Text medium={isOn}>{formatNumber(value)}</Text>
            </View>
            <Meter share={value / highest} />
            {note ? <Text size={13} tone="text3">{note}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
