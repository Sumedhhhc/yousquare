import { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import API from './services/api';
import eventBus from './services/eventBus';

export default function ContactsPage({ navigation, route }){
  const params = route?.params || {};
  const userId = params.userId;
  const [contacts, setContacts] = useState([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const loadContacts = async ()=>{
    try{ const res = await API.get(`/contacts/${userId}`); setContacts(res.data || []); }catch(_e){ setContacts([]); }
  };

  useEffect(()=>{
    if (!userId) return;

    loadContacts();
    const onContacts = () => loadContacts();
    eventBus.on('contacts_updated', onContacts);
    return () => { eventBus.off('contacts_updated', onContacts); };
  }, [userId]);

  const onSearch = async (q)=>{
    setQuery(q);
    if (!q || q.trim().length < 2){ setResults([]); return; }
    setSearching(true);
    try{
      const res = await API.get(`/contacts/search?q=${encodeURIComponent(q)}&exclude_user_id=${encodeURIComponent(userId)}`);
      setResults(res.data || []);
    }catch(err){ console.error(err); setResults([]); }
    finally{ setSearching(false); }
  };

  const addContact = async (item)=>{
    try{
      const payload = { owner_user_id: userId, contact_user_id: item.id };
      const res = await API.post('/contacts', payload);
      Alert.alert('Success', 'Contact added');
      setResults([]);
      setQuery('');
      await loadContacts();
      try{ eventBus.emit('contacts_updated', { user_id: userId }); }catch(_e){}
    }catch(err){
      console.error(err);
      Alert.alert('Failed', err?.response?.data?.detail || 'Could not add contact');
    }
  };

  const render = ({ item }) => (
    <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('Chat', { contact: item, userId })}>
      <View>
        <Text style={styles.name}>{item.contact_name || item.name}</Text>
        <Text style={styles.email}>{item.contact_email || item.email}</Text>
        <Text style={styles.preview}>{item.last_message || 'Start a conversation'}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.timestamp}>{item.last_timestamp ? new Date(item.last_timestamp).toLocaleString() : ''}</Text>
        <Text style={{ color: item.online ? '#34D399' : '#9CA3AF' }}>{item.online ? '● Online' : ''}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderResult = ({ item }) => (
    <View style={styles.rowResult}>
      <View>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.email}>{item.email}</Text>
      </View>
      <TouchableOpacity style={styles.addBtn} onPress={() => addContact(item)}>
        <Text style={{ color: '#fff' }}>Add Contact</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <TextInput style={styles.search} value={query} onChangeText={onSearch} placeholder="Search by name or email" placeholderTextColor="#94A3B8" />

      {results && results.length > 0 ? (
        <FlatList data={results} keyExtractor={(i)=>i.id} renderItem={renderResult} />
      ) : (
        <FlatList data={contacts} keyExtractor={(i) => i.id} renderItem={render} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1220', padding: 16 },
  row: { backgroundColor: '#0F172A', padding: 12, borderRadius: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowResult: { backgroundColor: '#0F172A', padding: 12, borderRadius: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: '#fff', fontSize: 16 },
  email: { color: '#9CA3AF' },
  preview: { color: '#94A3B8', marginTop: 6 },
  timestamp: { color: '#9CA3AF', fontSize: 12 },
  search: { width: '100%', padding: 12, borderRadius: 12, backgroundColor: '#1E293B', color: '#fff', marginBottom: 12 },
  addBtn: { backgroundColor: '#3B82F6', padding: 8, borderRadius: 8 }
});
