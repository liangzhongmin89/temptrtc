import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import { Screen } from '@/components/Screen';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/services/api';
import { logger } from '@/services/logger';
import NetInfo from '@react-native-community/netinfo';

export default function VideoCallScreen() {
  const { roomId } = useSafeSearchParams<{ roomId: string }>();
  const router = useSafeRouter();
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [roomInfo, setRoomInfo] = useState<any>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [password, setPassword] = useState('');
  const [participants, setParticipants] = useState<any[]>([]);

  const checkNetworkStatus = async () => {
    const netInfo = await NetInfo.fetch();
    logger.info('Network status', { netInfo });
  };

  const joinRoom = async (roomPassword?: string) => {
    if (!user || !roomId) return;

    setIsLoading(true);
    try {
      logger.info('Joining room', { roomId, userId: user.id });

      const response = await apiClient.post<{ room: any; userSig: string }>(`/api/v1/rooms/${roomId}/join`, {
        password: roomPassword,
      });

      if (response.error) {
        if (response.error.includes('密码')) {
          setShowPasswordModal(true);
          setIsLoading(false);
        } else {
          Alert.alert('加入失败', response.error);
          router.back();
        }
        logger.error('Join room failed', { error: response.error });
        return;
      }

      if (response.data) {
        setRoomInfo(response.data.room);
        logger.setRoomInfo(roomId);
        logger.info('Joined room successfully', { roomId, userSigLength: response.data.userSig.length });

        // FIXME: 这里应该初始化 TRTC SDK
        // const trtc = new TRTC();
        // await trtc.startCall(response.data.userSig);
      }

      setIsLoading(false);
    } catch (error) {
      Alert.alert('加入失败', '网络错误');
      logger.error('Join room error', { error });
      router.back();
    }
  };

  const leaveRoom = async () => {
    if (!roomId) return;

    try {
      await apiClient.post(`/api/v1/rooms/${roomId}/leave`);
      logger.info('Left room', { roomId });
      logger.clearRoomInfo();
    } catch (error) {
      logger.error('Leave room error', { error });
    }
  };

  useEffect(() => {
    const initCall = async () => {
      await joinRoom();
      await checkNetworkStatus();
    };
    initCall();

    return () => {
      leaveRoom();
    };
  }, [roomId]);

  const handleToggleMute = () => {
    setIsMuted(!isMuted);
    logger.info('Toggle mute', { isMuted: !isMuted });
    // FIXME: 调用 TRTC API 切换麦克风
  };

  const handleToggleVideo = () => {
    setIsVideoOff(!isVideoOff);
    logger.info('Toggle video', { isVideoOff: !isVideoOff });
    // FIXME: 调用 TRTC API 切换摄像头
  };

  const handleSwitchCamera = () => {
    logger.info('Switch camera');
    // FIXME: 调用 TRTC API 切换前后摄像头
  };

  const handleEndCall = () => {
    Alert.alert(
      '确认结束通话',
      '确定要结束通话吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '结束',
          style: 'destructive',
          onPress: () => {
            leaveRoom().then(() => router.back());
          },
        },
      ]
    );
  };

  const handleSubmitPassword = () => {
    setShowPasswordModal(false);
    joinRoom(password);
  };

  if (isLoading) {
    return (
      <Screen>
        <View className="flex-1 justify-center items-center bg-background">
          <Text className="text-lg text-foreground mb-2">
            加入房间中...
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View className="flex-1 bg-background">
        {/* 视频区域 */}
        <View className="flex-1 bg-black relative">
          <View className="flex-1 justify-center items-center">
            <Text className="text-white text-lg mb-2">
              {roomInfo?.room_name || '视频通话'}
            </Text>
            <Text className="text-white/60 text-sm">
              {roomInfo?.room_type === '1v1' ? '1对1通话' : `1对多通话 (${participants.length + 1}人)`}
            </Text>
          </View>

          {/* 本地视频小窗 */}
          <View className="absolute top-4 right-4 w-32 h-44 bg-surface rounded-xl border-2 border-border overflow-hidden">
            <View className="flex-1 justify-center items-center">
              <Text className="text-foreground text-sm">
                {user?.username || '我'}
              </Text>
              {isVideoOff && (
                <View className="absolute inset-0 bg-black/50 justify-center items-center">
                  <Text className="text-white text-xs">摄像头已关闭</Text>
                </View>
              )}
            </View>
          </View>

          {/* 房间信息 */}
          <View className="absolute top-4 left-4 bg-black/50 px-3 py-2 rounded-lg">
            <Text className="text-white text-sm">
              {roomInfo?.room_name}
            </Text>
            <Text className="text-white/60 text-xs">
              {participants.length + 1}/{roomInfo?.max_participants}
            </Text>
          </View>
        </View>

        {/* 控制栏 */}
        <View className="bg-surface px-6 py-4">
          <View className="flex-row justify-around items-center">
            <TouchableOpacity
              className={`w-14 h-14 rounded-full justify-center items-center ${
                isMuted ? 'bg-danger' : 'bg-surface border-2 border-border'
              }`}
              onPress={handleToggleMute}
            >
              <Text className="text-foreground text-2xl">
                {isMuted ? 'Muted' : 'Mic'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`w-14 h-14 rounded-full justify-center items-center ${
                isVideoOff ? 'bg-danger' : 'bg-surface border-2 border-border'
              }`}
              onPress={handleToggleVideo}
            >
              <Text className="text-foreground text-2xl">
                {isVideoOff ? 'Camera' : 'Video'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-14 h-14 rounded-full bg-surface border-2 border-border justify-center items-center"
              onPress={handleSwitchCamera}
            >
              <Text className="text-foreground text-2xl">
                Switch
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-14 h-14 rounded-full bg-danger justify-center items-center"
              onPress={handleEndCall}
            >
              <Text className="text-white text-2xl">
                End
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 密码输入弹窗 */}
        <Modal
          visible={showPasswordModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowPasswordModal(false)}
        >
          <TouchableOpacity
            className="flex-1 bg-black/50 justify-center items-center"
            activeOpacity={1}
            onPress={() => setShowPasswordModal(false)}
          >
            <View className="bg-surface w-11/12 p-6 rounded-2xl">
              <Text className="text-foreground text-lg font-bold mb-4">
                输入房间密码
              </Text>
              <View className="bg-field rounded-xl p-4 mb-4 border border-border">
                <TextInput
                  className="text-foreground"
                  placeholder="请输入密码"
                  placeholderTextColor="text-muted"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>
              <View className="flex-row gap-3">
                <TouchableOpacity
                  className="flex-1 py-3 bg-surface border border-border rounded-xl"
                  onPress={() => setShowPasswordModal(false)}
                >
                  <Text className="text-center text-foreground font-medium">
                    取消
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 py-3 bg-accent rounded-xl"
                  onPress={handleSubmitPassword}
                >
                  <Text className="text-center text-accent-foreground font-medium">
                    确认
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </Modal>
      </View>
    </Screen>
  );
}
