import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/contexts/AuthContext';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { logger } from '@/services/logger';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { register } = useAuth();
  const router = useSafeRouter();

  const handleRegister = async () => {
    if (!username || !email || !password) {
      Alert.alert('提示', '请填写所有字段');
      return;
    }

    if (password.length < 6) {
      Alert.alert('提示', '密码长度至少6位');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('提示', '两次密码不一致');
      return;
    }

    setIsLoading(true);
    const result = await register(username, email, password);
    setIsLoading(false);

    if (result.success) {
      Alert.alert('注册成功', '欢迎加入视频通话应用！', [
        {
          text: '确定',
          onPress: () => router.replace('/(tabs)'),
        },
      ]);
    } else {
      Alert.alert('注册失败', result.error || '请重试');
    }
  };

  return (
    <Screen>
      <View className="flex-1 justify-center px-8 bg-background">
        <View className="mb-8">
          <Text className="text-4xl font-bold text-foreground mb-2">
            创建账号
          </Text>
          <Text className="text-muted">
            注册以开始视频通话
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
              邮箱
            </Text>
            <TextInput
              className="w-full px-4 py-3 bg-field text-foreground rounded-xl border border-border"
              placeholder="请输入邮箱"
              placeholderTextColor="text-muted"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-foreground mb-2">
              密码
            </Text>
            <TextInput
              className="w-full px-4 py-3 bg-field text-foreground rounded-xl border border-border"
              placeholder="至少6位密码"
              placeholderTextColor="text-muted"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-foreground mb-2">
              确认密码
            </Text>
            <TextInput
              className="w-full px-4 py-3 bg-field text-foreground rounded-xl border border-border"
              placeholder="再次输入密码"
              placeholderTextColor="text-muted"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            className="w-full py-4 bg-accent rounded-xl mt-6"
            onPress={handleRegister}
            disabled={isLoading}
          >
            <Text className="text-center text-accent-foreground font-semibold text-lg">
              {isLoading ? '注册中...' : '注册'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.back()}>
            <Text className="text-center text-accent text-sm">
              已有账号？立即登录
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Screen>
  );
}
