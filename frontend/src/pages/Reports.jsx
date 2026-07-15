import { useState } from "react";
import api from "@/lib/api";
import { AppHeader } from "@/components/AppHeader";
import { StatCard } from "@/components/StatCard";
import { TableEmptyRow } from "@/components/TableStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CATEGORY_LABELS as INCIDENT_CATEGORY_LABELS,
  SEVERITY_LABELS as INCIDENT_SEVERITY_LABELS,
  STATUS_LABELS as INCIDENT_STATUS_LABELS,
} from "@/lib/incidentMeta";
import { STATUS_LABELS as SHIFT_STATUS_LABELS, toDateStr, getMonday } from "@/lib/shiftMeta";
import {
  CATEGORY_LABELS as ASSET_CATEGORY_LABELS,
  STATUS_LABELS as ASSET_STATUS_LABELS,
} from "@/lib/assetMeta";
import { createReportDoc, addReportSection, addReportTable, finalizeReportDoc } from "@/lib/pdf";

const DEPARTMENT_LABELS = {
  SECURITY_OPERATIONS: "Security Operations",
  INTELLIGENCE_TRAINING: "Intelligence, Planning & Training",
  ADMINISTRATION: "Administration",
};

const STAFF_STATUS_LABELS = {
  ACTIVE: "Active",
  ON_LEAVE: "On Leave",
  SUSPENDED: "Suspended",
  TERMINATED: "Terminated",
};

