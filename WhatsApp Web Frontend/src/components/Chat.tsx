import React, { useEffect, useState } from "react";
import Header from "./Header";
import { Plus, Smile, Mic } from "lucide-react";

// Interfaces
import { MessageType, MessageStatus, MessageResponse } from "../interfaces/message.interface";
import { ChatResponse } from "../interfaces/chat.interface";

// Services/Context
import { useAuth } from "../context/Auth";
import { useSocket } from "../context/socket.context";
import { getUserChats } from "../services/apis/chat.service";
import { getChatMessages } from "../services/apis/message.service";

interface Props {
  userId: number;
  selectedUser: number;
}

const ChatScreen: React.FC<Props> = ({ userId, selectedUser }) => {
  // 1. CONTEXT ACCESS
  const { socket } = useSocket();

  // 2. STATE MANAGEMENT
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [input, setInput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const [uploading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // Pagination State
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // 3. LOGIC: FETCH ALL CHATS (To find the active chatId)
  useEffect(() => {
    if (!userId) return;
    const fetchChats = async () => {
      try {
        const response = await getUserChats(userId);
        setChats(response);
      } catch (error) {
        console.error("Error fetching chats:", error);
      }
    };
    fetchChats();
  }, [userId]);

  // Derived State: Find the specific chat between these two users
  const activeChat = chats.find(chat =>
    (chat.userAId === userId && chat.userBId === selectedUser) ||
    (chat.userAId === selectedUser && chat.userBId === userId)
  );
  const chatId = activeChat?.id || null;

  // 4. LOGIC: FETCH MESSAGE HISTORY
  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      setNextCursor(null);
      setHasMore(false);
      return;
    }
    const fetchMessages = async () => {
      try {
        const response = await getChatMessages(chatId);
        setMessages([...response.messages].reverse());
        setNextCursor(response.nextCursor ?? null);
        setHasMore(!!response.nextCursor);
      } catch (error) {
        console.error("Error fetching messages:", error);
      }
    };
    fetchMessages();
  }, [chatId]);

  const loadMoreMessages = async () => {
    if (!chatId || !nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);

    // Save current scroll height to maintain position after loading
    const container = document.getElementById("message-container");
    const prevScrollHeight = container?.scrollHeight || 0;

    try {
      const response = await getChatMessages(chatId, nextCursor);
      const olderMessages = [...response.messages].reverse();
      setMessages((prev) => [...olderMessages, ...prev]);
      setNextCursor(response.nextCursor ?? null);
      setHasMore(!!response.nextCursor);

      // Restore scroll position
      setTimeout(() => {
        if (container) {
          container.scrollTop = container.scrollHeight - prevScrollHeight;
        }
      }, 0);
    } catch (error) {
      console.error("Error loading more messages:", error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // 5. LOGIC: REAL-TIME SOCKET SYNC (Inbound)
  useEffect(() => {
    if (!socket || !chatId) return;

    // Join the specific room for this chat
    socket.emit('join_chat', chatId);

    const handleNewMessage = (message: MessageResponse) => {
      if (message.chatId === chatId) {
        setMessages((prev) => {
          if (prev.find(m => m.id === message.id)) return prev;
          return [...prev, message];
        });
      }
    };

    const handleTypingStart = (data: { chatId: number }) => {
      if (data.chatId === chatId) setIsTyping(true);
    };

    const handleTypingStop = (data: { chatId: number }) => {
      if (data.chatId === chatId) setIsTyping(false);
    };

    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleTypingStart);
    socket.on('user_stopped_typing', handleTypingStop);

    // CLEANUP: Important to remove listeners when chatId changes or component unmounts
    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleTypingStart);
      socket.off('user_stopped_typing', handleTypingStop);
    };
  }, [socket, chatId]);

  // 6. LOGIC: SEND MESSAGE (Outbound)
  const sendMessage = () => {
    if (!input.trim() && !file) return;
    if (!chatId || !socket || !userId) return;

    // Building the DTO (Data Transfer Object)
    const messageData = {
      chatId: chatId,
      senderId: userId,
      content: input,
      messageType: file ? MessageType.Image : MessageType.Text,
      fileUrl: previewUrl || "" // Note: Real file upload logic would go here
    };

    socket.emit('send_message', messageData);

    // Clear local input state
    setInput("");
    setFile(null);
    setPreviewUrl(null);
  };

  // 7. UI HELPERS: SCROLL TO BOTTOM
  const lastMessageId = messages.length > 0 ? messages[messages.length - 1].id : null;

  useEffect(() => {
    // Only scroll to bottom if a NEW message was added to the END of the list
    // OR if user is currently typing
    const chatEnd = document.getElementById("chat-end");
    chatEnd?.scrollIntoView({ behavior: "smooth" });
  }, [lastMessageId, isTyping]);

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    // You could emit 'typing_start' here if implemented on backend
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
    }
  };

  const formatTime = (dateString: string) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getStatusIcon = (status: string) => {
    if (status === MessageStatus.Sent) return "✓";
    if (status === MessageStatus.Delivered || status === MessageStatus.Read) return "✓✓";
    return "";
  };

  return (
    <div
      className="w-2/3 h-full flex flex-col bg-cover bg-center"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Ctext x='10' y='50' font-size='40' fill='%23d4c5b9' opacity='0.1'%3E%3F%3C/text%3E%3C/svg%3E")`,
        backgroundColor: "#e5ded8",
      }}
    >
      <Header userId={userId} selectedUser={selectedUser} />

      {/* Message List Area */}
      <div id="message-container" className="flex-1 overflow-y-auto p-4 space-y-3 flex flex-col font-sans">
        {hasMore && (
          <div className="flex justify-center py-2">
            <button
              onClick={loadMoreMessages}
              disabled={isLoadingMore}
              className="text-xs text-blue-600 hover:underline disabled:text-gray-400"
            >
              {isLoadingMore ? "Loading..." : "Load older messages"}
            </button>
          </div>
        )}
        {(!chatId || messages.length === 0) ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <p>{!chatId ? "Select a chat to start messaging" : "No messages yet."}</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.senderId === userId ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg shadow-sm relative ${msg.senderId === userId ? "bg-green-100" : "bg-white"}`}>

                {/* Render Image if exists */}
                {msg.messageType === MessageType.Image && msg.fileUrl && (
                  <img src={msg.fileUrl} alt="msg" className="w-48 h-48 object-cover rounded mb-2 cursor-pointer" onClick={() => setFullscreenImage(msg.fileUrl!)} />
                )}

                <p className="text-sm break-words whitespace-pre-wrap">{msg.content}</p>

                <div className="text-xs mt-1 flex items-center justify-end gap-1 text-gray-500">
                  <span>{formatTime(msg.createdAt)}</span>
                  {msg.senderId === userId && (
                    <span className={msg.status === MessageStatus.Read ? "text-blue-600" : ""}>
                      {getStatusIcon(msg.status)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}

        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white px-4 py-2 rounded-lg text-xs text-gray-500 animate-pulse">Typing...</div>
          </div>
        )}
        <div id="chat-end" />
      </div>

      {/* Input Section */}
      <div className="p-4 border-t border-gray-300 bg-white">

        {/* File Preview Thumbnail */}
        {previewUrl && (
          <div className="flex items-center justify-between bg-gray-100 p-2 rounded mb-3">
            <img src={previewUrl} alt="Preview" className="h-16 w-16 object-cover rounded" />
            <button onClick={() => { setPreviewUrl(null); setFile(null); }} className="text-red-500 px-2">✕</button>
          </div>
        )}

        <div className="flex items-center gap-3">
          <input id="fileInput" type="file" onChange={handleFileChange} className="hidden" />
          <label htmlFor="fileInput" className="cursor-pointer p-2 hover:bg-gray-100 rounded-full text-gray-600">
            <Plus size={24} />
          </label>

          <input
            type="text"
            value={input}
            onChange={handleTyping}
            onKeyDown={(e) => { if (e.key === "Enter") sendMessage(); }}
            placeholder="Type a message"
            className="flex-1 bg-gray-100 border-0 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />

          <button className="p-2 text-gray-600"><Smile size={24} /></button>

          {input.trim() || file ? (
            <button onClick={sendMessage} className="p-2 text-green-600 hover:bg-gray-100 rounded-full transition-colors">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          ) : (
            <button className="p-2 text-gray-600"><Mic size={24} /></button>
          )}
        </div>
      </div>

      {/* Fullscreen Image Modal */}
      {fullscreenImage && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50" onClick={() => setFullscreenImage(null)}>
          <img src={fullscreenImage} alt="full" className="max-h-[90vh] max-w-[90vw] object-contain" />
        </div>
      )}
    </div>
  );
};

export default ChatScreen;
