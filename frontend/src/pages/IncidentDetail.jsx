import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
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
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  SEVERITY_BADGE_CLASSES,
  STATUS_LABELS,
  STATUS_BADGE_CLASSES,
} from "@/lib/incidentMeta";

const MANAGE_ROLES = ["ADMIN", "SECURITY_OPERATIONS", "INTELLIGENCE_TRAINING"];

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

function EditIncidentDialog({ open, onOpenChange, incident, staffOptions, onSaved }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !incident) return;
    setError("");
    setForm({
      title: incident.title,
      description: incident.description,
      category: incident.category,
      severity: incident.severity,
      location: incident.location,
      dateOccurred: incident.dateOccurred.slice(0, 10),
      assignedToId: incident.assignedToId || "UNASSIGNED",
      resolutionNotes: incident.resolutionNotes || "",
    });
  }, [open, incident]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.put(`/incidents/${incident.id}`, {
        ...form,
        assignedToId: form.assignedToId === "UNASSIGNED" ? null : form.assignedToId,
        resolutionNotes: form.resolutionNotes || null,
      });
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to update incident.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!form) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Incident</DialogTitle>
          <DialogDescription>Update the core details of this incident.</DialogDescription>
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
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                required
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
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
              <Label htmlFor="edit-location">Location</Label>
              <Input
                id="edit-location"
                required
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-dateOccurred">Date Occurred</Label>
              <Input
                id="edit-dateOccurred"
                type="date"
                required
                value={form.dateOccurred}
                onChange={(e) => update("dateOccurred", e.target.value)}
              />
            </div>

            <div className="col-span-2 space-y-2">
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

            <div className="col-span-2 space-y-2">
              <Label htmlFor="edit-resolutionNotes">Resolution Notes</Label>
              <Textarea
                id="edit-resolutionNotes"
                value={form.resolutionNotes}
                onChange={(e) => update("resolutionNotes", e.target.value)}
                placeholder="Filled in once the incident is resolved or closed"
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

function AddUpdateForm({ incidentId, currentStatus, staffOptions, onAdded }) {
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
      await api.post(`/incidents/${incidentId}/updates`, {
        authorId,
        note,
        statusChangeTo: statusChangeTo === "NONE" ? null : statusChangeTo,
      });
      setNote("");
      setStatusChangeTo("NONE");
      onAdded();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to add update.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 border-t pt-4">
      <Label htmlFor="update-note">Add Update</Label>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Unable to add update</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Textarea
        id="update-note"
        placeholder="What's the latest on this incident?"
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
          {submitting ? "Posting..." : "Post Update"}
        </Button>
      </div>
    </form>
  );
}

export default function IncidentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const canManage = MANAGE_ROLES.includes(user?.role);

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [staffOptions, setStaffOptions] = useState([]);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const fetchIncident = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/incidents/${id}`);
      setIncident(res.data.data.incident);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load incident.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchIncident();
  }, [fetchIncident]);

  useEffect(() => {
    api
      .get("/staff", { params: { status: "ACTIVE", pageSize: 100 } })
      .then((res) => setStaffOptions(res.data.data.staff))
      .catch(() => setStaffOptions([]));
  }, []);

  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader active="/incidents" />

      <main className="mx-auto max-w-4xl px-4 py-8">
        <Link to="/incidents" className="mb-4 inline-block text-sm text-muted-foreground hover:text-foreground">
          &larr; Back to Incidents
        </Link>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertTitle>Something went wrong</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading && <p className="text-sm text-muted-foreground">Loading...</p>}

        {!loading && incident && (
          <>
            <Card className="mb-6">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">{incident.incidentNumber}</p>
                    <CardTitle className="text-xl">{incident.title}</CardTitle>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <SeverityBadge severity={incident.severity} />
                    <StatusBadge status={incident.status} />
                    {canManage && (
                      <Button variant="outline" size="sm" onClick={() => setEditDialogOpen(true)}>
                        Edit
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <p>{incident.description}</p>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
                  <div>
                    <p className="text-muted-foreground">Category</p>
                    <p>{CATEGORY_LABELS[incident.category] || incident.category}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Location</p>
                    <p>{incident.location}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Date Occurred</p>
                    <p>{new Date(incident.dateOccurred).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Date Reported</p>
                    <p>{new Date(incident.dateReported).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Reported By</p>
                    <p>{incident.reportedBy.fullName}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Assigned To</p>
                    <p>{incident.assignedTo ? incident.assignedTo.fullName : "Unassigned"}</p>
                  </div>
                </div>
                {incident.resolutionNotes && (
                  <div>
                    <p className="text-muted-foreground">Resolution Notes</p>
                    <p>{incident.resolutionNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Activity Timeline</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {incident.updates.length === 0 && (
                  <p className="text-sm text-muted-foreground">No updates yet.</p>
                )}
                {incident.updates.map((update) => (
                  <div key={update.id} className="border-b pb-3 text-sm last:border-b-0 last:pb-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="font-medium">{update.author.fullName}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(update.createdAt).toLocaleString()}
                      </span>
                      {update.statusChangeTo && (
                        <Badge className={STATUS_BADGE_CLASSES[update.statusChangeTo] || ""}>
                          Status changed to {STATUS_LABELS[update.statusChangeTo]}
                        </Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground">{update.note}</p>
                  </div>
                ))}

                {canManage && (
                  <AddUpdateForm
                    incidentId={incident.id}
                    currentStatus={incident.status}
                    staffOptions={staffOptions}
                    onAdded={fetchIncident}
                  />
                )}
              </CardContent>
            </Card>
          </>
        )}

        {!loading && !incident && !error && (
          <p className="text-sm text-muted-foreground">Incident not found.</p>
        )}
      </main>

      {incident && (
        <EditIncidentDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          incident={incident}
          staffOptions={staffOptions}
          onSaved={fetchIncident}
        />
      )}
    </div>
  );
}
