function login() {
      const username = document.getElementById('username').value.trim();
      if (!username) {
        alert('請輸入暱稱');
        return;
      }
      socket.emit('register', username);
    }

    function sendMessage() {
      if (!selectedUser) {
        alert('請先選擇要聊天的用戶');
        return;
      }

      const message = document.getElementById('messageInput').value.trim();
      if (!message) {
        alert('訊息不能為空');
        return;
      }

      socket.emit('private_message', {
        from: currentUsername,
        to: selectedUser,
        message: message,
      });

      document.getElementById('messageInput').value = '';
    }

    function selectUser(username) {
      selectedUser = username;
      document.getElementById('currentChat').textContent = username;
      
      // 清空聊天區
      const messagesDiv = document.getElementById('messages');
      messagesDiv.innerHTML = '';

      // 🔑 載入歷史訊息
      const chatKey = getChatKey(currentUsername, username);
      if (chatHistory[chatKey]) {
        chatHistory[chatKey].forEach((msg) => {
          if (msg.type === 'sent') {
            addSentMessage(msg.text, msg.timestamp, false);
          } else if (msg.type === 'received') {
            addReceivedMessage(msg.from, msg.text, false);
          }
        });
      }

      document.getElementById('messageInput').disabled = false;
      document.getElementById('sendBtn').disabled = false;

      // 更新 UI
      document.querySelectorAll('.user-list li').forEach((li) => {
        li.classList.remove('active');
      });
      event.target.classList.add('active');

      console.log('👥 已選擇用戶:', username);
      
      // 自動滾動到最新訊息
      setTimeout(() => {
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
      }, 100);
    }

    // 🔑 生成聊天 key（確保 Alice-Bob 和 Bob-Alice 是同一個對話）
    function getChatKey(user1, user2) {
      return [user1, user2].sort().join('-');
    }

    function updateUserList(users) {
      const userList = document.getElementById('userList');
      userList.innerHTML = '';

      users
        .filter((u) => u !== currentUsername) // 不顯示自己
        .forEach((username) => {
          const li = document.createElement('li');
          li.textContent = username;
          li.onclick = function () {
            selectUser(username);
          };
          if (username === selectedUser) {
            li.classList.add('active');
          }
          userList.appendChild(li);
        });
    }

    function addSystemMessage(text) {
      const messagesDiv = document.getElementById('messages');
      const message = document.createElement('div');
      message.className = 'message system';
      message.textContent = text;
      messagesDiv.appendChild(message);
      messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    function addErrorMessage(text) {
      const messagesDiv = document.getElementById('messages');
      const message = document.createElement('div');
      message.className = 'message error';
      message.textContent = text;
      messagesDiv.appendChild(message);
      messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    function addSentMessage(text, timestamp, saveToHistory = true) {
      const messagesDiv = document.getElementById('messages');
      const message = document.createElement('div');
      message.className = 'message sent';
      message.innerHTML = `
        <div>${text}</div>
        <div class="message-time">${new Date(timestamp).toLocaleTimeString('zh-TW')}</div>
      `;
      messagesDiv.appendChild(message);
      messagesDiv.scrollTop = messagesDiv.scrollHeight;

      // 🔑 儲存到聊天記錄
      if (saveToHistory && selectedUser) {
        const chatKey = getChatKey(currentUsername, selectedUser);
        if (!chatHistory[chatKey]) {
          chatHistory[chatKey] = [];
        }
        chatHistory[chatKey].push({
          type: 'sent',
          text,
          timestamp,
        });
      }
    }

    function addReceivedMessage(from, text, saveToHistory = true) {
      // 即使用戶還沒點開聊天室，也會立即顯示新訊息
      const messagesDiv = document.getElementById('messages');

      // 🔑 訊息自動儲存到該用戶的聊天記錄（不管有沒有點開）
      if (saveToHistory) {
        const chatKey = getChatKey(currentUsername, from);
        if (!chatHistory[chatKey]) {
          chatHistory[chatKey] = [];
        }
        chatHistory[chatKey].push({
          type: 'received',
          from,
          text,
          timestamp: new Date().toISOString(),
        });
      }

      // 如果用戶已經點開這個對話，就顯示訊息
      if (selectedUser === from) {
        const message = document.createElement('div');
        message.className = 'message received';
        message.innerHTML = `
          <div>${text}</div>
          <div class="message-time">${new Date().toLocaleTimeString('zh-TW')}</div>
        `;
        messagesDiv.appendChild(message);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
      } else if (!selectedUser) {
        // 如果還沒選任何人，自動選擇發送者並顯示
        selectUser(from);
        const message = document.createElement('div');
        message.className = 'message received';
        message.innerHTML = `
          <div>${text}</div>
          <div class="message-time">${new Date().toLocaleTimeString('zh-TW')}</div>
        `;
        messagesDiv.appendChild(message);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
      } else {
        // 用戶在聊別人，用戶列表顯示新訊息提示
        console.log(`💬 收到來自 ${from} 的訊息，請點擊查看`);
        // 這裡可以添加未讀提示（如紅點）
      }
    }

    function updateStatus(isConnected) {
      const statusDiv = document.getElementById('status');
      if (isConnected) {
        statusDiv.className = 'status connected';
        statusDiv.textContent = `✅ 已連接 - ${currentUsername}`;
      } else {
        statusDiv.className = 'status disconnected';
        statusDiv.textContent = '❌ 未連接';
        currentUsername = null;
        selectedUser = null;
        document.getElementById('username').disabled = false;
        document.querySelector('.login-section button').disabled = false;
      }
    }