import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// In a real app, use environment variables. Replace with your actual backend IP if testing on real device
const API_URL = 'http://10.0.2.2:5000/api/auth'; // 10.0.2.2 is localhost for Android Emulator

export default function LoginScreen({ navigation }) {
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!phone) {
            Alert.alert('Error', 'Please enter your phone number');
            return;
        }
        setLoading(true);
        try {
            const response = await axios.post(`${API_URL}/login`, {
                phone,
                name: name || undefined // Name is required only if registering first time
            });

            const { token, user } = response.data;
            await AsyncStorage.setItem('userToken', token);
            await AsyncStorage.setItem('userData', JSON.stringify(user));

            // Navigate to ChatList
            navigation.replace('ChatList');
        } catch (error) {
            console.error(error);
            const msg = error.response?.data?.message || 'Login failed. If this is a new account, please provide your Name as well.';
            Alert.alert('Authentication Error', msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Welcome to NHAPP</Text>
            <Text style={styles.subtitle}>Enter your phone number to continue</Text>

            <TextInput
                style={styles.input}
                placeholder="Phone Number (e.g. 1234567890)"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
            />

            <TextInput
                style={styles.input}
                placeholder="Name (Required for new users)"
                value={name}
                onChangeText={setName}
            />

            <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
                {loading ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.buttonText}>NEXT</Text>
                )}
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        justifyContent: 'center',
        backgroundColor: '#ffffff',
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#075E54', // WhatsApp dark green
        textAlign: 'center',
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 16,
        color: '#555',
        textAlign: 'center',
        marginBottom: 30,
    },
    input: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 8,
        padding: 15,
        fontSize: 16,
        marginBottom: 15,
    },
    button: {
        backgroundColor: '#25D366', // WhatsApp light green
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 10,
    },
    buttonText: {
        color: '#ffffff',
        fontSize: 18,
        fontWeight: 'bold',
    }
});
