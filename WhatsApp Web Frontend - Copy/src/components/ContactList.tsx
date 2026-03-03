import React, { useEffect, useState } from "react";
import { MoreVertical, Search } from "lucide-react";
import { useChats } from "../hooks/useChats";
import { fetchAllUsers } from "../services/apis/user.service";
import { UserResponse } from "../interfaces/user.interface";

interface Props {
  userId: number;
  onSelect: (user: number) => void;
}

const ContactList: React.FC<Props> = ({ userId, onSelect }) => {
  const { chats, loading } = useChats();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("All");
  const [hoveredChat, setHoveredChat] = useState<number | null>(null);
  const [onlineUsers] = useState<number[]>([]); // Future implementation

  useEffect(() => {
    const getUsers = async () => {
      try {
        const allUsers = await fetchAllUsers();
        setUsers(allUsers);
      } catch (error) {
        console.error("Error fetching users:", error);
      }
    };
    getUsers();
  }, []);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatTime = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const filteredMessages = chats
    .map((chat) => {
      const otherUserId = chat.userAId === userId ? chat.userBId : chat.userAId;
      const otherUser = users.find((u) => u.id === otherUserId);

      return {
        id: chat.id,
        otherUserId,
        name: otherUser ? otherUser.username : `User ${otherUserId}`,
        avatar: `https://i.pravatar.cc/150?u=${otherUserId}`,
        lastMessage: "Tap to chat",
        time: chat.updatedAt,
        unreadCount: 0,
        isRead: true
      };
    })
    .filter((chat) => {
      const matchesSearch = chat.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTab = activeTab === "All" || (activeTab === "Unread" && chat.unreadCount > 0);
      return matchesSearch && matchesTab;
    });

  return (
    <div className="w-1/3 h-full flex flex-col bg-white border-r border-gray-200">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-green-600">WhatsApp</h1>
          <div className="flex gap-3">
            <button className="p-2 hover:bg-gray-100 rounded-full">
              <Search size={20} className="text-gray-600" />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-full">
              <MoreVertical size={20} className="text-gray-600" />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-3 text-gray-400"
          />
          <input
            type="text"
            placeholder="Ask Meta AI or Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-full text-sm focus:outline-none"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mt-3 overflow-x-auto pb-2">
          {["All", "Unread", "Favorites", "Groups"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${activeTab === tab
                ? "bg-green-200 text-green-800"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-8 text-center text-gray-500">
            <p>Loading chats...</p>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p>No chats found</p>
          </div>
        ) : (
          filteredMessages.map((chat) => (
            <div
              key={chat.id}
              onMouseEnter={() => setHoveredChat(chat.id)}
              onMouseLeave={() => setHoveredChat(null)}
              onClick={() => onSelect(chat.otherUserId)}
              className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 flex items-center justify-between group transition-colors"
            >
              {/* Avatar & Info */}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-bold ${onlineUsers.includes(chat.otherUserId)
                      ? "bg-gradient-to-br from-blue-400 to-blue-600"
                      : "bg-gray-400"
                      }`}
                  >
                    {chat.avatar ? (
                      <img
                        src={chat.avatar}
                        alt={chat.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      getInitials(chat.name)
                    )}
                  </div>
                  {/* Online Indicator */}
                  {onlineUsers.includes(chat.otherUserId) && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                  )}
                </div>

                {/* Chat Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline gap-2">
                    <h3
                      className={`font-semibold text-gray-900 truncate ${chat.unreadCount > 0 ? "font-bold" : ""
                        }`}
                    >
                      {chat.name}
                    </h3>
                    <span
                      className={`text-xs flex-shrink-0 ${chat.unreadCount > 0
                        ? "text-gray-900 font-semibold"
                        : "text-gray-500"
                        }`}
                    >
                      {formatTime(chat.time)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <p className="text-sm text-gray-600 truncate flex items-center gap-1">
                      {chat.lastMessage}
                    </p>
                    {chat.unreadCount > 0 && (
                      <div className="flex-shrink-0 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {chat.unreadCount > 99 ? "99+" : chat.unreadCount}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Button on Hover */}
              {hoveredChat === chat.id && (
                <button className="flex-shrink-0 p-2 hover:bg-gray-200 rounded-full ml-2">
                  <MoreVertical size={18} className="text-gray-600" />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ContactList;
