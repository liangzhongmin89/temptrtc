import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Screen } from '@/components/Screen';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/services/api';
import { logger } from '@/services/logger';

export default function CreateRoomScreen() {
  const [roomName, setRoomName] = useState('');
  const [roomType, setRoomType] = useState<'1v1' | '1vN'>('1v1');
  const [maxParticipants, setMaxParticipants] = useState('9');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useSafeRouter();
  const { user } = useAuth();

  const handleCreateRoom = async () => {
    if (!roomName) {
      Alert.alert('提示', '请输入房间名称');
      return;
    }

    setIsLoading(true);
    try {
      logger.info('Creating room', { roomName, roomType, maxParticipants });

      const response = await apiClient.post<{ room: any }>('/api/v1/rooms', {
        room_name: roomName,
        room_type: roomType,
        max_participants: roomType === '1vN' ? parseInt(maxParticipants) : 2,
        password: password || undefined,
      });

      if (response.error) {
        Alert.alert('创建失败', response.error);
        logger.error('Create room failed', { error: response.error });
      } else if (response.data?.room) {
        logger.info('Room created successfully', { roomId: response.data.room.room_id });
        Alert.alert('创建成功', '房间已创建', [
          {
            text: '立即加入',
            onPress: () => router.push('/video-call', { roomId: response.data!.room.room_id }),
          },
        ]);
      }
    } catch (error) {
      Alert.alert('创建失败', '网络错误');
      logger.error('Create room error', { error });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen>
      <View className="flex-1 bg-background">
        <View className="px-4 pt-6 pb-4">
          <Text className="text-2xl font-bold text-foreground mb-1">
            创建房间
          </Text>
          <Text className="text-muted">
            创建一个新的视频通话房间
          </Text>
        </View>

        <View className="px-4 space-y-4">
          <View>
            <Text className="text-sm font-medium text-foreground mb-2">
              房间名称
            </Text>
            <TextInput
              className="w-full px-4 py-3 bg-field text-foreground rounded-xl border border-border"
              placeholder="请输入房间名称"
              placeholderTextColor="text-muted"
              value={roomName}
              onChangeText={setRoomName}
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-foreground mb-2">
              房间类型
            </Text>
            <View className="flex-row gap-2">
              <TouchableOpacity
                className={`flex-1 py-3 rounded-xl border-2 ${
                  roomType === '1v1'
                    ? 'border-accent bg-accent-soft'
                    : 'border-border bg-surface'
                }`}
                onPress={() => {
                  setRoomType('1v1');
                  setMaxParticipants('2');
                }}
              >
                <Text className={`text-center font-medium ${
                  roomType === '1v1' ? 'text-accent-soft-foreground' : 'text-foreground'
                }`}>
                  1对1
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`flex-1 py-3 rounded-xl border-2 ${
                  roomType === '1vN'
                    ? 'border-accent bg-accent-soft'
                    : 'border-border bg-surface'
                }`}
                onPress={() => {
                  setRoomType('1vN');
                  setMaxParticipants('9');
                }}
              >
                <Text className={`text-center font-medium ${
                  roomType === '1vN' ? 'text-accent-soft-foreground' : 'text-foreground'
                }`}>
                  1对多
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {roomType === '1vN' && (
            <View>
              <Text className="text-sm font-medium text-foreground mb-2">
                最大人数 (2-9)
              </Text>
              <TextInput
                className="w-full px-4 py-3 bg-field text-foreground rounded-xl border border-border"
                placeholder="最大人数"
                placeholderTextColor="text-muted"
                value={maxParticipants}
                onChangeText={setMaxParticipants}
                keyboardType="number-pad"
                maxLength={1}
              />
            </View>
          )}

          <View>
            <Text className="text-sm font-medium text-foreground mb-2">
              房间密码（可选）
            </Text>
            <TextInput
              className="w-full px-4 py-3 bg-field text-foreground rounded-xl border border-border"
              placeholder="留空则不需要密码"
              placeholderTextColor="text-muted"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            className="w-full py-4 bg-accent rounded-xl mt-6"
            onPress={handleCreateRoom}
            disabled={isLoading}
          >
            <Text className="text-center text-accent-foreground font-semibold text-lg">
              {isLoading ? '创建中...' : '创建房间'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Screen>
  );
}
