import {
  WebSocketGateway,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  // 儲存使用者與 socket.id 對應 { username: socket.id }
  private users = new Map<string, string>();

  // 儲存反向查詢用 { socket.id: username }
  private socketToUser = new Map<string, string>();

  // 使用者連接時
  handleConnection(client: Socket) {
    console.log(`客戶端已連接: ${client.id}`);
  }

  // 使用者註冊（登入後連接 Socket，發送 register 事件）
  @SubscribeMessage('register')
  register(@MessageBody() username: string, @ConnectedSocket() client: Socket) {
    // 檢查用戶名是否已被佔用
    if (this.users.has(username)) {
      client.emit('register_error', `用戶 ${username} 已在線上`);
      return;
    }

    this.users.set(username, client.id);
    this.socketToUser.set(client.id, username);
    console.log(`✅ 用戶 ${username} 已登入 (Socket: ${client.id})`);

    // 回傳成功訊息
    client.emit('register_success', { username, message: '登入成功' });

    // 通知所有使用者，有新使用者上線
    client.broadcast.emit('user_online', {
      username,
      onlineUsers: Array.from(this.users.keys()),
    });
  }

  // 獲取線上使用者列表
  @SubscribeMessage('get_online_users')
  getOnlineUsers(@ConnectedSocket() client: Socket) {
    const onlineUsers = Array.from(this.users.keys());
    client.emit('online_users', onlineUsers);
    console.log(`📋 用戶查詢線上清單: ${onlineUsers.join(', ')}`);
  }

  // 一對一私訊
  @SubscribeMessage('private_message')
  handlePrivateMessage(
    @MessageBody() data: { from: string; to: string; message: string },
    @ConnectedSocket() client: Socket,
  ) {
    const targetSocketId = this.users.get(data.to);

    if (!targetSocketId) {
      // 對方不在線上，回傳錯誤給發送者
      client.emit('message_failed', {
        to: data.to,
        message: data.message,
        error: `用戶 ${data.to} 不在線上`,
      });
      console.log(
        `❌ ${data.from} 嘗試發送訊息給 ${data.to}，但 ${data.to} 不在線上`,
      );
      return;
    }

    // 發送訊息給對方
    client.to(targetSocketId).emit('private_message', {
      from: data.from,
      to: data.to,
      message: data.message,
      timestamp: new Date().toISOString(),
    });

    // 發送確認訊息給發送者
    client.emit('message_sent', {
      to: data.to,
      message: data.message,
      timestamp: new Date().toISOString(),
    });

    console.log(
      `💬 ${data.from} → ${data.to}: ${data.message}`,
    );
  }

  // 使用者斷線時
  handleDisconnect(client: Socket) {
    const username = this.socketToUser.get(client.id);

    if (username) {
      this.users.delete(username);
      this.socketToUser.delete(client.id);
      console.log(`❌ 用戶 ${username} 已離線`);

      // 通知所有使用者，有人離線
      client.broadcast.emit('user_offline', {
        username,
        onlineUsers: Array.from(this.users.keys()),
      });
    }
  }
}
