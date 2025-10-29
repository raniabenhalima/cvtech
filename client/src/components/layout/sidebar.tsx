import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  Users, 
  Search, 
  FileText, 
  Star, 
  Settings,
  LayoutDashboard
} from "lucide-react";
import etixWayLogo from "@assets/Plan de travail 1-1_1758701025001.png";

const navigation = [
  { name: "EtixBoard", href: "/", icon: LayoutDashboard },
  { name: "Recherche Avancée", href: "/search", icon: Search },
  { name: "EtixSkills", href: "/cvtheque", icon: FileText },
  { name: "Profils Retenus", href: "/retained", icon: Star },
  { name: "Équipe", href: "/users", icon: Users },
  { name: "Paramètres", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-64 bg-card border-r border-border shadow-sm">
      <div className="p-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 flex items-center justify-center">
            <img src={etixWayLogo} alt="EtixWay Logo" className="w-10 h-10 object-contain" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">EtixLink</h1>
          </div>
        </div>
      </div>
      
      <nav className="px-4 space-y-2">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link 
              key={item.name} 
              href={item.href}
              className={cn(
                "flex items-center px-3 py-2 rounded-md font-medium transition-colors",
                isActive
                  ? "text-primary bg-primary/10"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
              data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <item.icon className="w-5 h-5 mr-3" />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
