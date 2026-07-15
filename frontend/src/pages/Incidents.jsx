import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { AppHeader } from "@/components/AppHeader";
import { Pagination } from "@/components/Pagination";
import { TableLoadingRow, TableEmptyRow } from "@/components/TableStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  SEVERITY_BADGE_CLASSES,
  STATUS_LABELS,
  STATUS_BADGE_CLASSES,
} from "@/lib/incidentMeta";

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "OTHER",
  severity: "LOW",
  location: "",
  dateOccurred: "",
  reportedById: "",
  assignedToId: "UNASSIGNED",
};

function SeverityBadge({ severity }) {
  return (
    <Badge className={SEVERITY_BADGE_CLASSES[severity] || ""}>
      {SEVERITY_LABELS[severity] || severity}
    </Badge>
  );
}

function StatusBadge({ status }) {
  return (
    <Badge className={STATUS_BADGE_CLASSES[status] || ""}>{STATUS_LABELS[status] || status}</Badge>
  );
}

function ReportIncidentDialog({ open, onOpenChange, staffOptions, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(EMPTY_FORM);
  }, [open]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/incidents", {
        ...form,
        assignedToId: form.assignedToId === "UNASSIGNED" ? null : form.assignedToId,
      });
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to report incident.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Report Incident</DialogTitle>
          <DialogDescription>File a new incident or crime report.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Unable to save</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                required
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                required
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => update("category", v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Severity</Label>
              <Select value={form.severity} onValueChange={(v) => update("severity", v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SEVERITY_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                required
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dateOccurred">Date Occurred</Label>
              <Input
                id="dateOccurred"
                type="date"
                required
                value={form.dateOccurred}
                onChange={(e) => update("dateOccurred", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Reported By</Label>
              <Select value={form.reportedById} onValueChange={(v) => update("reportedById", v)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select staff member" />
                </SelectTrigger>
                <SelectContent>
                  {staffOptions.map((staff) => (
                    <SelectItem key={staff.id} value={staff.id}>
                      {staff.fullName} ({staff.staffId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Assigned To</Label>
              <Select value={form.assignedToId} onValueChange={(v) => update("assignedToId", v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                  {staffOptions.map((staff) => (
                    <SelectItem key={staff.id} value={staff.id}>
                      {staff.fullName} ({staff.staffId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !form.reportedById}>
              {submitting ? "Submitting..." : "Report Incident"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Incidents() {
  const navigate = useNavigate();

  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const [severity, setSeverity] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [staffOptions, setStaffOptions] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/incidents", {
        params: {
          page,
          search: search || undefined,
          status: status === "ALL" ? undefined : status,
          category: category === "ALL" ? undefined : category,
          severity: severity === "ALL" ? undefined : severity,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        },
      });
      setIncidents(res.data.data.incidents);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load incidents.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, category, severity, dateFrom, dateTo]);

  useEffect(() => {
    const timeout = setTimeout(fetchIncidents, 300);
    return () => clearTimeout(timeout);
  }, [fetchIncidents]);

  useEffect(() => {
    api
      .get("/staff", { params: { status: "ACTIVE", pageSize: 100 } })
      .then((res) => setStaffOptions(res.data.data.staff))
      .catch(() => setStaffOptions([]));
  }, []);

  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader active="/incidents" />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Incident Reporting</h1>
            <p className="text-sm text-muted-foreground">
              Crime and incident reports for the security department.
            </p>
          </div>
          <Button onClick={() => setDialogOpen(true)}>Report Incident</Button>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            placeholder="Search by incident # or title..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="max-w-xs"
          />
          <Select
            value={status}
            onValueChange={(v) => {
              setPage(1);
              setStatus(v);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={category}
            onValueChange={(v) => {
              setPage(1);
              setCategory(v);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Categories</SelectItem>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={severity}
            onValueChange={(v) => {
              setPage(1);
              setSeverity(v);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Severities</SelectItem>
              {Object.entries(SEVERITY_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setPage(1);
                setDateFrom(e.target.value);
              }}
              className="w-36"
            />
            <span className="text-sm text-muted-foreground">to</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setPage(1);
                setDateTo(e.target.value);
              }}
              className="w-36"
            />
          </div>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertTitle>Something went wrong</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Incident #</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Date Reported</TableHead>
                <TableHead>Assigned To</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && <TableLoadingRow colSpan={8} />}
              {!loading && incidents.length === 0 && (
                <TableEmptyRow colSpan={8} message="No incidents found." />
              )}
              {!loading &&
                incidents.map((incident) => (
                  <TableRow
                    key={incident.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/incidents/${incident.id}`)}
                  >
                    <TableCell className="font-medium">{incident.incidentNumber}</TableCell>
                    <TableCell>{incident.title}</TableCell>
                    <TableCell>{CATEGORY_LABELS[incident.category] || incident.category}</TableCell>
                    <TableCell>
                      <SeverityBadge severity={incident.severity} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={incident.status} />
                    </TableCell>
                    <TableCell>{incident.location}</TableCell>
                    <TableCell>{new Date(incident.dateReported).toLocaleDateString()}</TableCell>
                    <TableCell>{incident.assignedTo ? incident.assignedTo.fullName : "—"}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>

        <Pagination page={page} pagination={pagination} onPageChange={setPage} />
      </main>

      <ReportIncidentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        staffOptions={staffOptions}
        onSaved={fetchIncidents}
      />
    </div>
  );
}
