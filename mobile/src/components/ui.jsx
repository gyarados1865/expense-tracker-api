import { useState } from "react";
import {
  ActivityIndicator, Animated, Image, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, Text as RNText, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Count, useGlide } from "../lib/motion";
import { PICTURES } from "../lib/pictures";
import { fonts, GO, Ground, INK, LIME, RADIUS, useTheme } from "../lib/theme";
import { Icon } from "./Icon";
import { Rise } from "./Rise";

/** The widest a page gets, for tablets. */
export const PAGE_WIDTH = 640;
/** What the floating bar at the bottom of the main pages covers. */
export const DOCK_SPACE = 104;

// Fields show focus with their border instead.
const NO_OUTLINE = Platform.OS === "web" ? { outlineStyle: "none" } : null;

/** tone: "text", "text2", "text3", "danger" or "onSolid". Large text is set tighter. */
export function Text({ size = 15, light, medium, tone = "text", style, ...props }) {
  const { colors } = useTheme();
  return (
    <RNText
      style={[{
        color: tone === "danger" ? colors.dangerText : colors[tone],
        fontFamily: light ? fonts.light : medium ? fonts.medium : fonts.regular,
        fontSize: size,
        lineHeight: Math.round((size * (size > 22 ? 1.16 : 1.36)) / 2) * 2,
        letterSpacing: size > 22 ? size * -0.035 : size > 17 ? size * -0.015 : 0,
        fontVariant: ["tabular-nums"],
      }, style]}
      {...props}
    />
  );
}

/** The name of a page. */
export function Title({ children, style }) {
  return <Text size={34} accessibilityRole="header" style={style}>{children}</Text>;
}

export function Picture({ name, height, style }) {
  const [source, pictureWidth, pictureHeight] = PICTURES[name];
  return <Image source={source} aria-hidden accessible={false} style={[{ height, width: (height * pictureWidth) / pictureHeight }, style]} />;
}

/** kind: "primary", "solid", "go", "plain" or "danger". `name` is for screen readers, when the label is too short for them. */
export function Button({ label, name, onPress, kind = "plain", icon, busy, disabled, small, style }) {
  const { colors } = useTheme();
  const isOff = Boolean(disabled || busy);
  const back = { primary: LIME, solid: colors.solid, go: GO }[kind] || colors.control;
  const ink = kind === "primary" || kind === "go" ? INK : kind === "solid" ? colors.onSolid : kind === "danger" ? colors.dangerText : colors.text;
  const height = small ? 44 : 52;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name || label}
      accessibilityState={{ disabled: isOff, busy: Boolean(busy) }}
      disabled={isOff}
      onPress={onPress}
      style={({ pressed }) => [{
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
        minHeight: height, paddingHorizontal: 20, borderRadius: height / 2, backgroundColor: back,
        opacity: isOff ? 0.45 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.97 : 1 }],
      }, style]}
    >
      {busy ? <ActivityIndicator size="small" color={ink} /> : typeof icon === "string" ? <Icon name={icon} color={ink} /> : icon}
      <Text medium style={{ color: ink }}>{label}</Text>
    </Pressable>
  );
}

/** kind: "plain", "solid" or "go" */
export function IconButton({ name, label, onPress, disabled, kind = "plain", size = 44, color, style }) {
  const { colors } = useTheme();
  const back = { solid: colors.solid, go: GO }[kind] || colors.control;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      onPress={onPress}
      style={({ pressed }) => [{
        width: size, height: size, alignItems: "center", justifyContent: "center", borderRadius: size / 2, backgroundColor: back,
        opacity: disabled ? 0.3 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.92 : 1 }],
      }, style]}
    >
      <Icon name={name} color={color || (kind === "solid" ? colors.onSolid : kind === "go" ? INK : colors.text)} />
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
  return <Ground on="card"><View style={[{ padding: 20, borderRadius: RADIUS.card, backgroundColor: colors.surface }, style]} {...props} /></Ground>;
}

/** The bright panel each main page starts with. */
export function LimeCard({ style, ...props }) {
  return <Ground on="lime"><View style={[{ padding: 20, borderRadius: RADIUS.panel, backgroundColor: LIME }, style]} {...props} /></Ground>;
}

