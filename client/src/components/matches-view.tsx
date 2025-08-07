import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface MatchWithGroup {
  id: string;
  group1Id: string;
  group2Id: string;
  compatibilityScore: number;
  status: string;
  group1Confirmed: boolean;
  group2Confirmed: boolean;
  otherGroup: {
    id: string;
    name: string;
    description: string;
    interests: string[];
    imageUrl?: string;
    memberCount: number;
  };
}

export default function MatchesView() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Mock current group ID - in real app this would come from auth context
  const currentGroupId = "current-group-id";

  const { data: matches, isLoading } = useQuery<MatchWithGroup[]>({
    queryKey: ["/api/matches", currentGroupId],
  });

  const confirmMutation = useMutation({
    mutationFn: async (matchId: string) => {
      return await apiRequest("PATCH", `/api/matches/${matchId}/confirm`, {
        groupId: currentGroupId
      });
    },
    onSuccess: (data: any, matchId) => {
      const match = matches?.find(m => m.id === matchId);
      if (data.chatRoom) {
        toast({
          title: "Match Confirmed! 🎉",
          description: `You can now chat with ${match?.otherGroup.name}!`,
        });
      } else {
        toast({
          title: "Confirmation Sent!",
          description: "Waiting for the other group to confirm.",
        });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
    },
    onError: () => {
      toast({
        title: "Failed to Confirm",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-gray-300 h-32 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const pendingMatches = matches?.filter(m => m.status === "pending") || [];
  const confirmedMatches = matches?.filter(m => m.status === "confirmed") || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Your Matches</h2>
        <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium">
          {pendingMatches.length} pending
        </span>
      </div>

      <div className="space-y-6">
        {pendingMatches.map((match) => (
          <div key={match.id} className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-start space-x-4">
              <img 
                src={match.otherGroup.imageUrl} 
                alt={`${match.otherGroup.name} group`} 
                className="w-20 h-20 rounded-xl object-cover" 
              />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">{match.otherGroup.name}</h3>
                  <span className="bg-warning/10 text-warning px-3 py-1 rounded-full text-sm font-medium">
                    <i className="fas fa-clock mr-1"></i>
                    Pending
                  </span>
                </div>
                <p className="text-gray-600 text-sm mb-3">
                  {match.compatibilityScore}% compatibility • {match.otherGroup.interests.length} shared interests
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {match.otherGroup.interests.slice(0, 3).map((interest, idx) => (
                    <span key={idx} className={`px-2 py-1 text-xs rounded-full ${
                      idx === 0 ? 'bg-primary/10 text-primary' :
                      idx === 1 ? 'bg-secondary/10 text-secondary' :
                      'bg-accent/10 text-accent'
                    }`}>
                      {interest}
                    </span>
                  ))}
                </div>
                <div className="flex space-x-3">
                  <button 
                    onClick={() => confirmMutation.mutate(match.id)}
                    disabled={confirmMutation.isPending}
                    className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                  >
                    {confirmMutation.isPending ? (
                      <i className="fas fa-spinner fa-spin mr-1"></i>
                    ) : (
                      <i className="fas fa-check mr-1"></i>
                    )}
                    Confirm Match
                  </button>
                  <button className="border border-gray-300 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">
                    <i className="fas fa-times mr-1"></i>
                    Pass
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {confirmedMatches.map((match) => (
          <div key={match.id} className="bg-white rounded-xl shadow-sm p-6 border border-accent">
            <div className="flex items-start space-x-4">
              <img 
                src={match.otherGroup.imageUrl} 
                alt={`${match.otherGroup.name} group`} 
                className="w-20 h-20 rounded-xl object-cover" 
              />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">{match.otherGroup.name}</h3>
                  <span className="bg-accent/10 text-accent px-3 py-1 rounded-full text-sm font-medium">
                    <i className="fas fa-check-circle mr-1"></i>
                    Matched!
                  </span>
                </div>
                <p className="text-gray-600 text-sm mb-3">
                  {match.compatibilityScore}% compatibility • Both groups confirmed
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {match.otherGroup.interests.slice(0, 3).map((interest, idx) => (
                    <span key={idx} className={`px-2 py-1 text-xs rounded-full ${
                      idx === 0 ? 'bg-primary/10 text-primary' :
                      idx === 1 ? 'bg-secondary/10 text-secondary' :
                      'bg-accent/10 text-accent'
                    }`}>
                      {interest}
                    </span>
                  ))}
                </div>
                <div className="flex space-x-3">
                  <button className="bg-secondary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-secondary/90">
                    <i className="fas fa-comments mr-1"></i>
                    Start Chatting
                  </button>
                  <button className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-accent/90">
                    <i className="fas fa-map-marker-alt mr-1"></i>
                    Find Venue
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {matches?.length === 0 && (
          <div className="text-center py-12">
            <i className="fas fa-heart text-4xl text-gray-300 mb-4"></i>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No matches yet</h3>
            <p className="text-gray-600">Keep swiping to find compatible groups!</p>
          </div>
        )}
      </div>
    </div>
  );
}