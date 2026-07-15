import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { AppHeader } from "@/components/AppHeader";
import { StatCard } from "@/components/StatCard";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import api from "@/lib/api";
import { toDateStr } from "@/lib/shiftMeta";

const ROLE_LABELS = {
  ADMIN: "Administrator",
  SECURITY_OPERATIONS: "Security Operations",
  INTELLIGENCE_TRAINING: "Intelligence, Planning & Training",
  ADMINISTRATION: "Administration",
  MANAGEMENT: "Management",
};

const QUICK_LINKS = [
  { to: "/staff", label: "Staff", description: "Personnel records for the security department" },
  { to: "/incidents", label: "Incidents", description: "Crime and incident reports" },
  { to: "/shifts", label: "Shifts", description: "Weekly duty roster" },
  { to: "/assets", label: "Assets", description: "Institutional property and equipment register" },
  {
    to: "/reports",
    label: "Reports",
    description: "Management reports and PDF exports",
    roles: ["ADMIN", "MANAGEMENT"],
  },
  { to: "/users", label: "Users", description: "System accounts and access", roles: ["ADMIN"] },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      setLoading(true);
      try {
        const todayStr = toDateStr(new Date());
        const [staffRes, reportedRes, investigatingRes, shiftsRes, assetsRes] = await Promise.all([
          api.get("/staff", { params: { pageSize: 1 } }),
          api.get("/incidents", { params: { status: "REPORTED", pageSize: 1 } }),
          api.get("/incidents", { params: { status: "UNDER_INVESTIGATION", pageSize: 1 } }),
          api.get("/shifts", { params: { weekOf: todayStr } }),
          api.get("/assets", { params: { pageSize: 1 } }),
        ]);
        if (cancelled) return;

        const todaysShifts = shiftsRes.data.data.shifts.filter(
          (s) => s.shiftDate.slice(0, 10) === todayStr
        ).length;

        setStats({
          totalStaff: staffRes.data.data.pagination.total,
          openIncidents:
            reportedRes.data.data.pagination.total + investigatingRes.data.data.pagination.total,
          todaysShifts,
          totalAssets: assetsRes.data.data.pagination.total,
        });
      } catch {
        // Leave stats null — tiles fall back to a placeholder rather than breaking the page.
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadStats();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleLinks = QUICK_LINKS.filter((link) => !link.roles || link.roles.includes(user?.role));

  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader active="/dashboard" />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">Welcome back, {user?.fullName}</h1>
          <p className="text-sm text-muted-foreground">
            {ROLE_LABELS[user?.role] || user?.role} — IMTSecure Security Department
          </p>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Total Staff" value={loading ? "…" : (stats?.totalStaff ?? "—")} />
          <StatCard label="Open Incidents" value={loading ? "…" : (stats?.openIncidents ?? "—")} />
          <StatCard label="Today's Shifts" value={loading ? "…" : (stats?.todaysShifts ?? "—")} />
          <StatCard label="Total Assets" value={loading ? "…" : (stats?.totalAssets ?? "—")} />
        </div>

        <div>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">Quick Links</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleLinks.map((link) => (
              <Link key={link.to} to={link.to}>
                <Card className="h-full transition-colors hover:bg-muted/40">
                  <CardHeader>
                    <CardTitle className="text-base">{link.label}</CardTitle>
                    <CardDescription>{link.description}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
