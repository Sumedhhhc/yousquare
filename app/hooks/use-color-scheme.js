// preserve named export used by app code
export { useColorScheme } from 'react-native';

// also provide a harmless default export so expo-router won't warn about a missing default
// this component will not be rendered as a route in normal usage
export default function HiddenUseColorSchemeRoute() {
  return null;
}
