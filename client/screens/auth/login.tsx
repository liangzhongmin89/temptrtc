import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/contexts/AuthContext';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { logger } from '@/services/logger';

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const router = useSafeRouter();

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('提示', '请输入用户名和密码');
      return;
    }

    setIsLoading(true);
    const result = await login(username, password);
    setIsLoading(false);

    if (result.success) {
      router.replace('/(tabs)');
    } else {
      Alert.alert('登录失败', result.error || '请重试');
    }
  };

  const handleRegister = () => {
    router.push('/register');
  };

  return (
    <Screen>
      <View className="flex-1 justify-center px-8 bg-background">
        <View className="mb-8">
          <Text className="text-4xl font-bold text-foreground mb-2">
            视频通话
          </Text>
          <Text className="text-muted">
            登录以开始视频通话
          </Text>
        </View>

        <View className="space-y-4">
          <View>
            <Text className="text-sm font-medium text-foreground mb-2">
              用户名
            </Text>
            <TextInput
              className="w-full px-4 py-3 bg-field text-foreground rounded-xl border border-border"
              placeholder="请输入用户名"
              placeholderTextColor="text-muted"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-foreground mb-2">
              密码
            </Text>
            <TextInput
              className="w-full px-4 py-3 bg-field text-foreground rounded-xl border border-border"
              placeholder="请输入密码"
              placeholderTextColor="text-muted"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            className="w-full py-4 bg-accent rounded-xl mt-6"
            onPress={handleLogin}
            disabled={isLoading}
          >
            <Text className="text-center text-accent-foreground font-semibold text-lg">
              {isLoading ? '登录中...' : '登录'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleRegister}>
            <Text className="text-center text-accent text-sm">
              还没有账号？立即注册
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Screen>
  );
}
