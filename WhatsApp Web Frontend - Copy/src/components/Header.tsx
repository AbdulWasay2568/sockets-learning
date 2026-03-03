import React, { useState, useEffect } from "react";
import { Search, MoreVertical } from "lucide-react";
import { getUserById } from "../services/apis/user.service";
import { UserResponse } from "../interfaces/user.interface";

interface Props {
  userId: number;
  selectedUser: number;
}

const Header: React.FC<Props> = ({ userId, selectedUser }) => {
  const [selectedUserData, setSelectedUserData] = useState<UserResponse | null>(null);
  const [isOnline] = useState(false);

  useEffect(() => {
    if (selectedUser <= 0) {
      setSelectedUserData(null);
      return;
    }

    const fetchUserData = async () => {
      try {
        const userData = await getUserById(selectedUser);
        setSelectedUserData(userData);
      } catch (err) {
        console.error("Failed to fetch user data:", err);
        setSelectedUserData(null);
      }
    };

    fetchUserData();
  }, [selectedUser]);

  if (selectedUser <= 0) {
    return (
      <div className="h-16 border-b border-gray-200 bg-white flex items-center px-6 py-4 shadow-sm">
        <p className="text-gray-400 text-sm italic">Select a contact to start chatting</p>
      </div>
    );
  }

  const avatarUrl = `https://i.pravatar.cc/150?u=${selectedUser}`;

  return (
    <div className="h-16 border-b border-gray-200 bg-white flex justify-between items-center px-6 py-4 shadow-sm">
      {/* Left: User Info */}
      <div className="flex items-center gap-4 flex-1">
        <div className="relative">
          <img
            src={avatarUrl}
            alt={selectedUserData?.username || "User"}
            className="w-12 h-12 rounded-full object-cover border border-gray-100"
          />
          {isOnline && (
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
          )}
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900 leading-tight">
            {selectedUserData?.username || `User ${selectedUser}`}
          </h2>
          <p className="text-xs text-green-600 font-medium">
            {isOnline ? "Online" : "Last seen recently"}
          </p>
        </div>
      </div>

      {/* Right: Action Buttons */}
      <div className="flex items-center gap-1">
        {/* Search Button */}
        <button className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600">
          <Search size={20} />
        </button>

        {/* More Options */}
        <button className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600">
          <MoreVertical size={20} />
        </button>
      </div>
    </div>
  );
};

export default Header;
