import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import API from './services/api';
import socket from './services/socket';

export default function ChatPage(){
  const params = useLocalSearchParams();
  const contact = JSON.parse(params.contact || '{}');
  const userId = params.userId;
  const conversationId = `${userId}_${contact.id}`;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const flatRef = useRef(null);

  useEffect(()=>{
    const load = async ()=>{
      try{ const res = await API.get(`/messages/${conversationId}`); setMessages(res.data || []); }catch(_e){ console.warn(_e); }
    };
    load();

    try{ socket.emit('join', { user_id: userId }); }catch(_e){ }

    const onReceive = (m) => { if (m.conversation_id === conversationId) setMessages((prev) => [...prev, m]); };
    const onAi = (m) => { if (m.conversation_id === conversationId) setMessages((prev) => [...prev, m]); };

    socket.on('receive_message', onReceive);
    socket.on('ai_reply', onAi);

    return () => { socket.off('receive_message', onReceive); socket.off('ai_reply', onAi); };
  }, [conversationId, userId]);

  const send = async ()=>{
    if (!text) return;
    setSending(true);
    const msg = { conversation_id: conversationId, sender_id: userId, receiver_id: contact.id, content: text };
    try{
      socket.emit('send_message', msg);
      setMessages(prev => [...prev, { ...msg, is_ai: false }]);
      setText('');
    }catch(e){ console.warn(e); alert('Send failed'); }
    finally{ setSending(false); }
  };

  const renderItem = ({ item }) => (
    <View style={[styles.bubble, item.sender_id === userId ? styles.right : styles.left]}>
      <Text style={{color:'#fff'}}>{item.content}</Text>
      {item.is_ai && <Text style={{color:'#A3E635', marginTop:4}}>Handled by You²</Text>}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList data={messages} keyExtractor={(i)=>i.id || i._id || Math.random().toString()} renderItem={renderItem} ref={flatRef} contentContainerStyle={{paddingBottom:20}} />
      <View style={styles.inputRow}>
        <TextInput style={styles.input} value={text} onChangeText={setText} placeholder="Message" placeholderTextColor="#9CA3AF" />
        <TouchableOpacity style={styles.send} onPress={send} disabled={sending}>
          {sending ? <ActivityIndicator color="#fff" /> : <Text style={{color:'#fff'}}>Send</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', padding: 12 },
  bubble: { maxWidth: '80%', padding: 12, borderRadius: 12, marginVertical: 6 },
  left: { backgroundColor: '#0B1220', alignSelf: 'flex-start' },
  right: { backgroundColor: '#3B82F6', alignSelf: 'flex-end' },
  inputRow: { flexDirection: 'row', padding: 8, alignItems: 'center' },
  input: { flex: 1, padding: 12, backgroundColor: '#1E293B', borderRadius: 12, color: '#fff' },
  send: { marginLeft: 8, backgroundColor: '#3B82F6', padding: 12, borderRadius: 12 }
});
