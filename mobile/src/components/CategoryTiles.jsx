import { router } from "expo-router";
import { memo } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { formatMoney } from "../lib/format";
import { categoryLook } from "../lib/rules";
import { GO, INK, useTheme } from "../lib/theme";
import { Icon } from "./Icon";
import { Round, Text } from "./ui";

const GAP = 12;

/** Shortcuts for adding to a category. items: [{ name, value }], the first one is green. */
export const CategoryTiles = memo(function CategoryTiles({ items, width }) {
  const { colors } = useTheme();
  // They share the width of a tablet, and run past the edge of a phone.
  const tileWidth = Math.max((width - GAP * (items.length - 1)) / items.length, width < 600 ? 152 : 0);
  return (
    <ScrollView
      horizontal showsHorizontalScrollIndicator={false} snapToInterval={tileWidth + GAP} decelerationRate="fast"
      style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: GAP, paddingHorizontal: 16 }}
    >
      {items.map(({ name, value }, index) => {
        const isTop = index === 0 && value > 0;
        const ink = isTop ? { color: INK } : null;
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={`Add to ${name}`}
            onPress={() => router.push({ pathname: "/entry", params: { category: name } })}
            style={({ pressed }) => ({ width: tileWidth, padding: 16, borderRadius: 24, backgroundColor: isTop ? GO : colors.surface, transform: [{ scale: pressed ? 0.96 : 1 }] })}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 16 }}>
              <Round back={isTop ? "rgba(17, 18, 20, 0.1)" : undefined}><Icon name={categoryLook(name).icon} color={isTop ? INK : undefined} /></Round>
              <Round back={isTop ? INK : colors.solid}><Icon name="plus" color={isTop ? "#ffffff" : colors.onSolid} /></Round>
            </View>
            <Text size={14} tone="text2" numberOfLines={1} style={ink}>{name}</Text>
            <Text size={20} numberOfLines={1} style={ink}>{value ? formatMoney(value) : "Nothing yet"}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
});
