import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function MatchesView() {
  const [filter, setFilter] = useState("All Matches");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const currentGroupId = "06cf01ba-7616-4f1e-b2de-2a0ad579e1b9";

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ["/api/matches", currentGroupId],
    queryFn: () =>
      fetch(`/api/matches/${currentGroupId}`).then((res) => res.json()),
  });

  // De-duplicate matches in UI by pair key
  const seen = new Set<string>();
  const uniqueMatches = matches.filter((m: any) => {
    const key = [m.group1Id, m.group2Id].sort().join("-");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const confirmMatchMutation = useMutation({
    mutationFn: async ({ matchId }: { matchId: string }) => {
      return await apiRequest("PATCH", `/api/matches/${matchId}/confirm`, {
        groupId: currentGroupId,
      });
    },
    onSuccess: (data: any) => {
      const isFullyConfirmed = data.chatRoom;
      toast({
        title: isFullyConfirmed ? "Match Confirmed!" : "Confirmation Sent!",
        description: isFullyConfirmed
          ? "Both groups confirmed! Chat is now available."
          : "Waiting for the other group to confirm.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
    },
    onError: () => {
      toast({
        title: "Failed to Confirm Match",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  const filteredMatches = uniqueMatches.filter((match: any) => {
    if (filter === "Pending") return match.status === "pending";
    if (filter === "Confirmed") return match.status === "confirmed";
    if (filter === "High Compatibility") return match.compatibilityScore >= 80;
    return true;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-4xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Finding your matches...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Your Matches</h1>
          <p className="text-gray-600">
            Groups that share your vibe and interests
          </p>
        </div>
        <div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-white border border-gray-300 rounded-lg px-4 py-2 text-sm"
          >
            <option>All Matches</option>
            <option>Pending</option>
            <option>Confirmed</option>
            <option>High Compatibility</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="flex items-center">
            <i className="fas fa-clock text-blue-600 text-xl mr-3"></i>
            <div>
              <p className="text-sm text-blue-600 font-medium">Pending</p>
              <p className="text-2xl font-bold text-blue-900">
                {matches.filter((m: any) => m.status === "pending").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-green-50 rounded-lg p-4">
          <div className="flex items-center">
            <i className="fas fa-check-circle text-green-600 text-xl mr-3"></i>
            <div>
              <p className="text-sm text-green-600 font-medium">Confirmed</p>
              <p className="text-2xl font-bold text-green-900">
                {matches.filter((m: any) => m.status === "confirmed").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-purple-50 rounded-lg p-4">
          <div className="flex items-center">
            <i className="fas fa-star text-purple-600 text-xl mr-3"></i>
            <div>
              <p className="text-sm text-purple-600 font-medium">High Match</p>
              <p className="text-2xl font-bold text-purple-900">
                {matches.filter((m: any) => m.compatibilityScore >= 80).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {filteredMatches.length === 0 ? (
        <div className="text-center py-12">
          <i className="fas fa-heart text-6xl text-gray-300 mb-4"></i>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            No matches yet
          </h3>
          <p className="text-gray-600 mb-6">
            We're working on finding the perfect groups for you!
          </p>
          <button className="bg-primary text-white px-6 py-3 rounded-lg font-medium hover:bg-primary/90 transition-colors">
            <i className="fas fa-search mr-2"></i>
            Discover Groups
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMatches.map((match: any) => (
            <div
              key={match.id}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="relative">
                <img
                  src={
                    match.otherGroup?.imageUrl ||
                    "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400"
                  }
                  alt={match.otherGroup?.name}
                  className="w-full h-48 object-cover"
                />
                <div className="absolute top-4 right-4 bg-white px-3 py-1 rounded-full text-sm font-medium text-green-600">
                  {match.compatibilityScore}% Match
                </div>
                {match.status === "confirmed" && (
                  <div className="absolute top-4 left-4 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-medium">
                    <i className="fas fa-check mr-1"></i>
                    Confirmed
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 mb-2">
                  {match.otherGroup?.name}
                </h3>
                <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                  {match.otherGroup?.description}
                </p>
                <div className="flex items-center text-gray-600 text-sm mb-2">
                  <i className="fas fa-users mr-2"></i>
                  {match.otherGroup?.memberCount} members
                </div>
                <div className="flex items-center text-gray-600 text-sm mb-2">
                  <i className="fas fa-heart mr-2"></i>
                  {match.otherGroup?.vibe} vibe
                </div>
                <div className="flex items-center text-gray-600 text-sm mb-3">
                  <i className="fas fa-map-marker-alt mr-2"></i>
                  {match.otherGroup?.location}
                </div>
                <div className="flex flex-wrap gap-1 mb-3">
                  {match.otherGroup?.interests
                    ?.slice(0, 3)
                    .map((interest: string, idx: number) => (
                      <span
                        key={idx}
                        className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs"
                      >
                        {interest}
                      </span>
                    ))}
                </div>

                {match.status === "pending" && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-gray-600">
                        Confirmation Status:
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      <div
                        className={`flex-1 h-2 rounded-full ${
                          (
                            match.group1Id === currentGroupId
                              ? match.group1Confirmed
                              : match.group2Confirmed
                          )
                            ? "bg-green-500"
                            : "bg-gray-200"
                        }`}
                      ></div>
                      <div
                        className={`flex-1 h-2 rounded-full ${
                          (
                            match.group1Id === currentGroupId
                              ? match.group2Confirmed
                              : match.group1Confirmed
                          )
                            ? "bg-green-500"
                            : "bg-gray-200"
                        }`}
                      ></div>
                    </div>
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>You</span>
                      <span>Them</span>
                    </div>
                  </div>
                )}

                <div className="flex space-x-2">
                  {match.status === "pending" ? (
                    !(match.group1Id === currentGroupId
                      ? match.group1Confirmed
                      : match.group2Confirmed) ? (
                      <button
                        onClick={() =>
                          confirmMatchMutation.mutate({ matchId: match.id })
                        }
                        disabled={confirmMatchMutation.isPending}
                        className="flex-1 bg-primary text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                      >
                        {confirmMatchMutation.isPending ? (
                          <i className="fas fa-spinner fa-spin mr-1"></i>
                        ) : (
                          <i className="fas fa-heart mr-1"></i>
                        )}
                        Confirm Match
                      </button>
                    ) : (
                      <button
                        className="flex-1 bg-gray-100 text-gray-600 py-2 px-4 rounded-lg text-sm font-medium"
                        disabled
                      >
                        <i className="fas fa-clock mr-1"></i>
                        Waiting for Them
                      </button>
                    )
                  ) : (
                    <button
                      onClick={() => {
                        window.dispatchEvent(
                          new CustomEvent("switchToChat", {
                            detail: match.chatRoomId,
                          }),
                        );
                      }}
                      className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                    >
                      <i className="fas fa-comments mr-1"></i>
                      Open Chat
                    </button>
                  )}
                  <button className="bg-gray-100 text-gray-700 p-2 rounded-lg hover:bg-gray-200 transition-colors">
                    <i className="fas fa-info-circle"></i>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
