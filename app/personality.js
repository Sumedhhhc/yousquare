import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import API from './services/api';

export default function PersonalityPage({ navigation, route }){
  const params = route?.params || {};
  const userId = params.userId;
  const [values, setValues] = useState({ kindness: 5, humor: 5, confidence: 5, professionalism: 5, aggression: 0 });
  const [submitted, setSubmitted] = useState(false);

  const setVal = (k,v)=> setValues(prev => ({...prev, [k]: v}));
  const submit = async ()=>{
    try{
      await API.post('/personality', { user_id: userId, ...values });
      setSubmitted(true);
    }catch(e){ console.warn(e); alert('Failed'); }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Personality Setup</Text>
      {!submitted ? (
        <>
          {Object.keys(values).map((k) => (
            <View key={k} style={styles.row}>
              <Text style={styles.label}>{k}</Text>
              <View style={styles.controls}>
                <TouchableOpacity onPress={() => setVal(k, Math.max(0, values[k] - 1))} style={styles.small}><Text>-</Text></TouchableOpacity>
                <Text style={styles.value}>{values[k]}</Text>
                <TouchableOpacity onPress={() => setVal(k, Math.min(10, values[k] + 1))} style={styles.small}><Text>+</Text></TouchableOpacity>
              </View>
            </View>
          ))}
          <TouchableOpacity style={styles.submit} onPress={submit}><Text style={{color:'#fff'}}>Save</Text></TouchableOpacity>
        </>
      ) : (
        <View>
          {Object.entries(values).map(([k,v]) => (
            <View key={k} style={styles.progressRow}><Text style={styles.label}>{k}</Text><View style={{height:8, backgroundColor:'#111827', borderRadius:4, overflow:'hidden'}}><View style={{width: `${v*10}%`, height:8, backgroundColor:'#3B82F6'}}/></View></View>
          ))}
          <TouchableOpacity style={[styles.submit,{marginTop:12}]} onPress={() => navigation.navigate('Home', { userId })}><Text style={{color:'#fff'}}>Done</Text></TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1220', padding: 16 },
  title: { color: '#E6EEF8', fontSize: 24, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0F172A', padding: 12, borderRadius: 12, marginBottom: 8 },
  label: { color: '#fff', textTransform: 'capitalize' },
  controls: { flexDirection: 'row', alignItems: 'center' },
  small: { padding: 8, backgroundColor: '#111827', borderRadius: 8, marginHorizontal: 8 },
  value: { color: '#fff', width: 24, textAlign: 'center' },
  submit: { marginTop: 16, backgroundColor: '#3B82F6', padding: 12, borderRadius: 12, alignItems: 'center' },
  progressRow: { marginBottom: 8 }
});
