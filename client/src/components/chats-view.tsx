import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useMemo } from "react";
import { useWebSocket } from "@/lib/websocket";
import { Trash2 } from "lucide-react";

interface ChatsViewProps {
  currentGroupId: string;
  selectedChatId?: string | null;
}

export default function ChatsView({
  currentGroupId,
  selectedChatId: initialSelectedChatId,
}: ChatsViewProps) {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(
    initialSelectedChatId || null,
  );
  const [messageInput, setMessageInput] = useState<string>("");
  const [liveMessages, setLiveMessages] = useState<any[]>([]);
  const queryClient = useQueryClient();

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

  const { data: chats = [], isLoading, refetch: refetchChats } = useQuery({
    queryKey: ["/api/chats", currentGroupId],
    queryFn: () =>
      fetch(`/api/chats/${currentGroupId}`).then((res) => res.json()),
    staleTime: 0,
    refetchInterval: 3000,
    refetchOnWindowFocus: true,
  });

  // Load current group to compute vibes if needed for fallback venue suggestions
  const { data: currentGroup } = useQuery({
    queryKey: ["/api/groups", currentGroupId],
    queryFn: () => fetch(`/api/groups/${currentGroupId}`).then((r) => r.json()),
    enabled: !!currentGroupId,
  });

  // Auto-select first chat when none is selected
  useEffect(() => {
    if (!selectedChatId && chats.length > 0) {
      setSelectedChatId(chats[0].id);
    }
  }, [chats, selectedChatId]);

  // Listen for external refresh event (after connecting)
  useEffect(() => {
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
      refetchChats();
    };
    window.addEventListener("refreshChats", refresh);
    window.addEventListener("switchToChat", refresh as EventListener);
    return () => {
      window.removeEventListener("refreshChats", refresh);
      window.removeEventListener("switchToChat", refresh as EventListener);
    };
  }, [queryClient, refetchChats]);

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

  // Ensure venue suggestions exist when a chat is opened
  useEffect(() => {
    if (!selectedChatId) return;
    (async () => {
      try {
        await fetch(`/api/chats/${selectedChatId}/ensure-venue-suggestions`, {
          method: "POST",
        });
        // Refetch chats to update preview
        await refetchChats();
        // Refetch messages to get suggestions and update view
        const refreshed = await fetch(`/api/chats/${selectedChatId}/messages`).then((r) => r.json());
        if (Array.isArray(refreshed)) setLiveMessages(refreshed);
      } catch (_) {
        // ignore
      }
    })();
  }, [selectedChatId, refetchChats]);

  // Seed live messages when chat changes or initial fetch completes
  useEffect(() => {
    setLiveMessages(Array.isArray(messages) ? messages : []);
  }, [selectedChatId, messages]);

  // WebSocket for real-time chat
  const { isConnected, sendMessage } = useWebSocket(selectedChatId, (incoming) => {
    if (incoming?.type === "new_message" && incoming.message?.chatRoomId === selectedChatId) {
      setLiveMessages((prev) => [...prev, incoming.message]);
    }
  });

  const handleSend = () => {
    const content = messageInput.trim();
    if (!content || !selectedChatId) return;
    sendMessage({
      type: "send_message",
      groupId: currentGroupId,
      senderName: "You",
      // send undefined for optional field to pass schema parse
      senderAvatar: undefined,
      content,
      messageType: "text",
      metadata: undefined,
    });
    setMessageInput("");
  };

  // Extract venue suggestions from messages for prominent display
  const venueSuggestions = useMemo(() => {
    const unique = new Map<string, any>();
    for (const m of liveMessages) {
      if (m?.type === "venue_suggestion" && m?.metadata?.venueId) {
        if (!unique.has(m.metadata.venueId)) unique.set(m.metadata.venueId, m);
      }
    }
    // Show up to 3, most recent first
    return Array.from(unique.values()).slice(-3).reverse();
  }, [liveMessages]);

  const refreshVenueSuggestions = async () => {
    if (!selectedChatId) return;
    try {
      await fetch(`/api/chats/${selectedChatId}/ensure-venue-suggestions`, { method: "POST" });
      const refreshed = await fetch(`/api/chats/${selectedChatId}/messages`).then((r) => r.json());
      if (Array.isArray(refreshed)) setLiveMessages(refreshed);
    } catch (_) {
      // ignore
    }
  };

  // Fallback: fetch venue recommendations directly if no suggestion messages yet
  const selectedChat = chats.find((c: any) => c.id === selectedChatId);
  const vibesParam = useMemo(() => {
    const v1 = currentGroup?.vibe;
    const v2 = selectedChat?.otherGroup?.vibe;
    return [v1, v2].filter(Boolean).join(",");
  }, [currentGroup?.vibe, selectedChat?.otherGroup?.vibe]);

  const { data: fallbackVenues = [] } = useQuery({
    queryKey: ["/api/venues", vibesParam],
    queryFn: () => fetch(`/api/venues${vibesParam ? `?vibes=${encodeURIComponent(vibesParam)}` : ""}`).then((r) => r.json()),
    enabled: !!vibesParam && venueSuggestions.length === 0,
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

  // Use server truth to avoid phantom re-appearing chats after delete
  const chatsForList = chats;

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
          {chatsForList.length === 0 ? (
            <div className="p-4 text-center">
              <i className="fas fa-comments text-4xl text-gray-300 mb-3"></i>
              <p className="text-gray-600">No active chats yet</p>
              <p className="text-sm text-gray-500">
                Confirm matches to start chatting!
              </p>
            </div>
          ) : (
            chatsForList.map((chat: any) => (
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
                      {chat.otherGroup?.name || "New match"}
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
                  <button
                    className="text-red-500 hover:text-red-600"
                    title="Delete chat"
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (!confirm("Delete this chat?")) return;
                      await fetch(`/api/chats/${chat.id}`, { method: "DELETE" });
                      // Optimistically remove from cache for this group
                      queryClient.setQueryData(["/api/chats", currentGroupId], (old: any[] | undefined) =>
                        Array.isArray(old) ? old.filter((c) => c.id !== chat.id) : old
                      );
                      // Invalidate exact key to refetch
                      queryClient.invalidateQueries({ queryKey: ["/api/chats", currentGroupId] });
                      if (selectedChatId === chat.id) setSelectedChatId(null);
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
              {liveMessages.map((message: any) => (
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
                                  
                                  {/* Confirmation Status */}
                                  <div className="mt-2 flex items-center space-x-2">
                                    <div className="flex items-center space-x-1">
                                      <div className={`w-2 h-2 rounded-full ${message.metadata.group1Confirmed ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                                      <span className="text-xs text-gray-600">Group 1</span>
                                    </div>
                                    <div className="flex items-center space-x-1">
                                      <div className={`w-2 h-2 rounded-full ${message.metadata.group2Confirmed ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                                      <span className="text-xs text-gray-600">Group 2</span>
                                    </div>
                                  </div>
                                </div>
                                
                                {/* Confirm Button */}
                                <button 
                                  onClick={async () => {
                                    try {
                                      const response = await fetch(`/api/messages/${message.id}/confirm-venue`, {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ groupId: currentGroupId }),
                                      });
                                      
                                      if (response.ok) {
                                        const result = await response.json();
                                        if (result.isFullyConfirmed) {
                                          // Refetch messages to show confirmation message
                                          const refreshed = await fetch(`/api/chats/${selectedChatId}/messages`).then((r) => r.json());
                                          if (Array.isArray(refreshed)) setLiveMessages(refreshed);
                                        } else {
                                          // Update the message in liveMessages
                                          setLiveMessages(prev => prev.map(m => 
                                            m.id === message.id 
                                              ? { ...m, metadata: result.message.metadata }
                                              : m
                                          ));
                                        }
                                      }
                                    } catch (error) {
                                      console.error('Failed to confirm venue:', error);
                                    }
                                  }}
                                  disabled={message.metadata.confirmedBy?.includes(currentGroupId)}
                                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                    message.metadata.confirmedBy?.includes(currentGroupId)
                                      ? 'bg-green-100 text-green-700 cursor-not-allowed'
                                      : 'bg-purple-600 text-white hover:bg-purple-700'
                                  }`}
                                >
                                  {message.metadata.confirmedBy?.includes(currentGroupId) ? (
                                    <>
                                      <i className="fas fa-check mr-1"></i>
                                      Confirmed
                                    </>
                                  ) : (
                                    <>
                                      <i className="fas fa-check mr-1"></i>
                                      Confirm Venue
                                    </>
                                  )}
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

            {/* Venue Suggestions (prominent) */}
            <div className="p-4 bg-white border-t border-gray-200">
              {(venueSuggestions.length > 0 || fallbackVenues.length > 0) && (
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-gray-700">Suggested venues</h4>
                    <button
                      onClick={refreshVenueSuggestions}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Refresh
                    </button>
                  </div>
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {venueSuggestions.map((m: any) => (
                      <div key={m.metadata.venueId} className="min-w-[220px] bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              m.metadata.venueImage ||
                              "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100"
                            }
                            alt={m.metadata.venueName}
                            className="w-12 h-12 rounded-md object-cover cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={async () => {
                              try {
                                // Send venue as a new venue suggestion message
                                const response = await fetch(`/api/chats/${selectedChatId}/send-venue-suggestion`, {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    venueId: m.metadata.venueId,
                                    venueName: m.metadata.venueName,
                                    venueImage: m.metadata.venueImage,
                                    venueRating: m.metadata.venueRating,
                                    venueDistance: m.metadata.venueDistance,
                                    venueType: m.metadata.venueType,
                                  }),
                                });
                                
                                if (response.ok) {
                                  // Refetch messages to show the new venue suggestion
                                  const refreshed = await fetch(`/api/chats/${selectedChatId}/messages`).then((r) => r.json());
                                  if (Array.isArray(refreshed)) setLiveMessages(refreshed);
                                }
                              } catch (error) {
                                console.error('Failed to send venue suggestion:', error);
                              }
                            }}
                            title="Click to send this venue as a suggestion to the chat"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-gray-900 truncate">{m.metadata.venueName}</div>
                            <div className="text-xs text-gray-600 truncate">
                              <span>{m.metadata.venueType}</span>
                              {typeof m.metadata.venueDistance === "number" && (
                                <>
                                  <span className="mx-1 text-gray-300">•</span>
                                  <span>{m.metadata.venueDistance} mi</span>
                                </>
                              )}
                            </div>
                            {typeof m.metadata.venueRating === "number" && (
                              <div className="text-xs text-gray-600">⭐ {(m.metadata.venueRating / 10).toFixed(1)}</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {venueSuggestions.length === 0 && fallbackVenues.map((v: any) => (
                      <div key={v.id} className="min-w-[220px] bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              v.imageUrl ||
                              "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100"
                            }
                            alt={v.name}
                            className="w-12 h-12 rounded-md object-cover cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={async () => {
                              try {
                                // Send venue as a new venue suggestion message
                                const response = await fetch(`/api/chats/${selectedChatId}/send-venue-suggestion`, {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    venueId: v.id,
                                    venueName: v.name,
                                    venueImage: v.imageUrl,
                                    venueRating: v.rating,
                                    venueDistance: v.distance,
                                    venueType: v.categories?.[0],
                                  }),
                                });
                                
                                if (response.ok) {
                                  // Refetch messages to show the new venue suggestion
                                  const refreshed = await fetch(`/api/chats/${selectedChatId}/messages`).then((r) => r.json());
                                  if (Array.isArray(refreshed)) setLiveMessages(refreshed);
                                }
                              } catch (error) {
                                console.error('Failed to send venue suggestion:', error);
                              }
                            }}
                            title="Click to send this venue as a suggestion to the chat"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-gray-900 truncate">{v.name}</div>
                            <div className="text-xs text-gray-600 truncate">
                              <span>{v.categories?.[0]}</span>
                              {typeof v.distance === "number" && (
                                <>
                                  <span className="mx-1 text-gray-300">•</span>
                                  <span>{v.distance} mi</span>
                                </>
                              )}
                            </div>
                            {typeof v.rating === "number" && (
                              <div className="text-xs text-gray-600">⭐ {(v.rating / 10).toFixed(1)}</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Message Input */}
              <div className="flex items-center space-x-3">
                <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                  <i className="fas fa-plus"></i>
                </button>
                <div className="flex-1 relative">
                   <input
                    type="text"
                    placeholder="Type a message..."
                     className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                     value={messageInput}
                     onChange={(e) => setMessageInput(e.target.value)}
                     onKeyDown={(e) => {
                       if (e.key === "Enter") {
                         e.preventDefault();
                         handleSend();
                       }
                     }}
                  />
                  <button className="absolute right-2 top-2 text-gray-600 hover:text-gray-900">
                    <i className="fas fa-smile"></i>
                  </button>
                </div>
                <button onClick={handleSend} className="bg-blue-500 text-white p-2 rounded-lg hover:bg-blue-600 transition-colors" disabled={!isConnected || !selectedChatId}>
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
