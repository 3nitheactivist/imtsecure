import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { TriangleAlert } from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CATEGORY_LABELS, STATUS_LABELS, STATUS_BADGE_CLASSES } from "@/lib/assetMeta";

const MANAGE_ROLES = ["ADMIN", "ADMINISTRATION"];

function StatusBadge({ status }) {
  return (
    <Badge className={STATUS_BADGE_CLASSES[status] || ""}>{STATUS_LABELS[status] || status}</Badge>
  );
}

function EditAssetDialog({ open, onOpenChange, asset, staffOptions, onSaved }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !asset) return;
    setError("");
    setForm({
      name: asset.name,
      category: asset.category,
      location: asset.location,
      assignedToId: asset.assignedToId || "UNASSIGNED",
      purchaseDate: asset.purchaseDate ? asset.purchaseDate.slice(0, 10) : "",
      value: asset.value ?? "",
      serialNumber: asset.serialNumber || "",
      notes: asset.notes || "",
    });
  }, [open, asset]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.put(`/assets/${asset.id}`, {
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
      setError(err.response?.data?.error?.message || "Failed to update asset.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!form) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Asset</DialogTitle>
          <DialogDescription>Update the core details of this asset.</DialogDescription>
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
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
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
              <Label htmlFor="edit-location">Location</Label>
              <Input
                id="edit-location"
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
              <Label htmlFor="edit-purchaseDate">Purchase Date</Label>
              <Input
                id="edit-purchaseDate"
                type="date"
                value={form.purchaseDate}
                onChange={(e) => update("purchaseDate", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-value">Estimated Value</Label>
              <Input
                id="edit-value"
                type="number"
                min="0"
                step="0.01"
                value={form.value}
                onChange={(e) => update("value", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-serialNumber">Serial Number</Label>
              <Input
                id="edit-serialNumber"
                value={form.serialNumber}
                onChange={(e) => update("serialNumber", e.target.value)}
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea
                id="edit-notes"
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
              {submitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddLogForm({ assetId, currentStatus, staffOptions, onAdded }) {
  const [note, setNote] = useState("");
  const [authorId, setAuthorId] = useState("");
  const [statusChangeTo, setStatusChangeTo] = useState("NONE");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post(`/assets/${assetId}/logs`, {
        authorId,
        note,
        statusChangeTo: statusChangeTo === "NONE" ? null : statusChangeTo,
      });
      setNote("");
      setStatusChangeTo("NONE");
      onAdded();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to add log entry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 border-t pt-4">
      <Label htmlFor="log-note">Add Log Entry</Label>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Unable to add log entry</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Textarea
        id="log-note"
        placeholder="Custody change, maintenance note, or status update..."
        required
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Select value={authorId} onValueChange={setAuthorId}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Author" />
          </SelectTrigger>
          <SelectContent>
            {staffOptions.map((staff) => (
              <SelectItem key={staff.id} value={staff.id}>
                {staff.fullName} ({staff.staffId})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusChangeTo} onValueChange={setStatusChangeTo}>
          <SelectTrigger className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NONE">No status change</SelectItem>
            {Object.entries(STATUS_LABELS)
              .filter(([value]) => value !== currentStatus)
              .map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  Change status to {label}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>

        <Button type="submit" disabled={submitting || !authorId} className="ml-auto">
          {submitting ? "Posting..." : "Post Log Entry"}
        </Button>
      </div>
    </form>
  );
}

function DecommissionDialog({ open, onOpenChange, asset, onConfirm, submitting }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:mx-0">
            <TriangleAlert className="size-5" />
          </div>
          <AlertDialogTitle>Decommission {asset?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This will mark {asset?.name} as DECOMMISSIONED. Its record and full log history are
            preserved for audit purposes — this is a status change, not a deletion, and can be
            reversed later by adding a new log entry with a different status.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={onConfirm} disabled={submitting}>
            {submitting ? "Decommissioning..." : "Decommission"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function AssetDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const canManage = MANAGE_ROLES.includes(user?.role);

  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [staffOptions, setStaffOptions] = useState([]);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [decommissionDialogOpen, setDecommissionDialogOpen] = useState(false);
  const [decommissioning, setDecommissioning] = useState(false);

  const fetchAsset = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/assets/${id}`);
      setAsset(res.data.data.asset);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load asset.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAsset();
  }, [fetchAsset]);

  useEffect(() => {
    api
      .get("/staff", { params: { status: "ACTIVE", pageSize: 100 } })
      .then((res) => setStaffOptions(res.data.data.staff))
      .catch(() => setStaffOptions([]));
  }, []);

  async function confirmDecommission() {
    setDecommissioning(true);
    try {
      await api.delete(`/assets/${asset.id}`);
      setDecommissionDialogOpen(false);
      fetchAsset();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to decommission asset.");
      setDecommissionDialogOpen(false);
    } finally {
      setDecommissioning(false);
    }
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader active="/assets" />

      <main className="mx-auto max-w-4xl px-4 py-8">
        <Link to="/assets" className="mb-4 inline-block text-sm text-muted-foreground hover:text-foreground">
          &larr; Back to Assets
        </Link>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertTitle>Something went wrong</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading && <p className="text-sm text-muted-foreground">Loading...</p>}

        {!loading && asset && (
          <>
            <Card className="mb-6">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">{asset.assetTag}</p>
                    <CardTitle className="text-xl">{asset.name}</CardTitle>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge status={asset.status} />
                    {canManage && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => setEditDialogOpen(true)}>
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={asset.status === "DECOMMISSIONED"}
                          onClick={() => setDecommissionDialogOpen(true)}
                        >
                          Decommission
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
                  <div>
                    <p className="text-muted-foreground">Category</p>
                    <p>{CATEGORY_LABELS[asset.category] || asset.category}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Location</p>
                    <p>{asset.location}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Assigned To</p>
                    <p>{asset.assignedTo ? asset.assignedTo.fullName : "Unassigned"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Purchase Date</p>
                    <p>
                      {asset.purchaseDate
                        ? new Date(asset.purchaseDate).toLocaleDateString()
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Estimated Value</p>
                    <p>{asset.value != null ? `₦${Number(asset.value).toLocaleString()}` : "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Serial Number</p>
                    <p>{asset.serialNumber || "—"}</p>
                  </div>
                </div>
                {asset.notes && (
                  <div>
                    <p className="text-muted-foreground">Notes</p>
                    <p>{asset.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Log History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {asset.logs.length === 0 && (
                  <p className="text-sm text-muted-foreground">No log entries yet.</p>
                )}
                {asset.logs.map((log) => (
                  <div key={log.id} className="border-b pb-3 text-sm last:border-b-0 last:pb-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="font-medium">{log.author.fullName}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                      {log.statusChangeTo && (
                        <Badge className={STATUS_BADGE_CLASSES[log.statusChangeTo] || ""}>
                          Status changed to {STATUS_LABELS[log.statusChangeTo]}
                        </Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground">{log.note}</p>
                  </div>
                ))}

                {canManage && (
                  <AddLogForm
                    assetId={asset.id}
                    currentStatus={asset.status}
                    staffOptions={staffOptions}
                    onAdded={fetchAsset}
                  />
                )}
              </CardContent>
            </Card>
          </>
        )}

        {!loading && !asset && !error && (
          <p className="text-sm text-muted-foreground">Asset not found.</p>
        )}
      </main>

      {asset && (
        <>
          <EditAssetDialog
            open={editDialogOpen}
            onOpenChange={setEditDialogOpen}
            asset={asset}
            staffOptions={staffOptions}
            onSaved={fetchAsset}
          />
          <DecommissionDialog
            open={decommissionDialogOpen}
            onOpenChange={setDecommissionDialogOpen}
            asset={asset}
            onConfirm={confirmDecommission}
            submitting={decommissioning}
          />
        </>
      )}
    </div>
  );
}
