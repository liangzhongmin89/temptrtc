import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Screen } from '@/components/Screen';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import { apiClient } from '@/services/api';
import { logger } from '@/services/logger';

interface Room {
  room_id: string;
  room_name: string;
  room_type: '1v1' | '1vN';
  max_participants: number;
  host_user_id: number;
  status: 'active' | 'ended';
  created_at: string;
  password_hash?: string;
}

interface Participant {
  id: number;
  room_id: string;
  user_id: number;
  joined_at: string;
  left_at?: string;
}

export default function RoomDetailScreen() {
  const { roomId } = useSafeSearchParams<{ roomId: string }>();
  const router = useSafeRouter();
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);

  const loadRoomDetail = async () => {
    if (!roomId) return;

    try {
      const response = await apiClient.get<{ room: Room; participants: Participant[] }>(
        `/api/v1/rooms/${roomId}`
      );

      if (response.data) {
        setRoom(response.data.room);
        setParticipants(response.data.participants);
      }
    } catch (error) {
      console.error('Failed to load room detail:', error);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      await loadRoomDetail();
    };
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [roomId]);

  const handleJoin = () => {
    if (!room) return;

    if (room.password_hash) {
      Alert.alert('需要密码', '此房间需要密码才能加入', [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: () => router.push('/video-call', { roomId }),
        },
      ]);
    } else {
      router.push('/video-call', { roomId });
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!room) {
    return (
      <Screen>
        <View className="flex-1 justify-center items-center bg-background">
          <Text className="text-lg text-foreground">加载中...</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView className="flex-1 bg-background">
        <View className="px-4 pt-6 pb-4">
          <Text className="text-2xl font-bold text-foreground mb-1">
            房间详情
          </Text>
          <Text className="text-muted">
            {room.room_name}
          </Text>
        </View>

        <View className="px-4">
          {/* 房间信息 */}
          <View className="bg-surface p-4 rounded-2xl border border-border mb-4">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-lg font-semibold text-foreground">
                基本信息
              </Text>
              <View className={`px-2 py-1 rounded-md ${
                room.status === 'active' ? 'bg-success-soft' : 'bg-default'
              }`}>
                <Text className={`text-xs font-bold ${
                  room.status === 'active' ? 'text-success-soft-foreground' : 'text-foreground'
                }`}>
                  {room.status === 'active' ? '进行中' : '已结束'}
                </Text>
              </View>
            </View>

            <View className="space-y-2">
              <View className="flex-row">
                <Text className="text-muted w-24">房间类型</Text>
                <Text className="text-foreground">
                  {room.room_type === '1v1' ? '1对1' : '1对多'}
                </Text>
              </View>
              <View className="flex-row">
                <Text className="text-muted w-24">最大人数</Text>
                <Text className="text-foreground">{room.max_participants}人</Text>
              </View>
              <View className="flex-row">
                <Text className="text-muted w-24">当前人数</Text>
                <Text className="text-foreground">{participants.length}人</Text>
              </View>
              <View className="flex-row">
                <Text className="text-muted w-24">创建时间</Text>
                <Text className="text-foreground">{formatTime(room.created_at)}</Text>
              </View>
              <View className="flex-row">
                <Text className="text-muted w-24">房间密码</Text>
                <Text className="text-foreground">
                  {room.password_hash ? '需要密码' : '无需密码'}
                </Text>
              </View>
            </View>
          </View>

          {/* 参与者列表 */}
          <View className="bg-surface p-4 rounded-2xl border border-border mb-4">
            <Text className="text-lg font-semibold text-foreground mb-3">
              参与者 ({participants.length})
            </Text>

            {participants.length === 0 ? (
              <View className="py-8 justify-center items-center">
                <Text className="text-muted">暂无参与者</Text>
              </View>
            ) : (
              participants.map((participant, index) => (
                <View
                  key={participant.id}
                  className="flex-row items-center py-3 border-b border-border last:border-b-0"
                >
                  <View className="w-10 h-10 bg-accent rounded-full justify-center items-center mr-3">
                    <Text className="text-accent-foreground font-bold">
                      用户{participant.user_id}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">
                      用户 #{participant.user_id}
                    </Text>
                    <Text className="text-muted text-xs">
                      加入时间: {formatTime(participant.joined_at)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>

          {/* 操作按钮 */}
          {room.status === 'active' && (
            <TouchableOpacity
              className="w-full py-4 bg-accent rounded-xl"
              onPress={handleJoin}
            >
              <Text className="text-center text-accent-foreground font-semibold text-lg">
                加入房间
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}
