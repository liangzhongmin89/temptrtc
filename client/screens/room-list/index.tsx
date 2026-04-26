import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Screen } from '@/components/Screen';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/services/api';
import { logger } from '@/services/logger';

interface Room {
  id: number;
  room_id: string;
  room_name: string;
  room_type: '1v1' | '1vN';
  max_participants: number;
  host_user_id: number;
  status: 'active' | 'ended';
  created_at: string;
  current_participants?: number;
  has_password?: boolean;
}

export default function RoomListScreen() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const router = useSafeRouter();
  const { user } = useAuth();

  const loadRooms = async () => {
    try {
      const response = await apiClient.get<{ rooms: Room[] }>('/api/v1/rooms');
      if (response.data) {
        setRooms(response.data.rooms);
        logger.info('Room list loaded', { count: response.data.rooms.length });
      }
    } catch (error) {
      logger.error('Failed to load rooms', { error });
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      await loadRooms();
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRooms();
    setRefreshing(false);
  };

  const handleJoinRoom = (roomId: string) => {
    router.push('/video-call', { roomId });
  };

  const handleViewRoom = (roomId: string) => {
    router.push('/room-detail', { roomId });
  };

  const renderRoom = ({ item }: { item: Room }) => (
    <TouchableOpacity
      className="bg-surface p-4 mb-3 rounded-2xl border border-border"
      onPress={() => handleViewRoom(item.room_id)}
    >
      <View className="flex-row justify-between items-start mb-2">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-foreground mb-1">
            {item.room_name}
          </Text>
          <View className="flex-row items-center">
            <View className={`px-2 py-1 rounded-md ${item.room_type === '1v1' ? 'bg-success-soft' : 'bg-accent-soft'}`}>
              <Text className={`text-xs font-medium ${item.room_type === '1v1' ? 'text-success-soft-foreground' : 'text-accent-soft-foreground'}`}>
                {item.room_type === '1v1' ? '1对1' : '1对多'}
              </Text>
            </View>
            <Text className="text-xs text-muted ml-2">
              {item.current_participants || 0}/{item.max_participants}人
            </Text>
          </View>
        </View>
        <TouchableOpacity
          className="bg-accent px-4 py-2 rounded-lg"
          onPress={() => handleJoinRoom(item.room_id)}
        >
          <Text className="text-accent-foreground font-medium text-sm">
            加入
          </Text>
        </TouchableOpacity>
      </View>
      {item.has_password && (
        <View className="flex-row items-center mt-2">
          <Text className="text-xs text-muted">需要密码</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <Screen>
      <View className="flex-1 bg-background">
        <View className="px-4 pt-6 pb-4">
          <Text className="text-2xl font-bold text-foreground mb-1">
            房间列表
          </Text>
          <Text className="text-muted">
            选择一个房间加入视频通话
          </Text>
        </View>

        <FlatList
          data={rooms}
          renderItem={renderRoom}
          keyExtractor={(item) => item.room_id}
          contentContainerClassName="px-4 pb-4"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View className="flex-1 justify-center items-center py-12">
              <Text className="text-muted text-lg">
                暂无房间，点击&quot;创建&quot;开始
              </Text>
            </View>
          }
        />
      </View>
    </Screen>
  );
}
