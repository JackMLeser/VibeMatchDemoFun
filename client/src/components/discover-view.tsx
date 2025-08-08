import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { Group } from "@shared/schema";
import GroupCard from "./group-card";
import GroupCreationForm from "./group-creation-form";

type DiscoverViewProps = {
  currentGroupId: string;
};

export default function DiscoverView({ currentGroupId }: DiscoverViewProps) {
  const [vibeFilter, setVibeFilter] = useState("All Vibes");
  const [sizeFilter, setSizeFilter] = useState("Group Size");
  const [distanceFilter, setDistanceFilter] = useState("Distance");
  const [showCreationForm, setShowCreationForm] = useState(false);

  const { data: groups, isLoading } = useQuery<Group[]>({
    queryKey: ["/api/groups"],
  });

  const filteredGroups = groups?.filter((group) => {
    if (vibeFilter !== "All Vibes" && group.vibe !== vibeFilter) return false;
    if (sizeFilter !== "Group Size") {
      const [min, max] =
        sizeFilter === "2-3 people"
          ? [2, 3]
          : sizeFilter === "4-6 people"
            ? [4, 6]
            : [7, 100];
      if (group.memberCount < min || group.memberCount > max) return false;
    }
    if (distanceFilter !== "Distance") {
      const maxDistance =
        distanceFilter === "Within 5 miles"
          ? 5
          : distanceFilter === "Within 10 miles"
            ? 10
            : 25;
      if (group.distanceAway && group.distanceAway > maxDistance) return false;
    }
    return true;
  });

  const handleConnect = async (targetGroupId: string) => {
    try {
      // 1) Create a match (pending is fine; we’ll confirm both sides next)
      const createRes = await fetch(`/api/matches`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          group1Id: currentGroupId,
          group2Id: targetGroupId,
          compatibilityScore: 85,
          status: "pending",
        }),
      });

      if (!createRes.ok) {
        const t = await createRes.text();
        throw new Error(`Create match failed: ${t}`);
      }
      const createdMatch = await createRes.json(); // { id, ... }

      // 2) Confirm both sides to trigger chat creation on the server
      await fetch(`/api/matches/${createdMatch.id}/confirm`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId: currentGroupId }),
      });

      await fetch(`/api/matches/${createdMatch.id}/confirm`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId: targetGroupId }),
      });

      // 3) Load chats and jump to the one for this match
      const chatRes = await fetch(`/api/chats/${currentGroupId}`);
      const chats = await chatRes.json();
      const chat = chats.find((c: any) => c?.match?.id === createdMatch.id);

      if (chat) {
        window.dispatchEvent(
          new CustomEvent("switchToChat", { detail: chat.id }),
        );
      } else {
        // tiny retry; sometimes the server is a tick behind
        setTimeout(async () => {
          const r = await fetch(`/api/chats/${currentGroupId}`);
          const cs = await r.json();
          const ch = cs.find((c: any) => c?.match?.id === createdMatch.id);
          if (ch) {
            window.dispatchEvent(
              new CustomEvent("switchToChat", { detail: ch.id }),
            );
          } else {
            alert("Chat wasn’t ready yet. Try opening the Chats tab manually.");
          }
        }, 300);
      }
    } catch (err) {
      console.error("❌ connect error:", err);
      alert("Something went wrong during connection.");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-1/2 mx-auto"></div>
          <div className="h-4 bg-gray-300 rounded w-3/4 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {showCreationForm ? (
        <div>
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setShowCreationForm(false)}
              className="flex items-center text-gray-600 hover:text-gray-900"
            >
              <i className="fas fa-arrow-left mr-2"></i>
              Back to Discovery
            </button>
          </div>
          <GroupCreationForm onSuccess={() => setShowCreationForm(false)} />
        </div>
      ) : (
        <>
          {/* Hero Section */}
          <div className="text-center mb-8">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Find Your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
                Group Match
              </span>
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-6">
              Connect with like-minded groups, share experiences, and discover
              amazing venues together.
            </p>
            <button
              onClick={() => setShowCreationForm(true)}
              className="bg-primary text-white px-6 py-3 rounded-lg font-medium hover:bg-primary/90 transition-colors"
            >
              <i className="fas fa-plus mr-2"></i>
              Create Your Group
            </button>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex items-center space-x-2">
                <i className="fas fa-filter text-gray-400"></i>
                <span className="font-medium text-gray-700">Filters:</span>
              </div>
              <select
                value={vibeFilter}
                onChange={(e) => setVibeFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option>All Vibes</option>
                <option>Chill</option>
                <option>Energetic</option>
                <option>Adventure</option>
                <option>Creative</option>
                <option>Social</option>
              </select>
              <select
                value={sizeFilter}
                onChange={(e) => setSizeFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option>Group Size</option>
                <option>2-3 people</option>
                <option>4-6 people</option>
                <option>7+ people</option>
              </select>
              <select
                value={distanceFilter}
                onChange={(e) => setDistanceFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option>Distance</option>
                <option>Within 5 miles</option>
                <option>Within 10 miles</option>
                <option>Within 25 miles</option>
              </select>
            </div>
          </div>

          {/* Group Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGroups?.map((group) => (
              <GroupCard
                key={group.id}
                group={group}
                currentGroupId={currentGroupId} // ← add this
                onConnect={handleConnect}
              />
            ))}
          </div>

          {/* Load More Button */}
          <div className="text-center mt-8">
            <button className="bg-white border border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors">
              <i className="fas fa-spinner mr-2"></i>
              Load More Groups
            </button>
          </div>
        </>
      )}
    </div>
  );
}
