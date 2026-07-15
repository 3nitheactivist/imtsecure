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

const ROLE_LABELS = {
  ADMIN: "Administrator",
  SECURITY_OPERATIONS: "Security Operations",
  INTELLIGENCE_TRAINING: "Intelligence, Planning & Training",
  ADMINISTRATION: "Administration",
  MANAGEMENT: "Management",
};

const ROLE_BADGE_CLASSES = {
  ADMIN: "border-transparent bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  SECURITY_OPERATIONS:
    "border-transparent bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  INTELLIGENCE_TRAINING:
    "border-transparent bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
  ADMINISTRATION:
    "border-transparent bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  MANAGEMENT:
    "border-transparent bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
};

const ACTIVE_BADGE_CLASSES = {
  true: "border-transparent bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  false: "border-transparent bg-muted text-muted-foreground",
};

function RoleBadge({ role }) {
  return <Badge className={ROLE_BADGE_CLASSES[role] || ""}>{ROLE_LABELS[role] || role}</Badge>;
}

function ActiveBadge({ isActive }) {
  return <Badge className={ACTIVE_BADGE_CLASSES[isActive]}>{isActive ? "Active" : "Inactive"}</Badge>;
}

const EMPTY_FORM = {
  fullName: "",
  email: "",
  password: "",
  role: "SECURITY_OPERATIONS",
  staffId: "NONE",
};

function UserFormDialog({ open, onOpenChange, user, staffOptions, onSaved }) {
  const isEditing = Boolean(user);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (user) {
      setForm({
        fullName: user.fullName,
        email: user.email,
        password: "",
        role: user.role,
        staffId: user.staff?.id || "NONE",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, user]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  const availableStaff = staffOptions.filter((s) => !s.userId || s.userId === user?.id);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isEditing) {
        await api.put(`/users/${user.id}`, {
          role: form.role,
          staffId: form.staffId === "NONE" ? null : form.staffId,
        });
      } else {
        await api.post("/users", {
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          role: form.role,
          staffId: form.staffId === "NONE" ? null : form.staffId,
        });
      }
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to save user account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit User" : "Create User"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update this account's role and staff link."
              : "Create a new system login."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Unable to save</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isEditing ? (
            <div className="space-y-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
              <p className="font-medium">{form.fullName}</p>
              <p className="text-muted-foreground">{form.email}</p>
            </div>
          ) : (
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
              <div className="col-span-2 space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                />
              </div>
              <div className="col-span-2 space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={form.role} onValueChange={(v) => update("role", v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Linked Staff Record</Label>
            <Select value={form.staffId} onValueChange={(v) => update("staffId", v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">No staff link</SelectItem>
                {availableStaff.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id}>
                    {staff.fullName} ({staff.staffId})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Create User"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeactivateDialog({ open, onOpenChange, user, onConfirm, submitting }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:mx-0">
            <TriangleAlert className="size-5" />
          </div>
          <AlertDialogTitle>Deactivate {user?.fullName}?</AlertDialogTitle>
          <AlertDialogDescription>
            This will immediately prevent {user?.fullName} from logging in. Their account and
            audit history are preserved — this can be reversed later by reactivating the account.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={onConfirm} disabled={submitting}>
            {submitting ? "Deactivating..." : "Deactivate"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function Users() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [isActive, setIsActive] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [staffOptions, setStaffOptions] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
  const [userToDeactivate, setUserToDeactivate] = useState(null);
  const [deactivating, setDeactivating] = useState(false);
  const [activatingId, setActivatingId] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/users", {
        params: {
          page,
          search: search || undefined,
          role: role === "ALL" ? undefined : role,
          isActive: isActive === "ALL" ? undefined : isActive,
        },
      });
      setUsers(res.data.data.users);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to load user accounts.");
    } finally {
      setLoading(false);
    }
  }, [page, search, role, isActive]);

  useEffect(() => {
    const timeout = setTimeout(fetchUsers, 300);
    return () => clearTimeout(timeout);
  }, [fetchUsers]);

  useEffect(() => {
    api
      .get("/staff", { params: { pageSize: 100 } })
      .then((res) => setStaffOptions(res.data.data.staff))
      .catch(() => setStaffOptions([]));
  }, []);

  function openAddDialog() {
    setEditingUser(null);
    setDialogOpen(true);
  }

  function openEditDialog(user) {
    setEditingUser(user);
    setDialogOpen(true);
  }

  function openDeactivateDialog(user) {
    setUserToDeactivate(user);
    setDeactivateDialogOpen(true);
  }

  async function confirmDeactivate() {
    setDeactivating(true);
    try {
      await api.put(`/users/${userToDeactivate.id}`, { isActive: false });
      setDeactivateDialogOpen(false);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to deactivate account.");
      setDeactivateDialogOpen(false);
    } finally {
      setDeactivating(false);
    }
  }

  async function handleActivate(user) {
    setActivatingId(user.id);
    try {
      await api.put(`/users/${user.id}`, { isActive: true });
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to activate account.");
    } finally {
      setActivatingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader active="/users" />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">User Management</h1>
            <p className="text-sm text-muted-foreground">
              System logins, roles, and staff-record links.
            </p>
          </div>
          <Button onClick={openAddDialog}>Create User</Button>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="max-w-xs"
          />
          <Select
            value={role}
            onValueChange={(v) => {
              setPage(1);
              setRole(v);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Roles</SelectItem>
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={isActive}
            onValueChange={(v) => {
              setPage(1);
              setIsActive(v);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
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
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Linked Staff</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && <TableLoadingRow colSpan={7} />}
              {!loading && users.length === 0 && (
                <TableEmptyRow colSpan={7} message="No user accounts found." />
              )}
              {!loading &&
                users.map((u) => (
                  <TableRow key={u.id} className="cursor-pointer" onClick={() => openEditDialog(u)}>
                    <TableCell className="font-medium">{u.fullName}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <RoleBadge role={u.role} />
                    </TableCell>
                    <TableCell>{u.staff ? u.staff.fullName : "— none —"}</TableCell>
                    <TableCell>
                      <ActiveBadge isActive={u.isActive} />
                    </TableCell>
                    <TableCell>{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      {u.isActive ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={u.id === currentUser?.id}
                          title={
                            u.id === currentUser?.id
                              ? "You cannot deactivate your own account"
                              : undefined
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            openDeactivateDialog(u);
                          }}
                        >
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={activatingId === u.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleActivate(u);
                          }}
                        >
                          {activatingId === u.id ? "Activating..." : "Activate"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>

        <Pagination page={page} pagination={pagination} onPageChange={setPage} />
      </main>

      <UserFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        user={editingUser}
        staffOptions={staffOptions}
        onSaved={fetchUsers}
      />

      <DeactivateDialog
        open={deactivateDialogOpen}
        onOpenChange={setDeactivateDialogOpen}
        user={userToDeactivate}
        onConfirm={confirmDeactivate}
        submitting={deactivating}
      />
    </div>
  );
}