/** A figure of money or people that counts to each new value. It gets smaller when it would not fit in `room`. */
export function Figure({ value, format, room, largest = 56, smallest = 28, style }) {
  const size = Math.max(Math.min(room / (format(value).length * 0.56), largest), smallest);
  return (
    <Count value={value}>
      {(shown) => <Text light numberOfLines={1} size={size} style={[{ marginLeft: size * -0.05, letterSpacing: size * -0.045 }, style]}>{format(shown)}</Text>}
    </Count>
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
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16, minHeight: 52, paddingVertical: 8, borderTopWidth: index ? 1 : 0, borderTopColor: colors.line }}
        >
          <Text tone="text2">{name}</Text>
          <Text size={17} style={{ flexShrink: 1, textAlign: "right" }}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

/** Where an icon stands, or the first letter of a name. */
export function Round({ size = 40, back, children }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center", borderRadius: size / 2, backgroundColor: back || colors.raised }}>
      {children}
    </View>
  );
}

export function Tag({ children }) {
  const { colors } = useTheme();
  return (
    <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: colors.solid }}>
      <Text size={12} tone="onSolid">{children}</Text>
    </View>
  );
}

function Thumb({ index, width }) {
  const { colors } = useTheme();
  const translateX = useGlide(index * width, 320);
  return <Animated.View style={{ position: "absolute", top: 4, bottom: 4, left: 4, width, borderRadius: 18, backgroundColor: colors.solid, transform: [{ translateX }] }} />;
}

/** options: [[value, label]]. The dark part slides to the chosen one. */
export function Segmented({ label, options, value, onChange, size = 15, style }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={({ nativeEvent }) => setWidth((nativeEvent.layout.width - 8) / options.length)}
      style={[{ flexDirection: "row", padding: 4, borderRadius: 22, backgroundColor: colors.control }, style]}
    >
      {width ? <Thumb index={options.findIndex(([option]) => option === value)} width={width} /> : null}
      {options.map(([option, text]) => {
        const isOn = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: isOn }}
            onPress={() => onChange(option)}
            style={{ flex: 1, minHeight: 36, alignItems: "center", justifyContent: "center" }}
          >
            <Text size={size} numberOfLines={1} tone={isOn ? "onSolid" : "text2"}>{text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Dot({ color }) {
  return <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />;
}

export function Chip({ label, isOn, onPress, icon, dot, role = "radio", hasError }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === "radio" ? { checked: isOn } : { selected: isOn }}
      onPress={onPress}
      hitSlop={2}
      style={({ pressed }) => ({
        flexDirection: "row", alignItems: "center", gap: 8, height: 40, paddingHorizontal: 16, borderRadius: 20,
        borderWidth: hasError ? 1 : 0, borderColor: colors.dangerText,
        backgroundColor: isOn ? colors.solid : colors.control, transform: [{ scale: pressed ? 0.96 : 1 }],
      })}
    >
      {icon ? <Icon name={icon} size={16} color={isOn ? colors.onSolid : colors.text} /> : null}
      {dot ? <Dot color={dot} /> : null}
      <Text size={14} tone={isOn ? "onSolid" : "text"}>{label}</Text>
    </Pressable>
  );
}

/** options: list of names. `look` says what stands before a name: { icon } or { dot }. */
export function Choices({ label, options, value, onChange, error, look = () => ({}), isScrolling }) {
  const chips = options.map((option) => (
    <Chip key={option} label={option} isOn={option === value} hasError={Boolean(error)} onPress={() => onChange(option)} {...look(option)} />
  ));
  return (
    <View style={{ gap: 8 }}>
      {label ? <Text size={14} tone="text2">{label}</Text> : null}
      {isScrolling ? (
        <ScrollView
          horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup"
          style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
        >
          {chips}
        </ScrollView>
      ) : <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{chips}</View>}
      <FieldError message={error} />
    </View>
  );
}

export function FieldError({ message }) {
  if (!message) return null;
  return <Text size={14} tone="danger" accessibilityLiveRegion="polite">{message}</Text>;
}

/** What went wrong with the whole form, when it belongs to no single field. */
export function FormProblem({ message }) {
  const { colors } = useTheme();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={{ paddingHorizontal: 20, paddingVertical: 12, borderRadius: 20, borderWidth: 1, borderColor: colors.lineStrong }}>
      <Text>{message}</Text>
    </View>
  );
}

