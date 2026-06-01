import { ScrollView, StyleSheet, View } from 'react-native';
export default function ParallaxScrollView({ children, headerImage }){
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>{headerImage}</View>
      <View style={styles.body}>{children}</View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({ container: { padding: 16 }, header: { height: 180, overflow: 'hidden' }, body: { marginTop: 16 } });
