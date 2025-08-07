import { useQuery } from "@tanstack/react-query";
import type { Group } from "@shared/schema";

export default function ProfileView() {
  // Mock current group - in real app this would come from auth context
  const currentGroupId = "current-group-id";

  const { data: group, isLoading } = useQuery<Group>({
    queryKey: ["/api/groups", currentGroupId],
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="animate-pulse">
          <div className="bg-gray-300 h-48 rounded-xl mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-300 h-64 rounded-xl"></div>
            <div className="bg-gray-300 h-64 rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  // Mock data for demonstration
  const mockGroup: Group = {
    id: currentGroupId,
    name: "Coffee Enthusiasts",
    description: "We love exploring local coffee shops and trying new brewing methods. Looking for fellow caffeine addicts to join our weekend coffee tours!",
    memberCount: 4,
    interests: ["Coffee", "Food", "Exploration", "Local Spots", "Weekends"],
    vibe: "Chill",
    lookingFor: ["Other coffee enthusiasts", "Weekend activity groups", "Food exploration partners"],
    imageUrl: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200",
    rating: 48,
    isOnline: true,
    location: "Downtown",
    distanceAway: 0,
    members: [
      { id: "1", name: "Alex Johnson", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100", role: "Admin", bio: "Coffee connoisseur & group founder" },
      { id: "2", name: "Sarah Chen", avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b643?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100", role: "Member", bio: "Barista & latte art enthusiast" },
      { id: "3", name: "Mike Rodriguez", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100", role: "Member", bio: "Home brewing expert" },
      { id: "4", name: "Emma Thompson", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100", role: "Member", bio: "Coffee shop explorer" }
    ],
    createdAt: new Date("2024-01-01"),
  };

  const displayGroup = group || mockGroup;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Profile Header */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6">
          <img 
            src={displayGroup.imageUrl ?? ""} 
            alt="Your Group" 
            className="w-24 h-24 rounded-xl object-cover" 
          />
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{displayGroup.name}</h2>
            <p className="text-gray-600 mb-3">{displayGroup.description}</p>
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <span><i className="fas fa-users mr-1"></i> {displayGroup.memberCount} members</span>
              <span><i className="fas fa-star mr-1"></i> {(displayGroup.rating! / 10).toFixed(1)} rating</span>
              <span><i className="fas fa-calendar mr-1"></i> Active since {displayGroup.createdAt?.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
            </div>
          </div>
          <button className="bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-primary/90">
            <i className="fas fa-edit mr-2"></i>
            Edit Profile
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Group Members */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Group Members</h3>
          <div className="space-y-3">
            {displayGroup.members?.map((member) => (
              <div key={member.id} className="flex items-center space-x-3">
                <img 
                  src={member.avatar} 
                  alt={member.name} 
                  className="w-10 h-10 rounded-full object-cover" 
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">{member.name}</span>
                    {member.role === "Admin" && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">Admin</span>
                    )}
                  </div>
                  <span className="text-sm text-gray-500">{member.bio}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interests & Vibe */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Interests & Vibe</h3>
          
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Current Vibe</h4>
            <span className="px-4 py-2 bg-yellow-100 text-yellow-800 rounded-full font-medium">
              <i className="fas fa-coffee mr-2"></i>
              {displayGroup.vibe}
            </span>
          </div>
          
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Interests</h4>
            <div className="flex flex-wrap gap-2">
              {displayGroup.interests.map((interest, index) => (
                <span key={index} className={`px-3 py-1 text-sm rounded-full ${
                  index === 0 ? 'bg-primary/10 text-primary' :
                  index === 1 ? 'bg-secondary/10 text-secondary' :
                  index === 2 ? 'bg-accent/10 text-accent' :
                  index === 3 ? 'bg-warning/10 text-warning' :
                  'bg-purple-100 text-purple-800'
                }`}>
                  {interest}
                </span>
              ))}
            </div>
          </div>
          
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Looking For</h4>
            <div className="space-y-2 text-sm text-gray-600">
              {displayGroup.lookingFor.map((item, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <i className="fas fa-check text-accent"></i>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Group Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-primary mb-1">23</div>
            <div className="text-sm text-gray-600">Total Matches</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-secondary mb-1">15</div>
            <div className="text-sm text-gray-600">Active Chats</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-accent mb-1">8</div>
            <div className="text-sm text-gray-600">Venues Visited</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-warning mb-1">{(displayGroup.rating! / 10).toFixed(1)}</div>
            <div className="text-sm text-gray-600">Average Rating</div>
          </div>
        </div>
      </div>
    </div>
  );
}