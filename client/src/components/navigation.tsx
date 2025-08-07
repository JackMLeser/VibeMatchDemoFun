import type { ViewType } from "@/pages/home";

interface NavigationProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
}

export default function Navigation({ currentView, onViewChange }: NavigationProps) {
  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-primary to-secondary rounded-lg flex items-center justify-center">
              <i className="fas fa-users text-white text-sm"></i>
            </div>
            <span className="text-xl font-bold text-gray-900">GroupSync</span>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            <button 
              onClick={() => onViewChange("discover")}
              className={`nav-btn ${
                currentView === "discover" 
                  ? "text-primary font-medium" 
                  : "text-gray-600 hover:text-primary"
              }`}
            >
              Discover
            </button>
            <button 
              onClick={() => onViewChange("matches")}
              className={`nav-btn ${
                currentView === "matches" 
                  ? "text-primary font-medium" 
                  : "text-gray-600 hover:text-primary"
              }`}
            >
              Matches
            </button>
            <button 
              onClick={() => onViewChange("chats")}
              className={`nav-btn relative ${
                currentView === "chats" 
                  ? "text-primary font-medium" 
                  : "text-gray-600 hover:text-primary"
              }`}
            >
              Chats
              <span className="absolute -top-2 -right-2 bg-secondary text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">3</span>
            </button>
            <button 
              onClick={() => onViewChange("profile")}
              className={`nav-btn ${
                currentView === "profile" 
                  ? "text-primary font-medium" 
                  : "text-gray-600 hover:text-primary"
              }`}
            >
              Profile
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden p-2 text-gray-600">
            <i className="fas fa-bars"></i>
          </button>
        </div>
      </div>
    </nav>
  );
}