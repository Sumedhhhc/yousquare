import { Linking, Pressable } from 'react-native';
export function ExternalLink({ href, children }){
  return <Pressable onPress={() => Linking.openURL(href)}>{children}</Pressable>
}
