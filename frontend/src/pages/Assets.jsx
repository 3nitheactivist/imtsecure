import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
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
import { CATEGORY_LABELS, STATUS_LABELS, STATUS_BADGE_CLASSES } from "@/lib/assetMeta";

const MANAGE_ROLES = ["ADMIN", "ADMINISTRATION"];

const EMPTY_FORM = {
  name: "",
  category: "OTHER",
  location: "",
  assignedToId: "UNASSIGNED",
  purchaseDate: "",
  value: "",
  serialNumber: "",
  notes: "",
};

function StatusBadge({ status }) {
  return (
    <Badge className={STATUS_BADGE_CLASSES[status] || ""}>{STATUS_LABELS[status] || status}</Badge>
  );
}

function RegisterAssetDialog({ open, onOpenChange, staffOptions, onSaved }) {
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
      await api.post("/assets", {
        ...form,
        assignedToId: form.assignedToId === "UNASSIGNED" ? null : form.assignedToId,
        purchaseDate: form.purchaseDate || null,
        value: form.value === "" ? null : form.value,
        serialNumber: form.serialNumber || null,
        notes: form.notes || null,
      });
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to register asset.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Register Asset</DialogTitle>
          <DialogDescription>Add a new institutional asset to the register.</DialogDescription>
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
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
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
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                required
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
              />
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

            <div className="space-y-2">
              <Label htmlFor="purchaseDate">Purchase Date</Label>
              <Input
                id="purchaseDate"
                type="date"
                value={form.purchaseDate}
                onChange={(e) => update("purchaseDate", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="value">Estimated Value</Label>
              <Input
                id="value"
                type="number"
                min="0"
                step="0.01"
                value={form.value}
                onChange={(e) => update("value", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="serialNumber">Serial Number</Label>
              <Input
                id="serialNumber"
                value={form.serialNumber}
                onChange={(e) => update("serialNumber", e.target.value)}
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={form.notes}
                onChange={(e) => update("notes", e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Register Asset"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Assets() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = MANAGE_ROLES.includes(user?.role);

  const [assets, setAssets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [assignedToId, setAssignedToId] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [staffOptions, setStaffOptions] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/assets", {
        params: {
          page,
          search: search || undefined,
          category: category === "ALL" ? undefined : category,
          status: status === "ALL" ? undefined : status,
          assignedToId: assignedToId === "ALL" ? undefined : assignedToId,
        },
      });
      setAssets(res.data.data.assets);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load assets.");
    } finally {
      setLoading(false);
    }
  }, [page, search, category, status, assignedToId]);

  useEffect(() => {
    const timeout = setTimeout(fetchAssets, 300);
    return () => clearTimeout(timeout);
  }, [fetchAssets]);

  useEffect(() => {
    api
      .get("/staff", { params: { status: "ACTIVE", pageSize: 100 } })
      .then((res) => setStaffOptions(res.data.data.staff))
      .catch(() => setStaffOptions([]));
  }, []);

  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader active="/assets" />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Asset Tracking</h1>
            <p className="text-sm text-muted-foreground">
              Institutional property and equipment register.
            </p>
          </div>
          {canManage && <Button onClick={() => setDialogOpen(true)}>Register Asset</Button>}
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            placeholder="Search by tag, name, or serial..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="max-w-xs"
          />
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
            value={assignedToId}
            onValueChange={(v) => {
              setPage(1);
              setAssignedToId(v);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Assigned To" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Custodians</SelectItem>
              {staffOptions.map((staff) => (
                <SelectItem key={staff.id} value={staff.id}>
                  {staff.fullName} ({staff.staffId})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
                <TableHead>Asset Tag</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && <TableLoadingRow colSpan={6} />}
              {!loading && assets.length === 0 && (
                <TableEmptyRow colSpan={6} message="No assets found." />
              )}
              {!loading &&
                assets.map((asset) => (
                  <TableRow
                    key={asset.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/assets/${asset.id}`)}
                  >
                    <TableCell className="font-medium">{asset.assetTag}</TableCell>
                    <TableCell>{asset.name}</TableCell>
                    <TableCell>{CATEGORY_LABELS[asset.category] || asset.category}</TableCell>
                    <TableCell>{asset.location}</TableCell>
                    <TableCell>{asset.assignedTo ? asset.assignedTo.fullName : "—"}</TableCell>
                    <TableCell>
                      <StatusBadge status={asset.status} />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>

        <Pagination page={page} pagination={pagination} onPageChange={setPage} />
      </main>

      <RegisterAssetDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        staffOptions={staffOptions}
        onSaved={fetchAssets}
      />
    </div>
  );
}