function CountTable({ head, rows, emptyMessage = "No data available." }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{head[0]}</TableHead>
            <TableHead className="text-right">{head[1]}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && <TableEmptyRow colSpan={2} message={emptyMessage} />}
          {rows.map(([label, count]) => (
            <TableRow key={label}>
              <TableCell>{label}</TableCell>
              <TableCell className="text-right">{count}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ReportCard({ title, description, filters, actions, error, children }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {filters && <div className="flex flex-wrap items-end gap-3">{filters}</div>}
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Something went wrong</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

function IncidentsSummaryReport() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [category, setCategory] = useState("ALL");
  const [severity, setSeverity] = useState("ALL");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function fetchData() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/reports/incidents-summary", {
        params: {
          from: dateFrom || undefined,
          to: dateTo || undefined,
          category: category === "ALL" ? undefined : category,
          severity: severity === "ALL" ? undefined : severity,
        },
      });
      setData(res.data.data);
      return res.data.data;
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load report.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    const result = await fetchData();
    if (!result) return;

    const doc = createReportDoc({
      title: "Incidents Summary",
      filterLines: [
        `Range: ${dateFrom || "All time"} – ${dateTo || "Present"}`,
        `Category: ${category === "ALL" ? "All" : INCIDENT_CATEGORY_LABELS[category]}    Severity: ${
          severity === "ALL" ? "All" : INCIDENT_SEVERITY_LABELS[severity]
        }`,
      ],
    });

    addReportSection(doc, `Total Incidents: ${result.total}`);
    addReportTable(doc, {
      head: ["Category", "Count"],
      body: result.byCategory.map((r) => [INCIDENT_CATEGORY_LABELS[r.category] || r.category, r.count]),
    });
    addReportSection(doc, "By Severity");
    addReportTable(doc, {
      head: ["Severity", "Count"],
      body: result.bySeverity.map((r) => [INCIDENT_SEVERITY_LABELS[r.severity] || r.severity, r.count]),
    });
    addReportSection(doc, "By Status");
    addReportTable(doc, {
      head: ["Status", "Count"],
      body: result.byStatus.map((r) => [INCIDENT_STATUS_LABELS[r.status] || r.status, r.count]),
    });
    addReportSection(doc, "Incidents in Range");
    addReportTable(doc, {
      head: ["Incident #", "Title", "Category", "Severity", "Status", "Date Occurred"],
      body: result.incidents.map((inc) => [
        inc.incidentNumber,
        inc.title,
        INCIDENT_CATEGORY_LABELS[inc.category] || inc.category,
        INCIDENT_SEVERITY_LABELS[inc.severity] || inc.severity,
        INCIDENT_STATUS_LABELS[inc.status] || inc.status,
        new Date(inc.dateOccurred).toLocaleDateString(),
      ]),
    });

    finalizeReportDoc(doc);
    doc.save("imtsecure-incidents-summary.pdf");
  }

  return (
    <ReportCard
      title="Incidents Summary"
      description="Aggregated incident data for a date range — counts by category, severity, and status."
      error={error}
      filters={
        <>
          <div className="space-y-2">
            <Label htmlFor="inc-from">From</Label>
            <Input
              id="inc-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-36"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="inc-to">To</Label>
            <Input
              id="inc-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-36"
            />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {Object.entries(INCIDENT_CATEGORY_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Severity</Label>
            <Select value={severity} onValueChange={setSeverity}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Severities</SelectItem>
                {Object.entries(INCIDENT_SEVERITY_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      }
      actions={
        <>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            {loading ? "Loading..." : "Preview"}
          </Button>
          <Button size="sm" onClick={handleExport} disabled={loading}>
            Export PDF
          </Button>
        </>
      }
    >
      {data && (
        <div className="space-y-4">
          <StatCard label="Total Incidents" value={data.total} />
          <div className="grid gap-4 sm:grid-cols-3">
            <CountTable
              head={["Category", "Count"]}
              emptyMessage="No categories recorded."
              rows={data.byCategory.map((r) => [
                INCIDENT_CATEGORY_LABELS[r.category] || r.category,
                r.count,
              ])}
            />
            <CountTable
              head={["Severity", "Count"]}
              emptyMessage="No severities recorded."
              rows={data.bySeverity.map((r) => [
                INCIDENT_SEVERITY_LABELS[r.severity] || r.severity,
                r.count,
              ])}
            />
            <CountTable
              head={["Status", "Count"]}
              emptyMessage="No statuses recorded."
              rows={data.byStatus.map((r) => [INCIDENT_STATUS_LABELS[r.status] || r.status, r.count])}
            />
          </div>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Incident #</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date Occurred</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.incidents.length === 0 && (
                  <TableEmptyRow colSpan={6} message="No incidents found." />
                )}
                {data.incidents.map((inc) => (
                  <TableRow key={inc.id}>
                    <TableCell className="font-medium">{inc.incidentNumber}</TableCell>
                    <TableCell>{inc.title}</TableCell>
                    <TableCell>{INCIDENT_CATEGORY_LABELS[inc.category] || inc.category}</TableCell>
                    <TableCell>{INCIDENT_SEVERITY_LABELS[inc.severity] || inc.severity}</TableCell>
                    <TableCell>{INCIDENT_STATUS_LABELS[inc.status] || inc.status}</TableCell>
                    <TableCell>{new Date(inc.dateOccurred).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </ReportCard>
  );
}

function StaffSummaryReport() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function fetchData() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/reports/staff-summary");
      setData(res.data.data);
      return res.data.data;
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load report.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    const result = await fetchData();
    if (!result) return;

    const doc = createReportDoc({ title: "Staff Summary" });
    addReportSection(doc, `Total Headcount: ${result.total}`);
    addReportTable(doc, {
      head: ["Department", "Count"],
      body: result.byDepartment.map((r) => [DEPARTMENT_LABELS[r.department] || r.department, r.count]),
    });
    addReportSection(doc, "By Status");
    addReportTable(doc, {
      head: ["Status", "Count"],
      body: result.byStatus.map((r) => [STAFF_STATUS_LABELS[r.status] || r.status, r.count]),
    });

    finalizeReportDoc(doc);
    doc.save("imtsecure-staff-summary.pdf");
  }

  return (
    <ReportCard
      title="Staff Summary"
      description="Headcount by department and status."
      error={error}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            {loading ? "Loading..." : "Preview"}
          </Button>
          <Button size="sm" onClick={handleExport} disabled={loading}>
            Export PDF
          </Button>
        </>
      }
    >
      {data && (
        <div className="space-y-4">
          <StatCard label="Total Headcount" value={data.total} />
          <div className="grid gap-4 sm:grid-cols-2">
            <CountTable
              head={["Department", "Count"]}
              emptyMessage="No departments recorded."
              rows={data.byDepartment.map((r) => [
                DEPARTMENT_LABELS[r.department] || r.department,
                r.count,
              ])}
            />
            <CountTable
              head={["Status", "Count"]}
              emptyMessage="No statuses recorded."
              rows={data.byStatus.map((r) => [STAFF_STATUS_LABELS[r.status] || r.status, r.count])}
            />
          </div>
        </div>
      )}
    </ReportCard>
  );
}

function ShiftsSummaryReport() {
  const [weekOf, setWeekOf] = useState(() => toDateStr(getMonday(new Date())));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function fetchData() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/reports/shifts-summary", { params: { weekOf } });
      setData(res.data.data);
      return res.data.data;
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load report.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  function formatWeekBound(value) {
    return new Date(value).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  async function handleExport() {
    const result = await fetchData();
    if (!result) return;

    const doc = createReportDoc({
      title: "Shifts Summary",
      filterLines: [`Week: ${formatWeekBound(result.weekStart)} – ${formatWeekBound(result.weekEnd)}`],
    });
    addReportSection(doc, `Total Shifts: ${result.total}`);
    addReportTable(doc, {
      head: ["Status", "Count"],
      body: result.byStatus.map((r) => [SHIFT_STATUS_LABELS[r.status] || r.status, r.count]),
    });

    finalizeReportDoc(doc);
    doc.save("imtsecure-shifts-summary.pdf");
  }

  return (
    <ReportCard
      title="Shifts Summary"
      description="Coverage for the week — shifts scheduled vs. completed vs. missed."
      error={error}
      filters={
        <div className="space-y-2">
          <Label htmlFor="shifts-weekOf">Week of</Label>
          <Input
            id="shifts-weekOf"
            type="date"
            value={weekOf}
            onChange={(e) => setWeekOf(e.target.value)}
            className="w-40"
          />
        </div>
      }
      actions={
        <>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            {loading ? "Loading..." : "Preview"}
          </Button>
          <Button size="sm" onClick={handleExport} disabled={loading}>
            Export PDF
          </Button>
        </>
      }
    >
      {data && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {formatWeekBound(data.weekStart)} – {formatWeekBound(data.weekEnd)}
          </p>
          <StatCard label="Total Shifts" value={data.total} />
          <CountTable
            head={["Status", "Count"]}
            emptyMessage="No shifts scheduled this week."
            rows={data.byStatus.map((r) => [SHIFT_STATUS_LABELS[r.status] || r.status, r.count])}
          />
        </div>
      )}
    </ReportCard>
  );
}

function AssetsSummaryReport() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function fetchData() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/reports/assets-summary");
      setData(res.data.data);
      return res.data.data;
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load report.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    const result = await fetchData();
    if (!result) return;

    const doc = createReportDoc({ title: "Assets Summary" });
    addReportSection(
      doc,
      `Total Assets: ${result.total}    Total Estimated Value: ₦${result.totalValue.toLocaleString()}`
    );
    addReportTable(doc, {
      head: ["Category", "Count"],
      body: result.byCategory.map((r) => [ASSET_CATEGORY_LABELS[r.category] || r.category, r.count]),
    });
    addReportSection(doc, "By Status");
    addReportTable(doc, {
      head: ["Status", "Count"],
      body: result.byStatus.map((r) => [ASSET_STATUS_LABELS[r.status] || r.status, r.count]),
    });

    finalizeReportDoc(doc);
    doc.save("imtsecure-assets-summary.pdf");
  }

  return (
    <ReportCard
      title="Assets Summary"
      description="Asset counts by category and status, and total estimated value."
      error={error}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            {loading ? "Loading..." : "Preview"}
          </Button>
          <Button size="sm" onClick={handleExport} disabled={loading}>
            Export PDF
          </Button>
        </>
      }
    >
      {data && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard label="Total Assets" value={data.total} />
            <StatCard label="Total Estimated Value" value={`₦${data.totalValue.toLocaleString()}`} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <CountTable
              head={["Category", "Count"]}
              emptyMessage="No categories recorded."
              rows={data.byCategory.map((r) => [ASSET_CATEGORY_LABELS[r.category] || r.category, r.count])}
            />
            <CountTable
              head={["Status", "Count"]}
              emptyMessage="No statuses recorded."
              rows={data.byStatus.map((r) => [ASSET_STATUS_LABELS[r.status] || r.status, r.count])}
            />
          </div>
        </div>
      )}
    </ReportCard>
  );
}

function AuditTrailReport() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [userId, setUserId] = useState("ALL");
  const [data, setData] = useState(null);
  const [userOptions, setUserOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function fetchData() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/reports/audit-trail", {
        params: {
          from: dateFrom || undefined,
          to: dateTo || undefined,
          userId: userId === "ALL" ? undefined : userId,
        },
      });
      const result = res.data.data;
      setData(result);
      setUserOptions((prev) => {
        const map = new Map(prev.map((u) => [u.id, u]));
        for (const log of result.logs) {
          if (log.user) map.set(log.user.id, log.user);
        }
        return Array.from(map.values());
      });
      return result;
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load report.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    const result = await fetchData();
    if (!result) return;

    const selectedUser = userOptions.find((u) => u.id === userId);
    const doc = createReportDoc({
      title: "Audit Trail",
      filterLines: [
        `Range: ${dateFrom || "All time"} – ${dateTo || "Present"}`,
        `User: ${userId === "ALL" ? "All users" : selectedUser ? selectedUser.fullName : userId}`,
        result.truncated
          ? `Showing most recent ${result.count} of ${result.total} matching entries`
          : `${result.total} matching ${result.total === 1 ? "entry" : "entries"}`,
      ],
    });

    addReportTable(doc, {
      head: ["Timestamp", "User", "Action", "Entity", "Details"],
      body: result.logs.map((log) => [
        new Date(log.timestamp).toLocaleString(),
        log.user ? `${log.user.fullName} (${log.user.email})` : "—",
        log.action,
        [log.entityType, log.entityId].filter(Boolean).join(" "),
        log.details ? JSON.stringify(log.details) : "",
      ]),
    });

    finalizeReportDoc(doc);
    doc.save("imtsecure-audit-trail.pdf");
  }

  return (
    <ReportCard
      title="Audit Trail"
      description="Filtered raw audit log export for accountability and compliance review."
      error={error}
      filters={
        <>
          <div className="space-y-2">
            <Label htmlFor="audit-from">From</Label>
            <Input
              id="audit-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-36"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="audit-to">To</Label>
            <Input
              id="audit-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-36"
            />
          </div>
          <div className="space-y-2">
            <Label>User</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger className="w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Users</SelectItem>
                {userOptions.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.fullName} ({u.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      }
      actions={
        <>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            {loading ? "Loading..." : "Preview"}
          </Button>
          <Button size="sm" onClick={handleExport} disabled={loading}>
            Export PDF
          </Button>
        </>
      }
    >
      {data && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {data.truncated
              ? `Showing most recent ${data.count} of ${data.total} matching entries.`
              : `${data.total} matching ${data.total === 1 ? "entry" : "entries"}.`}
          </p>
          <div className="max-h-96 overflow-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.logs.length === 0 && (
                  <TableEmptyRow colSpan={4} message="No audit log entries found." />
                )}
                {data.logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </TableCell>
                    <TableCell>{log.user ? log.user.fullName : "—"}</TableCell>
                    <TableCell>{log.action}</TableCell>
                    <TableCell>{[log.entityType, log.entityId].filter(Boolean).join(" ")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </ReportCard>
  );
}

export default function Reports() {
  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader active="/reports" />

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">Reports</h1>
          <p className="text-sm text-muted-foreground">
            Generate and export management reports across the system.
          </p>
        </div>

        <div className="space-y-6">
          <IncidentsSummaryReport />
          <StaffSummaryReport />
          <ShiftsSummaryReport />
          <AssetsSummaryReport />
          <AuditTrailReport />
        </div>
      </main>
    </div>
  );
}
