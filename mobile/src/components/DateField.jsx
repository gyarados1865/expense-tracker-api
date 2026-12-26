import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Platform, Pressable, View } from "react-native";
import { dayTitle, parseIsoDate, toIsoDate } from "../lib/format";
import { useTheme } from "../lib/theme";
import { Field, FieldError, Text } from "./ui";

/** Picks a day with the phone's own calendar. value is YYYY-MM-DD. */
export function DateField({ label, value, error, onChange }) {
  const { colors, name: themeName } = useTheme();
  if (Platform.OS === "web") {
    return <Field label={label} value={value} error={error} onChangeText={onChange} placeholder="YYYY-MM-DD" />;
  }

  const date = parseIsoDate(value) || new Date();
  const handlePick = (event, picked) => onChange(toIsoDate(picked));
  return (
    <View style={{ gap: 8 }}>
      <Text size={13} tone="text2">{label}</Text>
      {Platform.OS === "android" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${dayTitle(value, true)}`}
          onPress={() => DateTimePickerAndroid.open({ value: date, mode: "date", onValueChange: handlePick })}
          style={{ height: 48, justifyContent: "center", paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: error ? colors.danger : colors.lineStrong, backgroundColor: colors.surface }}
        >
          <Text size={16}>{dayTitle(value, true)}</Text>
        </Pressable>
      ) : (
        <DateTimePicker value={date} mode="date" display="compact" themeVariant={themeName} accentColor={colors.accent} onValueChange={handlePick} style={{ alignSelf: "flex-start" }} />
      )}
      <FieldError message={error} />
    </View>
  );
}
