import { View } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { BUTTON, CLASP, EXPENSE, LOGO_HEIGHT, LOGO_WIDTH, MARK, TRACKER } from "../lib/logo-shapes";
import { useTheme } from "../lib/theme";

/** The wallet and the name, in the colours for the theme or for lime. */
export function Logo({ height = 24 }) {
  const { logo } = useTheme().colors;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="ExpenseTracker">
      <Svg width={(height * LOGO_WIDTH) / LOGO_HEIGHT} height={height} viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`}>
        {logo.clasp ? <Path d={CLASP} fill={logo.clasp} /> : null}
        <Path d={MARK} fill={logo.body} fillRule="evenodd" />
        <Path d={BUTTON} fill={logo.body} />
        <G transform="translate(780 137) scale(2)">
          <Path d={EXPENSE} fill={logo.expense} fillRule="evenodd" />
          <Path d={TRACKER} fill={logo.tracker} fillRule="evenodd" />
        </G>
      </Svg>
    </View>
  );
}
