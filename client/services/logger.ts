import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from './api';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: number;
  extraData?: any;
}

export class Logger {
  private static instance: Logger;
  private localLogs: LogEntry[] = [];
  private maxLocalLogs = 100;
  private uploadEnabled = true;
  private currentUserId: number | null = null;
  private currentRoomId: string | null = null;

  private constructor() {
    this.loadLocalLogs();
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  setUserInfo(userId: number) {
    this.currentUserId = userId;
  }

  setRoomInfo(roomId: string) {
    this.currentRoomId = roomId;
  }

  clearRoomInfo() {
    this.currentRoomId = null;
  }

  async log(level: LogLevel, message: string, extraData?: any) {
    const logEntry: LogEntry = {
      level,
      message,
      timestamp: Date.now(),
      extraData,
    };

    // 保存到本地
    this.localLogs.push(logEntry);
    if (this.localLogs.length > this.maxLocalLogs) {
      this.localLogs.shift();
    }

    await this.saveLocalLogs();

    // 上传到服务器
    if (this.uploadEnabled) {
      this.uploadLog(level, message, extraData);
    }

    // 控制台输出
    console.log(`[${level}] ${message}`, extraData || '');
  }

  debug(message: string, extraData?: any) {
    this.log('DEBUG', message, extraData);
  }

  info(message: string, extraData?: any) {
    this.log('INFO', message, extraData);
  }

  warn(message: string, extraData?: any) {
    this.log('WARN', message, extraData);
  }

  error(message: string, extraData?: any) {
    this.log('ERROR', message, extraData);
  }

  private async uploadLog(level: LogLevel, message: string, extraData?: any) {
    try {
      const response = await apiClient.post('/api/v1/logs', {
        level,
        message,
        room_id: this.currentRoomId,
        extra_data: extraData,
      });

      if (response.error) {
        console.warn('Failed to upload log:', response.error);
      }
    } catch (error) {
      console.warn('Upload log error:', error);
    }
  }

  getLocalLogs(): LogEntry[] {
    return [...this.localLogs];
  }

  clearLocalLogs() {
    this.localLogs = [];
    this.saveLocalLogs();
  }

  private async loadLocalLogs() {
    try {
      const saved = await AsyncStorage.getItem('local_logs');
      if (saved) {
        this.localLogs = JSON.parse(saved);
      }
    } catch (error) {
      console.error('Failed to load local logs:', error);
    }
  }

  private async saveLocalLogs() {
    try {
      await AsyncStorage.setItem('local_logs', JSON.stringify(this.localLogs));
    } catch (error) {
      console.error('Failed to save local logs:', error);
    }
  }
}

export const logger = Logger.getInstance();
