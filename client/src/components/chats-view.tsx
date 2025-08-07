import { useQuery } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import { useWebSocket } from "@/lib/websocket";
import type { Message } from "@shared/schema";

interface ChatData {
  id: string;
  otherGroup: {
    id: string;
    name: string;
    imageUrl?: string;
    memberCount: number;
    isOnline: boolean;
  };
  lastMessage?: Message;
  unreadCount: number;
}

export default function ChatsView() {
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Mock current group ID
  const currentGroupId = "current-group-id";

  const { data: chats, isLoading } = useQuery<ChatData[]>({
    queryKey: ["/api/chats", currentGroupId],
  });

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["/api/chats", selectedChat, "messages"],
    enabled: !!selectedChat,
  });

  const { sendMessage, isConnected } = useWebSocket(selectedChat);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedChat) return;

    sendMessage({
      type: "send_message",
      groupId: currentGroupId,
      senderName: "You", // This would come from user context
      senderAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100",
      content: messageInput,
      messageType: "text"
    });

    setMessageInput("");
  };

  const selectedChatData = chats?.find(chat => chat.id === selectedChat);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
        <div className="lg:col-span-1 bg-gray-300 rounded-xl animate-pulse"></div>
        <div className="lg:col-span-2 bg-gray-300 rounded-xl animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
      {/* Chat List */}
      <div className="lg:col-span-1">
        <div className="bg-white rounded-xl shadow-sm h-full overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Active Chats</h3>
          </div>
          <div className="overflow-y-auto h-full">
            {chats?.map((chat) => (
              <div 
                key={chat.id}
                onClick={() => setSelectedChat(chat.id)}
                className={`chat-item p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                  selectedChat === chat.id ? "active" : ""
                }`}
              >
                <div className="flex items-center space-x-3">
                  <img 
                    src={chat.otherGroup.imageUrl} 
                    alt={chat.otherGroup.name} 
                    className="w-12 h-12 rounded-lg object-cover" 
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {chat.otherGroup.name}
                      </h4>
                      <span className="text-xs text-gray-500">
                        {chat.lastMessage ? "2m ago" : ""}
                      </span>
                    </div>
                    {chat.lastMessage && (
                      <p className="text-sm text-gray-600 truncate">
                        {chat.lastMessage.content}
                      </p>
                    )}
                    {chat.unreadCount > 0 && (
                      <span className="bg-secondary text-white text-xs rounded-full w-5 h-5 flex items-center justify-center mt-1">
                        {chat.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {chats?.length === 0 && (
              <div className="p-8 text-center">
                <i className="fas fa-comments text-3xl text-gray-300 mb-4"></i>
                <p className="text-gray-600">No active chats yet</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chat Window */}
      <div className="lg:col-span-2">
        <div className="bg-white rounded-xl shadow-sm h-full flex flex-col">
          {selectedChat && selectedChatData ? (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <div className="flex items-center space-x-3">
                  <img 
                    src={selectedChatData.otherGroup.imageUrl} 
                    alt={selectedChatData.otherGroup.name} 
                    className="w-10 h-10 rounded-lg object-cover" 
                  />
                  <div>
                    <h3 className="font-medium text-gray-900">{selectedChatData.otherGroup.name}</h3>
                    <p className="text-sm text-gray-500">
                      {selectedChatData.otherGroup.memberCount} members • {
                        isConnected ? "Online" : "Connecting..."
                      }
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                    <i className="fas fa-map-marker-alt"></i>
                  </button>
                  <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                    <i className="fas fa-info-circle"></i>
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messagesLoading ? (
                  <div className="flex justify-center">
                    <i className="fas fa-spinner fa-spin text-gray-400"></i>
                  </div>
                ) : (
                  messages?.map((message) => {
                    const isOwnMessage = message.groupId === currentGroupId;
                    
                    if (message.type === "venue_suggestion") {
                      return (
                        <div key={message.id} className="venue-suggestion bg-gradient-to-r from-primary/10 to-secondary/10 rounded-xl p-4 mb-4">
                          <div className="flex items-center space-x-2 mb-2">
                            <i className="fas fa-magic text-primary"></i>
                            <span className="text-sm font-medium text-gray-700">Venue Suggestion</span>
                          </div>
                          <div className="bg-white rounded-lg p-3">
                            <div className="flex items-center space-x-3">
                              <img 
                                src={message.metadata?.venueImage} 
                                alt={message.metadata?.venueName} 
                                className="w-16 h-16 rounded-lg object-cover" 
                              />
                              <div className="flex-1">
                                <h4 className="font-medium text-gray-900">{message.metadata?.venueName}</h4>
                                <p className="text-sm text-gray-600">{message.content}</p>
                                <div className="flex items-center space-x-2 mt-1">
                                  <span className="text-xs bg-accent/10 text-accent px-2 py-1 rounded-full">
                                    {message.metadata?.venueType}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    ⭐ {((message.metadata?.venueRating || 0) / 10).toFixed(1)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div 
                        key={message.id} 
                        className={`flex items-start space-x-3 ${isOwnMessage ? "flex-row-reverse" : ""}`}
                      >
                        <img 
                          src={message.senderAvatar ?? ""} 
                          alt={message.senderName} 
                          className="w-8 h-8 rounded-full object-cover" 
                        />
                        <div className={`flex-1 ${isOwnMessage ? "text-right" : ""}`}>
                          <div className={`flex items-center space-x-2 mb-1 ${isOwnMessage ? "justify-end" : ""}`}>
                            <span className="text-sm font-medium text-gray-900">{message.senderName}</span>
                            <span className="text-xs text-gray-500">
                              {new Date(message.createdAt!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <div className={`rounded-xl p-3 max-w-md ${
                            isOwnMessage 
                              ? "bg-primary text-white rounded-tr-md ml-auto" 
                              : "bg-gray-100 rounded-tl-md"
                          }`}>
                            <p className="text-sm">{message.content}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="border-t border-gray-200 p-4">
                <div className="flex items-center space-x-3">
                  <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                    <i className="fas fa-paperclip"></i>
                  </button>
                  <input 
                    type="text" 
                    placeholder="Type your message..." 
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                    className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-transparent" 
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!messageInput.trim() || !isConnected}
                    className="bg-primary text-white p-2 rounded-lg hover:bg-primary/90 disabled:opacity-50"
                  >
                    <i className="fas fa-paper-plane"></i>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <i className="fas fa-comments text-4xl text-gray-300 mb-4"></i>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a chat to start messaging</h3>
                <p className="text-gray-600">Choose from your active conversations on the left</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}