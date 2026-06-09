import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import API from './services/api';
import eventBus from './services/eventBus';
import socket from './services/socket';

export default function ChatPage({ route }){
  const params = route?.params || {};
  const contact = params.contact || {};
  const userId = params.userId;
  const userName = params.userName || params.name;
  // conversation id must use contact.contact_user_id
  const contactUserId =
    contact?.contact_user_id ||
    contact?.id ||
    contact?.user_id;
  const conversationId = [userId, contactUserId].sort().join('_');

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [aiMode, setAiMode] = useState(false);
  const flatRef = useRef(null);
  const joinedRef = useRef(false);

  // helper to scroll to bottom
  const scrollToBottom = () => {
    try{
      if (flatRef.current) flatRef.current.scrollToEnd({ animated: true });
    }catch(_e){ }
  };

  useEffect(()=>{
    const load = async ()=>{
      try{
        console.log('[CHAT] Loading messages for conversationId=', conversationId);
        const res = await API.get(`/messages/${conversationId}`);
        console.log('[CHAT] /messages response length=', (res.data || []).length);
        if (res.data && res.data.length > 0) console.log('[CHAT] first message=', res.data[0]);
        setMessages(res.data || []);
      }catch(_e){ }
      // auto-scroll after a tick to ensure list rendered
      setTimeout(() => scrollToBottom(), 200);
    };
    load();

    // join socket once
    if (!joinedRef.current){
      try{ socket.emit('join', { user_id: userId }); joinedRef.current = true; }catch(_e){ }
    }

    const onReceive = (m) => { if (m.conversation_id === conversationId) { setMessages((prev) => [...prev, m]); scrollToBottom(); eventBus.emit('message_update', { conversation_id: conversationId, message: m }); eventBus.emit('chat_updated', { conversation_id: conversationId, message: m }); } };
    const onAi = (m) => { if (m.conversation_id === conversationId) { setMessages((prev) => [...prev, m]); scrollToBottom(); eventBus.emit('message_update', { conversation_id: conversationId, message: m }); eventBus.emit('chat_updated', { conversation_id: conversationId, message: m }); } };
    const onPresence = (p) => { eventBus.emit('presence_update', p); };

    socket.on('receive_message', onReceive);
    socket.on('ai_reply', onAi);
    socket.on('presence_update', onPresence);

    return () => { socket.off('receive_message', onReceive); socket.off('ai_reply', onAi); socket.off('presence_update', onPresence); };
  }, [conversationId, userId]);

  useEffect(()=>{
    const load = async ()=>{
      try{ const res = await API.get(`/user/${userId}`); }catch(_e){}
    };
    load();
  }, [userId]);

  const send = async ()=>{
    const trimmed = text.trim();
    if (!trimmed) return;
    if (sending) return;
    setSending(true);

    const msg = { conversation_id: conversationId, sender_id: userId, receiver_id: contactUserId, content: trimmed };
    try{
      console.log('=== CHAT SEND ===');
      console.log('socket connected:', socket.connected);
      console.log('payload:', msg);
      console.log('[CHAT] SEND BUTTON PRESSED');
      console.log('[CHAT] receiver_id =', contactUserId);
      console.log('[CHAT] payload =', msg);
      socket.emit('send_message', msg);
      // append locally
      const localMsg = { ...msg, is_ai: false, timestamp: new Date().toISOString() };
      setMessages(prev => [...prev, localMsg]);
      setText('');
      scrollToBottom();
      // fire event so other parts can update if needed
      eventBus.emit('message_update', { conversation_id: conversationId, message: localMsg });
      eventBus.emit('chat_updated', { conversation_id: conversationId, message: localMsg });
    }catch(err){ console.warn(err); }
    finally{ setSending(false); }
  };

  const renderItem = ({ item, index }) => (
    <View key={item._id || item.id || `${item.timestamp}_${index}`} style={[styles.bubble, item.sender_id === userId ? styles.right : styles.left]}>
      <Text style={{color:'#fff'}}>{item.content}</Text>
      {item.is_ai && <Text style={{color:'#A3E635', marginTop:4}}>Handled by You²</Text>}
    </View>
  );

  const keyExtractor = (item, index) => item._id || item.id || `${item.timestamp}_${index}`;

  return (
    <View style={styles.container}>
      <FlatList data={messages} keyExtractor={keyExtractor} renderItem={renderItem} ref={flatRef} contentContainerStyle={{paddingBottom:20}} onContentSizeChange={() => scrollToBottom()} onLayout={() => scrollToBottom()} />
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
  container: { flex: 1, backgroundColor: '#0B1220', padding: 12 },
  bubble: { maxWidth: '80%', padding: 12, borderRadius: 12, marginVertical: 6 },
  left: { backgroundColor: '#0F172A', alignSelf: 'flex-start' },
  right: { backgroundColor: '#3B82F6', alignSelf: 'flex-end' },
  inputRow: { flexDirection: 'row', padding: 8, alignItems: 'center' },
  input: { flex: 1, padding: 12, backgroundColor: '#111827', borderRadius: 12, color: '#fff' },
  send: { marginLeft: 8, backgroundColor: '#3B82F6', padding: 12, borderRadius: 12 }
});
