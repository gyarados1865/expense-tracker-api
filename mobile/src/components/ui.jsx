import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Pressable, RefreshControl, ScrollView, Text as RNText, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts, useTheme } from "../lib/theme";
import { Icon } from "./Icon";

/** tone: "text", "text2", "text3", "danger" or "onSolid" */
export function Text({ size = 14, medium, tone = "text", style, ...props }) {
  const { colors } = useTheme();
  return (
    <RNText
      style={[{
        color: colors[tone],
        fontFamily: medium ? fonts.medium : fonts.regular,
        fontSize: size,
        lineHeight: Math.round((size * 1.4) / 2) * 2,
        fontVariant: ["tabular-nums"],
      }, style]}
      {...props}
    />
  );
}

/** kind: "primary", "plain" or "danger" */
export function Button({ label, onPress, kind = "plain", icon, busy, disabled, style }) {
  const { colors } = useTheme();
  const isPrimary = kind === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || busy), busy: Boolean(busy) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [{
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
        minHeight: 48, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1,
        borderColor: isPrimary ? colors.solid : colors.lineStrong,
        backgroundColor: isPrimary ? colors.solid : pressed ? colors.raised : colors.surface,
        opacity: disabled || busy ? 0.5 : pressed && isPrimary ? 0.85 : 1,
      }, style]}
    >
      {busy ? <ActivityIndicator size="small" color={isPrimary ? colors.onSolid : colors.text} /> : icon}
      <Text medium tone={isPrimary ? "onSolid" : kind === "danger" ? "danger" : "text"}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ name, label, onPress, disabled }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 8,
        borderWidth: 1, borderColor: colors.lineStrong,
        backgroundColor: pressed ? colors.raised : colors.surface, opacity: disabled ? 0.4 : 1,
      })}
    >
      <Icon name={name} />
    </Pressable>
  );
}

export function LinkText({ children, onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={12} style={{ alignSelf: "flex-start", paddingVertical: 4 }}>
      <Text style={{ textDecorationLine: "underline", textDecorationColor: colors.lineStrong }}>{children}</Text>
    </Pressable>
  );
}

export function Card({ style, ...props }) {
  const { colors } = useTheme();
  return (
    <View
      style={[{ padding: 20, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }, style]}
      {...props}
    />
  );
}

