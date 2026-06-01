import { Text } from 'react-native';
export function IconSymbol({ name, size=24, color, style }){
  return <Text style={[{ fontSize: size, color }, style]}>{name}</Text>
}
