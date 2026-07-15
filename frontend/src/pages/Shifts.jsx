import { Fragment, useCallback, useEffect, useState } from "react";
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
import {
  SHIFT_TYPES,
  SHIFT_TYPE_LABELS,
  STATUS_LABELS,
  STATUS_BADGE_CLASSES,
  toDateStr,
  getMonday,
} from "@/lib/shiftMeta";

const MANAGE_ROLES = ["ADMIN", "SECURITY_OPERATIONS"];

function StatusBadge({ status }) {
  return (
    <Badge className={`shrink-0 ${STATUS_BADGE_CLASSES[status] || ""}`}>
      {STATUS_LABELS[status] || status}
    </Badge>
  );
}

function AssignShiftDialog({ open, onOpenChange, date, shiftType, staffOptions, onSaved }) {
  const [staffId, setStaffId] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStaffId("");
    setLocation("");
    setNotes("");
    setError("");
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/shifts", {
        staffId,
        shiftDate: toDateStr(date),
        shiftType,
        location,
        notes: notes || null,
      });
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to assign shift.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Shift</DialogTitle>
          <DialogDescription>
            {date &&
              `${date.toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })} — ${SHIFT_TYPE_LABELS[shiftType]} shift`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Unable to assign shift</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label>Staff Member</Label>
            <Select value={staffId} onValueChange={setStaffId}>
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
            <Label htmlFor="assign-location">Location / Post</Label>
            <Input
              id="assign-location"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="assign-notes">Notes</Label>
            <Textarea id="assign-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !staffId}>
              {submitting ? "Assigning..." : "Assign Shift"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ViewEditShiftDialog({ open, onOpenChange, shift, staffOptions, onSaved, onRequestDelete }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !shift) return;
    setError("");
    setForm({
      staffId: shift.staffId,
      location: shift.location,
      status: shift.status,
      notes: shift.notes || "",
    });
  }, [open, shift]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.put(`/shifts/${shift.id}`, { ...form, notes: form.notes || null });
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to update shift.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!form || !shift) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Shift Details</DialogTitle>
          <DialogDescription>
            {new Date(shift.shiftDate).toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}{" "}
            — {SHIFT_TYPE_LABELS[shift.shiftType]} shift
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Unable to save</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label>Staff Member</Label>
            <Select value={form.staffId} onValueChange={(v) => update("staffId", v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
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
            <Label htmlFor="edit-shift-location">Location / Post</Label>
            <Input
              id="edit-shift-location"
              required
              value={form.location}
              onChange={(e) => update("location", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => update("status", v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-shift-notes">Notes</Label>
            <Textarea
              id="edit-shift-notes"
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              className="mr-auto"
              onClick={() => onRequestDelete(shift)}
            >
              Delete
            </Button>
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

function DeleteShiftDialog({ open, onOpenChange, shift, onConfirm, submitting }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:mx-0">
            <TriangleAlert className="size-5" />
          </div>
          <AlertDialogTitle>Delete shift for {shift?.staff.fullName}?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently remove this shift from the roster. Unlike incidents, deleted
            shifts are not preserved — this action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={onConfirm} disabled={submitting}>
            {submitting ? "Deleting..." : "Delete"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function Shifts() {
  const { user } = useAuth();
  const canManage = MANAGE_ROLES.includes(user?.role);

  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [staffOptions, setStaffOptions] = useState([]);

  const [assignContext, setAssignContext] = useState(null);
  const [viewShift, setViewShift] = useState(null);
  const [deleteShift, setDeleteShift] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const fetchShifts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/shifts", { params: { weekOf: toDateStr(weekStart) } });
      setShifts(res.data.data.shifts);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load shifts.");
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    fetchShifts();
  }, [fetchShifts]);

  useEffect(() => {
    api
      .get("/staff", { params: { status: "ACTIVE", pageSize: 100 } })
      .then((res) => setStaffOptions(res.data.data.staff))
      .catch(() => setStaffOptions([]));
  }, []);

  const shiftsByCell = {};
  for (const shift of shifts) {
    const key = `${shift.shiftDate.slice(0, 10)}_${shift.shiftType}`;
    (shiftsByCell[key] ||= []).push(shift);
  }

  function goToWeek(delta) {
    setWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + delta * 7);
      return next;
    });
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api.delete(`/shifts/${deleteShift.id}`);
      setDeleteShift(null);
      fetchShifts();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to delete shift.");
      setDeleteShift(null);
    } finally {
      setDeleting(false);
    }
  }

  const weekEnd = weekDays[6];

  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader active="/shifts" />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">Shift Scheduling</h1>
          <p className="text-sm text-muted-foreground">Weekly duty roster for security personnel.</p>
        </div>

        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => goToWeek(-1)}>
              Previous
            </Button>
            <Button variant="outline" size="sm" onClick={() => setWeekStart(getMonday(new Date()))}>
              This Week
            </Button>
            <Button variant="outline" size="sm" onClick={() => goToWeek(1)}>
              Next
            </Button>
          </div>
          <p className="text-sm font-medium">
            {weekStart.toLocaleDateString(undefined, { month: "short", day: "numeric" })} –{" "}
            {weekEnd.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertTitle>Something went wrong</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="overflow-x-auto rounded-xl border bg-card">
          {loading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Loading...</p>
          ) : (
            <div className="grid min-w-[900px] grid-cols-[120px_repeat(7,minmax(140px,1fr))]">
              <div className="border-r border-b bg-muted/40 p-2 text-xs font-medium text-muted-foreground">
                Shift
              </div>
              {weekDays.map((day) => (
                <div
                  key={toDateStr(day)}
                  className="border-r border-b bg-muted/40 p-2 text-center text-xs font-medium last:border-r-0"
                >
                  <div>{day.toLocaleDateString(undefined, { weekday: "short" })}</div>
                  <div className="text-muted-foreground">
                    {day.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </div>
                </div>
              ))}

              {SHIFT_TYPES.map((type) => (
                <Fragment key={type}>
                  <div className="border-r border-b p-2 text-sm font-medium">
                    {SHIFT_TYPE_LABELS[type]}
                  </div>
                  {weekDays.map((day) => {
                    const cellKey = `${toDateStr(day)}_${type}`;
                    const cellShifts = shiftsByCell[cellKey] || [];
                    return (
                      <div
                        key={cellKey}
                        className="min-h-20 space-y-1 border-r border-b p-2 last:border-r-0"
                      >
                        {cellShifts.map((shift) => (
                          <button
                            key={shift.id}
                            type="button"
                            onClick={() => setViewShift(shift)}
                            className="flex w-full items-center justify-between gap-1 rounded-md border bg-background px-2 py-1 text-left text-xs hover:bg-muted"
                          >
                            <span className="truncate">{shift.staff.fullName}</span>
                            <StatusBadge status={shift.status} />
                          </button>
                        ))}
                        {cellShifts.length === 0 &&
                          (canManage ? (
                            <button
                              type="button"
                              onClick={() => setAssignContext({ date: day, shiftType: type })}
                              className="w-full rounded-md border border-dashed px-2 py-1 text-xs text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                            >
                              + Assign
                            </button>
                          ) : (
                            <p className="px-2 py-1 text-xs text-muted-foreground">Unassigned</p>
                          ))}
                        {cellShifts.length > 0 && canManage && (
                          <button
                            type="button"
                            onClick={() => setAssignContext({ date: day, shiftType: type })}
                            className="w-full rounded-md border border-dashed px-2 py-0.5 text-xs text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    );
                  })}
                </Fragment>
              ))}
            </div>
          )}
        </div>
      </main>

      <AssignShiftDialog
        open={Boolean(assignContext)}
        onOpenChange={(open) => !open && setAssignContext(null)}
        date={assignContext?.date}
        shiftType={assignContext?.shiftType}
        staffOptions={staffOptions}
        onSaved={fetchShifts}
      />

      <ViewEditShiftDialog
        open={Boolean(viewShift)}
        onOpenChange={(open) => !open && setViewShift(null)}
        shift={viewShift}
        staffOptions={staffOptions}
        onSaved={fetchShifts}
        onRequestDelete={(shift) => {
          setViewShift(null);
          setDeleteShift(shift);
        }}
      />

      <DeleteShiftDialog
        open={Boolean(deleteShift)}
        onOpenChange={(open) => !open && setDeleteShift(null)}
        shift={deleteShift}
        onConfirm={confirmDelete}
        submitting={deleting}
      />
    </div>
  );
}
