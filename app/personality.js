import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import API from './services/api';

export default function PersonalityPage(){
  const router = useRouter();
  const params = useLocalSearchParams();
  const userId = params.userId;
  const [values, setValues] = useState({ kindness: 5, humor: 5, confidence: 5, professionalism: 5, aggression: 0, friendliness: 5 });

  const setVal = (k,v)=> setValues(prev => ({...prev, [k]: v}));
  const submit = async ()=>{
    try{
      await API.post('/personality', { user_id: userId, ...values });
      router.replace({ pathname: '/home', params: { userId } });
    }catch(e){ console.warn(e); alert('Failed'); }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Personality</Text>
      {Object.keys(values).map(k => (
        <View key={k} style={styles.row}>
          <Text style={styles.label}>{k}</Text>
          <View style={styles.controls}>
            <TouchableOpacity onPress={() => setVal(k, Math.max(0, values[k] - 1))} style={styles.button}><Text>-</Text></TouchableOpacity>
            <Text style={styles.value}>{values[k]}</Text>
            <TouchableOpacity onPress={() => setVal(k, Math.min(10, values[k] + 1))} style={styles.button}><Text>+</Text></TouchableOpacity>
          </View>
        </View>
      ))}
      <TouchableOpacity style={styles.submit} onPress={submit}><Text style={{color:'#fff'}}>Save</Text></TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', padding: 16 },
  title: { color: '#3B82F6', fontSize: 28, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E293B', padding: 12, borderRadius: 12, marginBottom: 8 },
  label: { color: '#fff' },
  controls: { flexDirection: 'row', alignItems: 'center' },
  button: { padding: 8, backgroundColor: '#111827', borderRadius: 8, marginHorizontal: 8 },
  value: { color: '#fff', width: 24, textAlign: 'center' },
  submit: { marginTop: 16, backgroundColor: '#3B82F6', padding: 12, borderRadius: 12, alignItems: 'center' }
});
