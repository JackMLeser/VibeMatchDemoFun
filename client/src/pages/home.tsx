import React, { useState, useEffect } from "react";
import Navigation from "@/components/navigation";
import DiscoverView from "@/components/discover-view";
import MatchesView from "@/components/matches-view";
import ChatsView from "@/components/chats-view";
import ProfileView from "@/components/profile-view";

export type ViewType = "discover" | "matches" | "chats" | "profile";

export default function Home() {
  const [currentView, setCurrentView] = useState<ViewType>("discover");
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const currentGroupId = "06cf01ba-7616-4f1e-b2de-2a0ad579e1b9";

  // Listen for chat switching events
  useEffect(() => {
    const handleSwitchToChat = (event: CustomEvent) => {
      setCurrentView("chats");
      setSelectedChatId(event.detail);
    };

    window.addEventListener(
      "switchToChat",
      handleSwitchToChat as EventListener,
    );
    return () =>
      window.removeEventListener(
        "switchToChat",
        handleSwitchToChat as EventListener,
      );
  }, []);

  return (
    <div className="min-h-screen">
      <Navigation currentView={currentView} onViewChange={setCurrentView} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Pass currentGroupId to DiscoverView */}
        {currentView === "discover" && (
          <DiscoverView currentGroupId={currentGroupId} />
        )}
        {currentView === "matches" && <MatchesView />}
        {currentView === "chats" && (
          <ChatsView currentGroupId={currentGroupId} selectedChatId={selectedChatId} />
        )}
        {currentView === "profile" && <ProfileView />}
      </main>

      {/* Mobile Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2">
        <div className="flex justify-around">
          <button
            onClick={() => setCurrentView("discover")}
            className={`flex flex-col items-center py-2 px-3 ${
              currentView === "discover" ? "text-primary" : "text-gray-600"
            }`}
          >
            <i className="fas fa-compass text-lg mb-1"></i>
            <span className="text-xs">Discover</span>
          </button>
          <button
            onClick={() => setCurrentView("matches")}
            className={`flex flex-col items-center py-2 px-3 ${
              currentView === "matches" ? "text-primary" : "text-gray-600"
            }`}
          >
            <i className="fas fa-heart text-lg mb-1"></i>
            <span className="text-xs">Matches</span>
          </button>
          <button
            onClick={() => setCurrentView("chats")}
            className={`flex flex-col items-center py-2 px-3 relative ${
              currentView === "chats" ? "text-primary" : "text-gray-600"
            }`}
          >
            <i className="fas fa-comments text-lg mb-1"></i>
            <span className="text-xs">Chats</span>
            <span className="absolute -top-1 -right-1 bg-secondary text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
              3
            </span>
          </button>
          <button
            onClick={() => setCurrentView("profile")}
            className={`flex flex-col items-center py-2 px-3 ${
              currentView === "profile" ? "text-primary" : "text-gray-600"
            }`}
          >
            <i className="fas fa-user text-lg mb-1"></i>
            <span className="text-xs">Profile</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