/** items: [[name, value]] */
export function Facts({ items }) {
  const { colors } = useTheme();
  return (
    <View>
      {items.map(([name, value], index) => (
        <View
          key={name}
          accessible
          style={{ flexDirection: "row", justifyContent: "space-between", gap: 16, paddingVertical: 12, borderTopWidth: index ? 1 : 0, borderTopColor: colors.line }}
        >
          <Text tone="text2">{name}</Text>
          <Text medium style={{ flexShrink: 1, textAlign: "right" }}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

/** A bookkeeper rules two lines under a figure that is final. */
export function DoubleRule({ children, thick }) {
  const { colors } = useTheme();
  const line = { height: thick ? 2 : 1, backgroundColor: colors.accent };
  return (
    <View style={{ alignSelf: "flex-start" }}>
      {children}
      <View style={[line, { marginTop: thick ? 4 : 1 }]} />
      <View style={[line, { marginTop: thick ? 2 : 1 }]} />
    </View>
  );
}

/** options: [[value, label]] */
export function Segmented({ label, options, value, onChange }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexDirection: "row", padding: 3, borderRadius: 8, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.raised }}
    >
      {options.map(([option, text]) => {
        const isOn = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: isOn }}
            onPress={() => onChange(option)}
            style={{
              flex: 1, minHeight: 36, alignItems: "center", justifyContent: "center", paddingHorizontal: 8, borderRadius: 5,
              backgroundColor: isOn ? colors.selected : "transparent",
            }}
          >
            <Text medium={isOn} tone={isOn ? "text" : "text2"}>{text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** options: list of names. Shows them as buttons that wrap. */
export function Choices({ label, options, value, onChange, error }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      {label ? <Text size={13} tone="text2">{label}</Text> : null}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((option) => {
          const isOn = option === value;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: isOn }}
              onPress={() => onChange(option)}
              style={{
                minHeight: 40, justifyContent: "center", paddingHorizontal: 12, borderRadius: 8, borderWidth: 1,
                borderColor: isOn ? colors.solid : error ? colors.danger : colors.lineStrong,
                backgroundColor: isOn ? colors.solid : colors.surface,
              }}
            >
              <Text tone={isOn ? "onSolid" : "text"}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
      <FieldError message={error} />
    </View>
  );
}

export function FieldError({ message }) {
  if (!message) return null;
  return <Text size={13} tone="danger" accessibilityLiveRegion="polite">{message}</Text>;
}

/** What went wrong with the whole form, when it belongs to no single field. */
export function FormProblem({ message }) {
  const { colors } = useTheme();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={{ padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.lineStrong }}>
      <Text>{message}</Text>
    </View>
  );
}

export function Field({ label, error, hint, secret, style, onFocus, onBlur, ...input }) {
  const { colors, name: themeName } = useTheme();
  const [isFocused, setFocused] = useState(false);
  const [isShown, setShown] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text size={13} tone="text2">{label}</Text>
      <View>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error || hint}
          aria-invalid={Boolean(error)}
          placeholderTextColor={colors.text3}
          keyboardAppearance={themeName}
          secureTextEntry={secret && !isShown}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          style={[{
            height: 48, paddingHorizontal: 12, paddingRight: secret ? 48 : 12, borderRadius: 8, borderWidth: 1,
            borderColor: error ? colors.danger : isFocused ? colors.text : colors.lineStrong,
            backgroundColor: colors.surface, color: colors.text, fontFamily: fonts.regular, fontSize: 16,
          }, style]}
          {...input}
        />
        {secret ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isShown ? "Hide password" : "Show password"}
            onPress={() => setShown(!isShown)}
            style={{ position: "absolute", right: 0, width: 48, height: 48, alignItems: "center", justifyContent: "center" }}
          >
            <Icon name={isShown ? "eye-off" : "eye"} />
          </Pressable>
        ) : null}
      </View>
      {error ? <FieldError message={error} /> : hint ? <Text size={13} tone="text3">{hint}</Text> : null}
    </View>
  );
}

export function SearchField({ label, value, onChange }) {
  const { colors } = useTheme();
  return (
    <View>
      <View style={{ position: "absolute", top: 14, left: 12, zIndex: 1 }}><Icon name="search" color={colors.text3} /></View>
      <TextInput
        accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.text3}
        value={value} onChangeText={onChange} autoCapitalize="none" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing"
        style={{ height: 48, paddingLeft: 40, paddingRight: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, color: colors.text, fontFamily: fonts.regular, fontSize: 16 }}
      />
    </View>
  );
}

/** Pulling a list down runs `load`. Returns [refresh, refreshControl]. */
export function useRefresh(load) {
  const { colors } = useTheme();
  const [isRefreshing, setRefreshing] = useState(false);
  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }
  return [refresh, <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.text3} />];
}

/** A scrolling page whose fields stay above the keyboard. */
export function Page({ children, top = true, ...props }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 16, padding: 16, paddingTop: (top ? insets.top : 0) + 24, paddingBottom: insets.bottom + 32 }}
        {...props}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Empty({ title, text, action }) {
  return (
    <View style={{ alignItems: "center", gap: 4, paddingVertical: 40, paddingHorizontal: 24 }}>
      <Text medium style={{ textAlign: "center" }}>{title}</Text>
      {text ? <Text size={13} tone="text3" style={{ textAlign: "center" }}>{text}</Text> : null}
      {action ? <View style={{ marginTop: 12 }}>{action}</View> : null}
    </View>
  );
}
