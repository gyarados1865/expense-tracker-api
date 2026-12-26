import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Platform, View } from "react-native";
import { dayTitle, daysAgo, parseIsoDate, toIsoDate } from "../lib/format";
import { useTheme } from "../lib/theme";
import { Chip, Field, FieldError, Text } from "./ui";

/** Today and yesterday are one tap away, and any other day is in the phone's own calendar. value is YYYY-MM-DD. */
export function DateField({ label, value, error, onChange }) {
  const { colors, name: themeName } = useTheme();
  const recent = [["Today", daysAgo(0)], ["Yesterday", daysAgo(1)]];
  const isRecent = recent.some(([, date]) => date === value);

  const date = parseIsoDate(value) || new Date();
  const handlePick = (event, picked) => onChange(toIsoDate(picked));
  let picker;
  if (Platform.OS === "web") {
    picker = <View style={{ flexGrow: 1, minWidth: 140 }}><Field label={label} hideLabel value={value} onChangeText={onChange} placeholder="YYYY-MM-DD" style={{ height: 40 }} /></View>;
  } else if (Platform.OS === "android") {
    picker = (
      <Chip
        role="button" icon="calendar" isOn={!isRecent} label={isRecent ? "Another day" : dayTitle(value, true)}
        onPress={() => DateTimePickerAndroid.open({ value: date, mode: "date", onValueChange: handlePick })}
      />
    );
  } else {
    picker = <DateTimePicker value={date} mode="date" display="compact" themeVariant={themeName} accentColor={colors.solid} onValueChange={handlePick} />;
  }

  return (
    <View style={{ gap: 8 }}>
      <Text size={14} tone="text2">{label}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        {recent.map(([name, day]) => <Chip key={name} label={name} isOn={day === value} onPress={() => onChange(day)} />)}
        {picker}
      </View>
      <FieldError message={error} />
    </View>
  );
}
