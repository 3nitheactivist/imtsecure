import { useCallback, useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AppHeader } from "@/components/AppHeader";
import { Pagination } from "@/components/Pagination";
import { TableLoadingRow, TableEmptyRow } from "@/components/TableStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const DEPARTMENT_LABELS = {
  SECURITY_OPERATIONS: "Security Operations",
  INTELLIGENCE_TRAINING: "Intelligence, Planning & Training",
  ADMINISTRATION: "Administration",
};

const STATUS_LABELS = {
  ACTIVE: "Active",
  ON_LEAVE: "On Leave",
  SUSPENDED: "Suspended",
  TERMINATED: "Terminated",
};

const STATUS_BADGE_CLASSES = {
  ACTIVE: "border-transparent bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  ON_LEAVE:
    "border-transparent bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
  SUSPENDED:
    "border-transparent bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  TERMINATED: "border-transparent bg-muted text-muted-foreground",
};

const USER_ROLE_LABELS = {
  ADMIN: "Administrator",
  SECURITY_OPERATIONS: "Security Operations",
  INTELLIGENCE_TRAINING: "Intelligence, Planning & Training",
  ADMINISTRATION: "Administration",
  MANAGEMENT: "Management",
};

const EMPTY_FORM = {
  fullName: "",
  staffId: "",
  department: "SECURITY_OPERATIONS",
  position: "",
  phoneNumber: "",
  email: "",
  dateEmployed: "",
  status: "ACTIVE",
};

function StatusBadge({ status }) {
  return (
    <Badge className={STATUS_BADGE_CLASSES[status] || ""}>
      {STATUS_LABELS[status] || status}
    </Badge>
  );
}

function StaffFormDialog({ open, onOpenChange, staff, onSaved }) {
  const isEditing = Boolean(staff);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (staff) {
      setForm({
        fullName: staff.fullName || "",
        staffId: staff.staffId || "",
        department: staff.department,
        position: staff.position || "",
        phoneNumber: staff.phoneNumber || "",
        email: staff.email || "",
        dateEmployed: staff.dateEmployed ? staff.dateEmployed.slice(0, 10) : "",
        status: staff.status,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, staff]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isEditing) {
        await api.put(`/staff/${staff.id}`, form);
      } else {
        await api.post("/staff", form);
      }
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to save staff record.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Staff Record" : "Add Staff"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update this staff member's details."
              : "Enter details for the new staff record."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Unable to save</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isEditing && (
            <div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">
              {staff.user ? (
                <p>
                  <span className="text-muted-foreground">System access: </span>
                  Yes — {USER_ROLE_LABELS[staff.user.role] || staff.user.role}
                  {!staff.user.isActive && (
                    <span className="text-muted-foreground"> (account inactive)</span>
                  )}
                </p>
              ) : (
                <p className="text-muted-foreground">No system access — not linked to a user account.</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                required
                value={form.fullName}
                onChange={(e) => update("fullName", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="staffId">Staff ID</Label>
              <Input
                id="staffId"
                required
                value={form.staffId}
                onChange={(e) => update("staffId", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="position">Position</Label>
              <Input
                id="position"
                required
                value={form.position}
                onChange={(e) => update("position", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Department</Label>
              <Select value={form.department} onValueChange={(v) => update("department", v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(DEPARTMENT_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {isEditing && (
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
            )}

            <div className="space-y-2">
              <Label htmlFor="phoneNumber">Phone Number</Label>
              <Input
                id="phoneNumber"
                required
                value={form.phoneNumber}
                onChange={(e) => update("phoneNumber", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dateEmployed">Date Employed</Label>
              <Input
                id="dateEmployed"
                type="date"
                required
                value={form.dateEmployed}
                onChange={(e) => update("dateEmployed", e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Add Staff"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TerminateDialog({ open, onOpenChange, staff, onConfirm, submitting }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:mx-0">
            <TriangleAlert className="size-5" />
          </div>
          <AlertDialogTitle>Terminate {staff?.fullName}?</AlertDialogTitle>
          <AlertDialogDescription>
            This will mark {staff?.fullName} as TERMINATED. Their record is preserved for
            audit purposes but they&apos;ll no longer appear as active staff. This action
            can be reversed later by editing their status.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={onConfirm} disabled={submitting}>
            {submitting ? "Terminating..." : "Terminate"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function Staff() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "ADMINISTRATION";

  const [staffList, setStaffList] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);

  const [terminateDialogOpen, setTerminateDialogOpen] = useState(false);
  const [staffToTerminate, setStaffToTerminate] = useState(null);
  const [terminating, setTerminating] = useState(false);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/staff", {
        params: {
          page,
          search: search || undefined,
          department: department === "ALL" ? undefined : department,
        },
      });
      setStaffList(res.data.data.staff);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load staff records.");
    } finally {
      setLoading(false);
    }
  }, [page, search, department]);

  useEffect(() => {
    const timeout = setTimeout(fetchStaff, 300);
    return () => clearTimeout(timeout);
  }, [fetchStaff]);

  function openAddDialog() {
    setEditingStaff(null);
    setDialogOpen(true);
  }

  function openEditDialog(staff) {
    if (!canManage) return;
    setEditingStaff(staff);
    setDialogOpen(true);
  }

  function openTerminateDialog(staff) {
    setStaffToTerminate(staff);
    setTerminateDialogOpen(true);
  }

  async function confirmTerminate() {
    setTerminating(true);
    try {
      await api.delete(`/staff/${staffToTerminate.id}`);
      setTerminateDialogOpen(false);
      fetchStaff();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to update staff status.");
    } finally {
      setTerminating(false);
    }
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader active="/staff" />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Staff Management</h1>
            <p className="text-sm text-muted-foreground">
              Security department personnel records.
            </p>
          </div>
          {canManage && <Button onClick={openAddDialog}>Add Staff</Button>}
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            placeholder="Search by name or staff ID..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="max-w-xs"
          />
          <Select
            value={department}
            onValueChange={(v) => {
              setPage(1);
              setDepartment(v);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Departments</SelectItem>
              {Object.entries(DEPARTMENT_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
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
                <TableHead>Name</TableHead>
                <TableHead>Staff ID</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>Status</TableHead>
                {canManage && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && <TableLoadingRow colSpan={canManage ? 6 : 5} />}
              {!loading && staffList.length === 0 && (
                <TableEmptyRow colSpan={canManage ? 6 : 5} message="No staff records found." />
              )}
              {!loading &&
                staffList.map((staff) => (
                  <TableRow
                    key={staff.id}
                    className={canManage ? "cursor-pointer" : ""}
                    onClick={() => openEditDialog(staff)}
                  >
                    <TableCell className="font-medium">{staff.fullName}</TableCell>
                    <TableCell>{staff.staffId}</TableCell>
                    <TableCell>{DEPARTMENT_LABELS[staff.department] || staff.department}</TableCell>
                    <TableCell>{staff.position}</TableCell>
                    <TableCell>
                      <StatusBadge status={staff.status} />
                    </TableCell>
                    {canManage && (
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={staff.status === "TERMINATED"}
                          onClick={(e) => {
                            e.stopPropagation();
                            openTerminateDialog(staff);
                          }}
                        >
                          Terminate
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>

        <Pagination page={page} pagination={pagination} onPageChange={setPage} />
      </main>

      <StaffFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        staff={editingStaff}
        onSaved={fetchStaff}
      />

      <TerminateDialog
        open={terminateDialogOpen}
        onOpenChange={setTerminateDialogOpen}
        staff={staffToTerminate}
        onConfirm={confirmTerminate}
        submitting={terminating}
      />
    </div>
  );
}
