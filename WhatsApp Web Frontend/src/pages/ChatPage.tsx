import React, { useState } from "react";
import ContactList from "../components/ContactList";
import ChatScreen from "../components/ChatScreen";
import { useAuth } from "../context/Auth";
import Chat from "../components/Chat";

const ChatPage: React.FC = () => {
  const { userId } = useAuth();
  const [selectedUser, setSelectedUser] = useState<number>(0);
  const currentUserId = Number(userId);

  return (
    <div className="flex h-screen relative">
      <ContactList userId={currentUserId} onSelect={setSelectedUser} />
      <Chat selectedUser={selectedUser} userId={currentUserId} />
      {/* <ChatScreen selectedUser={selectedUser} userId={currentUserId} /> */}
      </div>
  );
};

export default ChatPage;