/** A field says its label above it, unless `hideLabel` is set. */
export function Field({ label, hideLabel, error, hint, secret, style, onFocus, onBlur, ...input }) {
  const { colors, name: themeName } = useTheme();
  const [isFocused, setFocused] = useState(false);
  const [isShown, setShown] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      {hideLabel ? null : <Text size={14} tone="text2">{label}</Text>}
      <View>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error || hint}
          aria-invalid={Boolean(error)}
          placeholderTextColor={colors.text3}
          selectionColor={colors.text3}
          keyboardAppearance={themeName}
          secureTextEntry={secret && !isShown}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          style={[{
            height: 52, paddingHorizontal: 20, paddingRight: secret ? 56 : 20, borderRadius: 26, borderWidth: 1,
            borderColor: error ? colors.dangerText : isFocused ? colors.text : "transparent",
            backgroundColor: colors.control, color: colors.text, fontFamily: fonts.regular, fontSize: 16,
          }, NO_OUTLINE, style]}
          {...input}
        />
        {secret ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isShown ? "Hide password" : "Show password"}
            onPress={() => setShown(!isShown)}
            style={{ position: "absolute", top: 0, right: 4, width: 48, height: 52, alignItems: "center", justifyContent: "center" }}
          >
            <Icon name={isShown ? "eye-off" : "eye"} color={colors.text2} />
          </Pressable>
        ) : null}
      </View>
      {error ? <FieldError message={error} /> : hint ? <Text size={14} tone="text3">{hint}</Text> : null}
    </View>
  );
}

/** The largest thing in its form: an amount of rupees. */
export function AmountField({ label, error, onFocus, onBlur, ...input }) {
  const { colors, name: themeName } = useTheme();
  const [isFocused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Text light size={32} tone="text3">Rs</Text>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error}
          aria-invalid={Boolean(error)}
          inputMode="decimal"
          placeholder="0"
          placeholderTextColor={colors.text3}
          selectionColor={colors.text3}
          keyboardAppearance={themeName}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          style={[{
            flex: 1, minWidth: 0, height: 76, padding: 0, borderBottomWidth: 2,
            borderColor: error ? colors.dangerText : isFocused ? colors.text : colors.lineStrong,
            color: colors.text, fontFamily: fonts.light, fontSize: 52, letterSpacing: -2,
          }, NO_OUTLINE]}
          {...input}
        />
      </View>
      <FieldError message={error} />
    </View>
  );
}

export function SearchField({ label, value, onChange }) {
  const { colors } = useTheme();
  return (
    <View>
      <View style={{ position: "absolute", top: 17, left: 18, zIndex: 1 }}><Icon name="search" color={colors.text3} /></View>
      <TextInput
        accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.text3} selectionColor={colors.text3}
        value={value} onChangeText={onChange} autoCapitalize="none" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing"
        style={{ height: 52, paddingLeft: 48, paddingRight: 20, borderRadius: 26, backgroundColor: colors.control, color: colors.text, fontFamily: fonts.regular, fontSize: 16 }}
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

/**
 * A scrolling page whose fields stay above the keyboard.
 * `header` runs from edge to edge above the content, and `footer` stays in view below it.
 */
export function Page({ children, header, footer, top = true, isForm, hasDock, ...props }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const width = { width: "100%", maxWidth: PAGE_WIDTH, alignSelf: "center" };
  const page = (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: isForm ? colors.surface : colors.page }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} {...props}>
        {header}
        <View style={[width, { gap: 16, padding: 16, paddingTop: (top ? insets.top : 0) + 20, paddingBottom: footer ? 16 : (hasDock ? DOCK_SPACE : 32) + insets.bottom }]}>
          {children}
        </View>
      </ScrollView>
      {footer ? <View style={[width, { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 16 }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
  return isForm ? <Ground on="card">{page}</Ground> : page;
}

export function Empty({ picture, title, text, action }) {
  return (
    <View style={{ alignItems: "center", gap: 4, paddingVertical: 40, paddingHorizontal: 24 }}>
      {picture ? <Rise from={-24} duration={640} style={{ marginBottom: 16 }}><Picture name={picture} height={160} /></Rise> : null}
      <Text size={18} medium style={{ textAlign: "center" }}>{title}</Text>
      {text ? <Text tone="text3" style={{ textAlign: "center" }}>{text}</Text> : null}
      {action ? <View style={{ marginTop: 16 }}>{action}</View> : null}
    </View>
  );
}
