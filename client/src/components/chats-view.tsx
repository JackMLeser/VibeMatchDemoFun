import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";

interface ChatsViewProps {
  selectedChatId?: string | null;
}

export default function ChatsView({
  selectedChatId: initialSelectedChatId,
}: ChatsViewProps = {}) {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(
    initialSelectedChatId || null,
  );

  // Update selected chat when prop changes
  useEffect(() => {
    if (initialSelectedChatId) {
      setSelectedChatId(initialSelectedChatId);
    }
  }, [initialSelectedChatId]);

  useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      setSelectedChatId(customEvent.detail);
    };

    window.addEventListener("switchToChat", handler);
    return () => window.removeEventListener("switchToChat", handler);
  }, []);

  // Using a sample group ID - in a real app this would come from auth context
  const currentGroupId = "cf4d8cb8-eb6b-4e0a-b699-e4ac312f7601";

  const { data: chats = [], isLoading } = useQuery({
    queryKey: ["/api/chats", currentGroupId],
    queryFn: () =>
      fetch(`/api/chats/${currentGroupId}`).then((res) => res.json()),
  });

  const { data: messages = [] } = useQuery({
    queryKey: ["/api/chats", selectedChatId, "messages"],
    queryFn: () =>
      selectedChatId
        ? fetch(`/api/chats/${selectedChatId}/messages`).then((res) =>
            res.json(),
          )
        : [],
    enabled: !!selectedChatId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-4xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Loading your chats...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex">
      {/* Chat List Sidebar */}
      <div className="w-1/3 bg-white border-r border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Your Chats</h2>
          <p className="text-sm text-gray-600">
            {chats.length} active conversations
          </p>
        </div>

        <div className="overflow-y-auto">
          {chats.length === 0 ? (
            <div className="p-4 text-center">
              <i className="fas fa-comments text-4xl text-gray-300 mb-3"></i>
              <p className="text-gray-600">No active chats yet</p>
              <p className="text-sm text-gray-500">
                Confirm matches to start chatting!
              </p>
            </div>
          ) : (
            chats.map((chat: any) => (
              <div
                key={chat.id}
                onClick={() => setSelectedChatId(chat.id)}
                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                  selectedChatId === chat.id
                    ? "bg-blue-50 border-l-4 border-l-blue-500"
                    : ""
                }`}
              >
                <div className="flex items-center space-x-3">
                  <img
                    src={
                      chat.otherGroup?.imageUrl ||
                      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100"
                    }
                    alt={chat.otherGroup?.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">
                      {chat.otherGroup?.name}
                    </h3>
                    <p className="text-sm text-gray-600 truncate">
                      {chat.lastMessage?.content || "No messages yet"}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-gray-500">
                        {chat.lastMessage?.createdAt
                          ? new Date(
                              chat.lastMessage.createdAt,
                            ).toLocaleDateString()
                          : ""}
                      </span>
                      {chat.unreadCount > 0 && (
                        <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1">
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 flex flex-col">
        {selectedChatId ? (
          <>
            {/* Chat Header */}
            <div className="p-4 bg-white border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img
                    src={
                      chats.find((c: any) => c.id === selectedChatId)
                        ?.otherGroup?.imageUrl ||
                      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100"
                    }
                    alt="Group"
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {
                        chats.find((c: any) => c.id === selectedChatId)
                          ?.otherGroup?.name
                      }
                    </h3>
                    <p className="text-sm text-gray-600">
                      {
                        chats.find((c: any) => c.id === selectedChatId)
                          ?.otherGroup?.memberCount
                      }{" "}
                      members
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                    <i className="fas fa-phone"></i>
                  </button>
                  <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                    <i className="fas fa-video"></i>
                  </button>
                  <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                    <i className="fas fa-ellipsis-v"></i>
                  </button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message: any) => (
                <div key={message.id}>
                  {message.type === "venue_suggestion" ? (
                    /* Venue Suggestion Card */
                    <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
                      <div className="flex items-start space-x-3">
                        <div className="bg-purple-100 p-2 rounded-full">
                          <i className="fas fa-map-marker-alt text-purple-600"></i>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-purple-800 font-medium mb-2">
                            <i className="fas fa-robot mr-1"></i>
                            GroupSync Venue Suggestion
                          </p>
                          <p className="text-gray-700 mb-3">
                            {message.content}
                          </p>

                          {message.metadata && (
                            <div className="bg-white rounded-lg p-3 border border-purple-200">
                              <div className="flex items-center space-x-3">
                                <img
                                  src={
                                    message.metadata.venueImage ||
                                    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100"
                                  }
                                  alt={message.metadata.venueName}
                                  className="w-12 h-12 rounded-lg object-cover"
                                />
                                <div className="flex-1">
                                  <h4 className="font-medium text-gray-900">
                                    {message.metadata.venueName}
                                  </h4>
                                  <div className="flex items-center space-x-2 mt-1">
                                    <div className="flex items-center">
                                      <i className="fas fa-star text-yellow-400 text-sm"></i>
                                      <span className="text-sm text-gray-600 ml-1">
                                        {message.metadata.venueRating}/50
                                      </span>
                                    </div>
                                    <span className="text-gray-300">•</span>
                                    <span className="text-sm text-gray-600">
                                      {message.metadata.venueDistance}km away
                                    </span>
                                    <span className="text-gray-300">•</span>
                                    <span className="text-sm text-purple-600">
                                      {message.metadata.venueType}
                                    </span>
                                  </div>
                                </div>
                                <button className="bg-purple-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-purple-700 transition-colors">
                                  <i className="fas fa-external-link-alt mr-1"></i>
                                  View
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Regular Message */
                    <div
                      className={`flex ${message.groupId === currentGroupId ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          message.groupId === currentGroupId
                            ? "bg-blue-500 text-white"
                            : "bg-gray-200 text-gray-900"
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                        <p
                          className={`text-xs mt-1 ${
                            message.groupId === currentGroupId
                              ? "text-blue-100"
                              : "text-gray-500"
                          }`}
                        >
                          {new Date(message.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Message Input */}
            <div className="p-4 bg-white border-t border-gray-200">
              <div className="flex items-center space-x-3">
                <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                  <i className="fas fa-plus"></i>
                </button>
                <div className="flex-1 relative">
                  <input
                    type="text"
                    placeholder="Type a message..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button className="absolute right-2 top-2 text-gray-600 hover:text-gray-900">
                    <i className="fas fa-smile"></i>
                  </button>
                </div>
                <button className="bg-blue-500 text-white p-2 rounded-lg hover:bg-blue-600 transition-colors">
                  <i className="fas fa-paper-plane"></i>
                </button>
              </div>
            </div>
          </>
        ) : (
          /* No Chat Selected */
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <i className="fas fa-comments text-6xl text-gray-300 mb-4"></i>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Select a chat to start messaging
              </h3>
              <p className="text-gray-600">
                Choose a conversation from the sidebar to view messages
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
