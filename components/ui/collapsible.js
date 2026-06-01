import { Text, TouchableOpacity, View } from 'react-native';
export function Collapsible({ title, children }){
  return (
    <View style={{ marginVertical:8 }}>
      <TouchableOpacity><Text style={{ fontWeight: '700' }}>{title}</Text></TouchableOpacity>
      <View>{children}</View>
    </View>
  );
}
