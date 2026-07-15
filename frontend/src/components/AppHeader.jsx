import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/staff", label: "Staff" },
  { to: "/incidents", label: "Incidents" },
  { to: "/shifts", label: "Shifts" },
  { to: "/assets", label: "Assets" },
  { to: "/reports", label: "Reports", roles: ["ADMIN", "MANAGEMENT"] },
  { to: "/users", label: "Users", roles: ["ADMIN"] },
];

export function AppHeader({ active }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const visibleLinks = NAV_LINKS.filter((link) => !link.roles || link.roles.includes(user?.role));

  return (
    <header className="flex items-center justify-between border-b bg-background px-6 py-4">
      <div className="flex items-center gap-6">
        <span className="font-semibold">IMTSecure</span>
        <nav className="flex items-center gap-4 text-sm text-muted-foreground">
          {visibleLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`border-b-2 pb-1 transition-colors ${
                link.to === active
                  ? "border-foreground font-medium text-foreground"
                  : "border-transparent hover:text-foreground"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <Button variant="outline" onClick={handleLogout}>
        Log out
      </Button>
    </header>
  );
}
