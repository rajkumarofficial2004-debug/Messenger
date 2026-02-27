import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import io from 'socket.io-client';
import axios from 'axios';

const SOCKET_URL = 'https://backend-nine-blush-88.vercel.app';
const API_URL = 'https://backend-nine-blush-88.vercel.app/api';

export default function ChatRoomScreen({ route }) {
    const { receiverId, name, currentUser } = route.params;
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState('');
    const socketRef = useRef(null);
    const flatListRef = useRef();

    useEffect(() => {
        // 1. Fetch old messages
        const fetchMessages = async () => {
            try {
                const response = await axios.get(`${API_URL}/messages/${currentUser._id}/${receiverId}`);
                setMessages(response.data);
            } catch (error) {
                console.error('Failed to load messages', error);
            }
        };
        fetchMessages();

        // 2. Setup Socket
        socketRef.current = io(SOCKET_URL);

        // Join own room
        socketRef.current.emit('join_own_room', currentUser._id);

        // Listen for incoming messages
        socketRef.current.on('receive_message', (message) => {
            // Only add to list if it's from the person we're currently chatting with
            if (message.senderId === receiverId) {
                setMessages((prev) => [...prev, message]);
                scrollToBottom();
            }
        });

        // Listen for success acknowledgement
        socketRef.current.on('message_sent_success', (message) => {
            // Find optimistic message and update it (or just rely on the optimistic update)
            // For simplicity, we just added itoptimistically below, no need to add again unless we track IDs
        });

        return () => {
            socketRef.current.disconnect();
        };
    }, [currentUser._id, receiverId]);

    const scrollToBottom = () => {
        setTimeout(() => {
            if (flatListRef.current) {
                flatListRef.current.scrollToEnd({ animated: true });
            }
        }, 100);
    };

    const sendMessage = () => {
        if (!inputMessage.trim()) return;

        const newMsg = {
            senderId: currentUser._id,
            receiverId: receiverId,
            content: inputMessage,
            createdAt: new Date().toISOString() // temporary for UI
        };

        // Optimistically add to UI
        setMessages((prev) => [...prev, newMsg]);
        scrollToBottom();

        // Send via socket
        socketRef.current.emit('send_message', newMsg);
        setInputMessage('');
    };

    const renderBubble = ({ item }) => {
        const isMyMessage = item.senderId === currentUser._id;
        return (
            <View style={[styles.messageBubble, isMyMessage ? styles.myMessage : styles.theirMessage]}>
                <Text style={styles.messageText}>{item.content}</Text>
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={80}
        >
            <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={(item, index) => item._id || index.toString()}
                renderItem={renderBubble}
                contentContainerStyle={styles.chatList}
                onContentSizeChange={scrollToBottom}
            />

            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholder="Type a message..."
                    value={inputMessage}
                    onChangeText={setInputMessage}
                    multiline
                />
                <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
                    <Text style={styles.sendButtonText}>Send</Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ECE5DD', // WhatsApp background color
    },
    chatList: {
        padding: 10,
    },
    messageBubble: {
        maxWidth: '80%',
        padding: 10,
        borderRadius: 8,
        marginVertical: 5,
    },
    myMessage: {
        alignSelf: 'flex-end',
        backgroundColor: '#DCF8C6',
    },
    theirMessage: {
        alignSelf: 'flex-start',
        backgroundColor: '#ffffff',
    },
    messageText: {
        fontSize: 16,
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 10,
        backgroundColor: '#ffffff',
        alignItems: 'center',
    },
    input: {
        flex: 1,
        backgroundColor: '#f0f0f0',
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingVertical: 10,
        fontSize: 16,
        maxHeight: 100,
    },
    sendButton: {
        marginLeft: 10,
        backgroundColor: '#075E54',
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderRadius: 20,
    },
    sendButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    }
});
