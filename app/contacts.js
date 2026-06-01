import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import API from './services/api';

export default function ContactsPage(){
  const params = useLocalSearchParams();
  const router = useRouter();
  const userId = params.userId;
  const [contacts, setContacts] = useState([]);

  useEffect(()=>{
    const load = async ()=>{
      try{ const res = await API.get(`/contacts/${userId}`); setContacts(res.data || []); }catch(e){ console.warn(e); }
    };
    load();
  }, [userId]);

  const render = ({ item }) => (
    <TouchableOpacity style={styles.row} onPress={() => router.push({ pathname: '/chat', params: { contact: JSON.stringify(item), userId } })}>
      <View>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.last}>{item.last_message || 'Say hi!'}</Text>
      </View>
      <View style={[styles.dot, { backgroundColor: item.online ? '#34D399' : '#9CA3AF' }]} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList data={contacts} keyExtractor={(i) => i.id} renderItem={render} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', padding: 16 },
  row: { backgroundColor: '#0B1220', padding: 12, borderRadius: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: '#fff', fontSize: 16 },
  last: { color: '#9CA3AF' },
  dot: { width: 12, height: 12, borderRadius: 6 }
});
