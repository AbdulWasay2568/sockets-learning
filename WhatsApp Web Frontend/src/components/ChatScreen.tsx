import React, { useEffect, useState } from "react";
import Header from "./Header";
import { Plus, Smile, Mic } from "lucide-react";
import { useChatMessages } from "../hooks/useChatMessages";
import { useMessageActions } from "../hooks/useMessageActions";
import { useChats } from "../hooks/useChats";
import { MessageType, MessageStatus } from "../interfaces/message.interface";

interface Props {
  userId: number;
  selectedUser: number;
}

const ChatScreen: React.FC<Props> = ({ userId, selectedUser }) => {
  const { chats } = useChats();

  const activeChat = chats.find(c =>
    (c.userAId === userId && c.userBId === selectedUser) ||
    (c.userAId === selectedUser && c.userBId === userId)
  );

  const chatId = activeChat?.id || null;
  const { messages } = useChatMessages(chatId);
  const { handleMessageSend } = useMessageActions(chatId);

  const [input, setInput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const [uploading] = useState(false);
  const [isTyping] = useState(false);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    const chatEnd = document.getElementById("chat-end");
    chatEnd?.scrollIntoView({ behavior: "smooth" });
  };

  const sendMessage = () => {
    if (!input.trim() && !file) return;

    if (file) {
      console.log("File uploads not yet implemented");
      return;
    }

    handleMessageSend({
      chatId: chatId!,
      senderId: userId,
      content: input,
      messageType: MessageType.Text,
    });

    setInput("");
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      const url = URL.createObjectURL(selectedFile);
      setPreviewUrl(url);
    }
  };

  const formatTime = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case MessageStatus.Sent:
        return "✓";
      case MessageStatus.Delivered:
        return "✓✓";
      case MessageStatus.Read:
        return "✓✓";
      default:
        return "";
    }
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

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 flex flex-col font-sans">
        {(!chatId || messages.length === 0) ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <p>{!chatId ? "Select a chat to start messaging" : "No messages yet. Start a conversation!"}</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.senderId === userId ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg shadow-sm relative group ${msg.senderId === userId
                  ? "bg-green-100 text-gray-900 rounded-bl-2xl rounded-br-lg"
                  : "bg-white text-gray-900 rounded-tl-lg rounded-tr-2xl"
                  }`}
              >
                {/* Image */}
                {msg.messageType === MessageType.Image && msg.fileUrl && (
                  <img
                    src={msg.fileUrl}
                    alt="message"
                    className="w-48 h-48 object-cover cursor-pointer rounded mb-2"
                    onClick={() => setFullscreenImage(msg.fileUrl!)}
                  />
                )}

                {/* File */}
                {(msg.messageType !== MessageType.Text && msg.messageType !== MessageType.Image) && msg.fileUrl && (
                  <div className="bg-opacity-50 bg-gray-200 p-2 rounded mb-2 text-sm">
                    <a
                      href={msg.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1"
                    >
                      📎 {msg.messageType} file
                    </a>
                  </div>
                )}

                {/* Message Content */}
                <p className="text-sm break-words whitespace-pre-wrap">{msg.content}</p>

                {/* Time & Status */}
                <div
                  className={`text-xs mt-1 flex items-center justify-end gap-1 ${msg.senderId === userId ? "text-gray-600" : "text-gray-500"
                    }`}
                >
                  <span>{formatTime(msg.createdAt)}</span>
                  {msg.senderId === userId && (
                    <span className={msg.status === MessageStatus.Read ? "text-blue-600 font-bold" : ""}>
                      {getStatusIcon(msg.status)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white text-gray-900 px-4 py-2 rounded-lg rounded-tl-lg rounded-tr-2xl">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0.1s" }}
                />
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                />
              </div>
            </div>
          </div>
        )}
        <div id="chat-end" />
      </div>

      {/* Message Input */}
      <div className="p-4 border-t border-gray-300 bg-white">
        {/* File Preview */}
        {previewUrl && (
          <div className="flex items-center justify-between bg-gray-100 p-2 rounded mb-3">
            <img src={previewUrl} alt="Preview" className="h-16 w-16 object-cover rounded" />
            <button
              onClick={() => {
                setPreviewUrl(null);
                setFile(null);
              }}
              className="text-red-500 hover:text-red-700 text-lg font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Uploading State */}
        {uploading && (
          <div className="text-xs text-gray-500 mb-2 flex items-center gap-2">
            <span className="inline-block w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            Uploading...
          </div>
        )}

        {/* Input Bar */}
        <div className="flex items-center gap-3">

          {/* File Input */}
          <input
            id="fileInput"
            type="file"
            onChange={handleFileChange}
            className="hidden"
          />
          <label htmlFor="fileInput" className="cursor-pointer p-2 hover:bg-gray-100 rounded-full text-gray-600 transition-colors">
            <Plus size={24} />
          </label>

          {/* Text Input */}
          <input
            type="text"
            value={input}
            onChange={handleTyping}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Type a message"
            className="flex-1 bg-gray-100 border-0 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />

          {/* Emoji Button */}
          <button className="p-2 hover:bg-gray-100 rounded-full text-gray-600 transition-colors">
            <Smile size={24} />
          </button>

          {/* Send Button - Mic or Send */}
          {input.trim() || file ? (
            <button
              onClick={sendMessage}
              disabled={uploading || !chatId}
              className="p-2 hover:bg-gray-100 rounded-full text-green-600 transition-colors disabled:opacity-50"
            >
              <svg
                className="w-6 h-6"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M16.6915026,12.4744748 L3.50612381,13.2599618 C3.19218622,13.2599618 3.03521743,13.4170592 3.03521743,13.5741566 L1.15159189,20.0151496 C0.8376543,20.8006365 0.99,21.89 1.77946707,22.52 C2.41,22.99 3.50612381,23.1 4.13399899,22.9429026 L21.714504,14.0454487 C22.6563168,13.5741566 23.1272231,12.6315722 22.9702544,11.6889879 L4.13399899,1.15159189 C3.34915502,0.9 2.40734225,1.00636533 1.77946707,1.4776575 C0.994623095,2.10604706 0.837654326,3.0486314 1.15159189,3.99701575 L3.03521743,10.4380088 C3.03521743,10.5950699 3.34915502,10.7521672 3.50612381,10.7521672 L16.6915026,11.5376541 C16.6915026,11.5376541 17.1624089,11.5376541 17.1624089,12.0089462 C17.1624089,12.4744748 16.6915026,12.4744748 16.6915026,12.4744748 Z" />
              </svg>
            </button>
          ) : (
            <button className="p-2 hover:bg-gray-100 rounded-full text-gray-600 transition-colors">
              <Mic size={24} />
            </button>
          )}
        </div>
      </div>

      {/* Fullscreen Image Modal */}
      {fullscreenImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50"
          onClick={() => setFullscreenImage(null)}
        >
          <div
            className="relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setFullscreenImage(null)}
              className="absolute -top-10 right-0 text-white text-3xl font-bold hover:text-gray-300"
            >
              ✕
            </button>
            <img
              src={fullscreenImage}
              alt="full"
              className="max-h-[90vh] max-w-[90vw] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatScreen;
