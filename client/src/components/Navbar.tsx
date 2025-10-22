import { Trophy, User } from "lucide-react";
import { Link } from "wouter";

export function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-16 bg-orange-gradient shadow-lg">
      <div className="h-full max-w-7xl mx-auto px-4 flex items-center justify-between">
        <Link href="/" data-testid="link-home">
          <div className="flex items-center gap-3 cursor-pointer hover-elevate transition-all duration-200">
            <Trophy className="w-8 h-8 text-white" />
            <h1 className="text-2xl font-display font-bold text-white">
              Seen Jeem
            </h1>
          </div>
        </Link>
        
        <button 
          data-testid="button-profile"
          className="w-10 h-10 rounded-full border-2 border-white bg-white/20 flex items-center justify-center hover-elevate transition-all duration-200"
        >
          <User className="w-5 h-5 text-white" />
        </button>
      </div>
    </nav>
  );
}
