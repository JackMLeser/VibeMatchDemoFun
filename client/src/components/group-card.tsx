import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Group } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { calculateCompatibility } from "@/lib/matching";
import { useToast } from "@/hooks/use-toast";

interface GroupCardProps {
  group: Group;
  onConnect?: (matchId: string) => void;
  currentGroupId: string;
}

export default function GroupCard({
  group,
  onConnect,
  currentGroupId,
}: GroupCardProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Mock current user's group for compatibility calculation
  const currentGroup: Partial<Group> = {
    interests: ["Coffee", "Food", "Exploration"],
    vibe: "Chill",
    lookingFor: ["Other coffee enthusiasts", "Weekend activity groups"],
  };

  const compatibility = calculateCompatibility(currentGroup, group);

  const getVibeColor = (vibe: string) => {
    const colors = {
      Chill: "bg-yellow-100 text-yellow-800",
      Energetic: "bg-orange-100 text-orange-800",
      Creative: "bg-purple-100 text-purple-800",
      Social: "bg-blue-100 text-blue-800",
      Adventure: "bg-green-100 text-green-800",
    };
    return colors[vibe as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  const getVibeIcon = (vibe: string) => {
    const icons = {
      Chill: "fas fa-coffee",
      Energetic: "fas fa-bolt",
      Creative: "fas fa-palette",
      Social: "fas fa-users",
      Adventure: "fas fa-mountain",
    };
    return icons[vibe as keyof typeof icons] || "fas fa-heart";
  };

  const connectMutation = useMutation({
    mutationFn: async () => {
      // prevent duplicate connection attempts by checking cache for an existing chat with this group
      const existingChats: any[] =
        (queryClient.getQueryData(["/api/chats", currentGroupId]) as any[]) || [];
      const hasChatWithTarget = existingChats.some(
        (c) => c?.otherGroup?.id === group.id || c?.otherGroup?.name === group.name,
      );
      if (hasChatWithTarget) {
        toast({
          title: "Already Connected",
          description: `You already have a chat with ${group.name}. Opening it…`,
        });
        const existing = existingChats.find(
          (c) => c?.otherGroup?.id === group.id || c?.otherGroup?.name === group.name,
        );
        if (existing?.id) {
          window.dispatchEvent(new CustomEvent("switchToChat", { detail: existing.id }));
          window.dispatchEvent(new Event("refreshChats"));
        }
        return Promise.reject(new Error("duplicate_match"));
      }
      return await apiRequest("POST", "/api/matches", {
        group1Id: currentGroupId,
        group2Id: group.id,
        compatibilityScore: compatibility,
        status: "pending",
      });
    },
    onSuccess: async (createdMatch: any) => {
      try {
        // Demo: auto-confirm both sides to unlock chat immediately
        await apiRequest("PATCH", `/api/matches/${createdMatch.id}/confirm`, {
          groupId: currentGroupId,
        });
        await apiRequest("PATCH", `/api/matches/${createdMatch.id}/confirm`, {
          groupId: group.id,
        });

        // Load chats for current group and switch to the new chat
        const chats = await apiRequest(
          "GET",
          `/api/chats/${currentGroupId}`,
        );
        const chat = chats.find((c: any) => c?.match?.id === createdMatch.id);

        if (chat) {
          window.dispatchEvent(
            new CustomEvent("switchToChat", { detail: chat.id }),
          );
          window.dispatchEvent(new Event("refreshChats"));
          // optimistic: also push a minimal entry to the cache so list shows instantly
          queryClient.setQueryData(["/api/chats", currentGroupId], (prev: any) => {
            const list = Array.isArray(prev) ? prev : [];
            if (list.some((c: any) => c.id === chat.id)) return list;
            return [
              {
                id: chat.id,
                otherGroup: chat.otherGroup ?? { id: group.id, name: group.name, imageUrl: group.imageUrl },
                lastMessage: null,
                unreadCount: 0,
                match: chat.match,
              },
              ...list,
            ];
          });
          // Select it immediately in case not selected
          window.dispatchEvent(new CustomEvent("switchToChat", { detail: chat.id }));
          toast({
            title: "Chat Ready",
            description: `You can now chat with ${group.name}.`,
          });
        } else {
          toast({
            title: "Chat Pending",
            description: "Chat is being prepared. Open Chats tab if not auto-opened.",
          });
        }
      } catch (error: any) {
        console.error("❌ Auto-confirm failed:", error);
        toast({
          title: "Match Failed",
          description: error?.message || "Could not confirm match.",
          variant: "destructive",
        });
      } finally {
        queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
        queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
        window.dispatchEvent(new Event("refreshChats"));
      }
    },
    onError: (error: any) => {
      console.error("❌ Match creation failed:", error);
      if (error?.message === "duplicate_match") return;
      toast({
        title: "Match Failed",
        description: error?.message || "Could not connect groups.",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="group-card bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden border border-gray-100">
      {/* Group Image */}
      <div
        className="h-48 bg-cover bg-center relative"
        style={{ backgroundImage: `url('${group.imageUrl}')` }}
      >
        <div className="absolute top-4 left-4">
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              group.isOnline ? "bg-accent text-white" : "bg-gray-500 text-white"
            }`}
          >
            <i className="fas fa-circle text-xs mr-1"></i>
            {group.isOnline ? "Online" : "Away"}
          </span>
        </div>
        <div className="absolute top-4 right-4">
          <span className="bg-white/90 backdrop-blur-sm text-gray-700 px-3 py-1 rounded-full text-sm font-medium">
            {group.memberCount} members
          </span>
        </div>
      </div>

      <div className="p-6">
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-900">{group.name}</h3>
          <div className="flex items-center space-x-1">
            <i className="fas fa-star text-warning"></i>
            <span className="text-sm text-gray-600">
              {(group.rating! / 10).toFixed(1)}
            </span>
          </div>
        </div>

        <p className="text-gray-600 text-sm mb-4">{group.description}</p>

        {/* Interests Tags */}
        <div className="flex flex-wrap gap-2 mb-4">
          {group.interests.slice(0, 3).map((interest, index) => (
            <span
              key={index}
              className={`px-3 py-1 text-xs rounded-full font-medium ${
                index === 0
                  ? "bg-primary/10 text-primary"
                  : index === 1
                    ? "bg-secondary/10 text-secondary"
                    : "bg-accent/10 text-accent"
              }`}
            >
              {interest}
            </span>
          ))}
        </div>

        {/* Vibe Indicator */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500">Vibe:</span>
            <span
              className={`px-3 py-1 text-sm rounded-full font-medium ${getVibeColor(group.vibe)}`}
            >
              <i className={`${getVibeIcon(group.vibe)} mr-1`}></i>
              {group.vibe}
            </span>
          </div>
          {group.distanceAway && (
            <span className="text-sm text-gray-500">
              {group.distanceAway} miles away
            </span>
          )}
        </div>

        {/* Match Percentage */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="text-gray-600">Compatibility</span>
            <span className="text-accent font-medium">{compatibility}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-accent h-2 rounded-full transition-all duration-500"
              style={{ width: `${compatibility}%` }}
            ></div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3">
          <button
            onClick={() => {
              if (!currentGroupId) {
                toast({
                  title: "Error",
                  description: "Current group ID not set.",
                  variant: "destructive",
                });
                return;
              }

              if (onConnect) {
                onConnect(group.id);
              } else {
                connectMutation.mutate();
              }
            }}
            className="flex-1 bg-primary text-white py-2 px-4 rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            <i className="fas fa-heart mr-2"></i>
            Connect
          </button>
        </div>
      </div>
    </div>
  );
}
