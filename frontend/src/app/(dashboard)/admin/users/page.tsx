
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import {
  AlertCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  UserCheck,
  UserX,
  Plus,
  X,
  Eye,
  EyeOff,
  LoaderCircle,
  UserPlus,
  CheckCircle2,
  Pencil,
} from "lucide-react";

// ------------------------------------------------------
// Types
// ------------------------------------------------------

interface User {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  role_id: number;
  role_name: string;
  department_id: number | null;
  department_name: string | null;
}

interface UserDirectoryResponse {
  items: User[];
  total: number;
  skip: number;
  limit: number;
}

interface Role {
  id: number;
  name: string;
  description: string;
}

interface Department {
  id: number;
  name: string;
  description: string;
}

interface EditUserForm {
  full_name: string;
  email: string;
  role_id: string;
  department_id: string;
}

interface CreateUserForm {
  full_name: string;
  email: string;
  password: string;
  role_id: string;
  department_id: string;
  is_active: boolean;
}

const initialCreateForm: CreateUserForm = {
  full_name: "",
  email: "",
  password: "",
  role_id: "",
  department_id: "",
  is_active: true,
};

// ------------------------------------------------------
// Component
// ------------------------------------------------------

export default function AdminUsersPage() {
  // Directory state
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create user modal
  const [createOpen, setCreateOpen] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);
  const [departmentsList, setDepartmentsList] = useState<Department[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [createForm, setCreateForm] =
    useState<CreateUserForm>(initialCreateForm);

  // Edit user modal
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<EditUserForm>({
    full_name: "",
    email: "",
    role_id: "",
    department_id: "",
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");

  // Activate / deactivate confirmation state
  const [statusTarget, setStatusTarget] = useState<User | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [statusSuccess, setStatusSuccess] = useState("");

  // ------------------------------------------------------
  // Load users
  // ------------------------------------------------------

  const loadUsers = useCallback(async (quiet = false) => {
    if (quiet) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch("/api/admin/users", {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail || "Unable to load the user directory."
        );
      }

      const result = data as UserDirectoryResponse;

      setUsers(Array.isArray(result.items) ? result.items : []);
      setTotal(result.total ?? 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the user directory."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  // ------------------------------------------------------
  // Load roles and departments
  // ------------------------------------------------------

  const loadFormOptions = useCallback(async () => {
    setOptionsLoading(true);
    setCreateError("");

    try {
      const [rolesResponse, departmentsResponse] = await Promise.all([
        fetch("/api/admin/roles", {
          cache: "no-store",
        }),
        fetch("/api/admin/departments", {
          cache: "no-store",
        }),
      ]);

      const [rolesData, departmentsData] = await Promise.all([
        rolesResponse.json().catch(() => null),
        departmentsResponse.json().catch(() => null),
      ]);

      if (!rolesResponse.ok) {
        throw new Error(
          rolesData?.detail || "Unable to load organizational roles."
        );
      }

      if (!departmentsResponse.ok) {
        throw new Error(
          departmentsData?.detail || "Unable to load departments."
        );
      }

      if (!Array.isArray(rolesData) || !Array.isArray(departmentsData)) {
        throw new Error("The server returned invalid form information.");
      }

      setRolesList(rolesData);
      setDepartmentsList(departmentsData);
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : "Unable to load form information."
      );
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  // ------------------------------------------------------
  // Create user
  // ------------------------------------------------------

  const handleCreateUser = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (createLoading || optionsLoading) return;

    const fullName = createForm.full_name.trim();
    const email = createForm.email.trim().toLowerCase();

    if (!fullName || !email || !createForm.password || !createForm.role_id) {
      setCreateError("Please complete all required fields.");
      return;
    }

    if (createForm.password.length < 12) {
      setCreateError("Password must contain at least 12 characters.");
      return;
    }

    const selectedRole = rolesList.find(
      (role) => role.id === Number(createForm.role_id)
    );

    if (!selectedRole) {
      setCreateError("Please select a valid organizational role.");
      return;
    }

    if (
      selectedRole.name !== "Admin" &&
      !createForm.department_id
    ) {
      setCreateError(
        "A department is required for Manager and Employee accounts."
      );
      return;
    }

    setCreateLoading(true);
    setCreateError("");

    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password: createForm.password,
          role_id: Number(createForm.role_id),
          department_id: createForm.department_id
            ? Number(createForm.department_id)
            : null,
          is_active: createForm.is_active,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail ||
            data?.message ||
            "Unable to create the user account."
        );
      }

      setCreateSuccess(
        `${data.full_name} has been created successfully.`
      );

      setCreateForm(initialCreateForm);
      setShowPassword(false);

      await loadUsers(true);

      // Close after the success message has been displayed.
      window.setTimeout(() => {
        setCreateOpen(false);
        setCreateSuccess("");
        setCreateError("");
      }, 1200);
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : "Unable to create user."
      );
    } finally {
      setCreateLoading(false);
    }
  };

  // ------------------------------------------------------
  // Open and save Edit User
  // ------------------------------------------------------

  const openEditUser = async (user: User) => {
    setEditingUser(user);
    setEditLoading(true);
    setEditSaving(false);
    setEditError("");
    setEditSuccess("");
    setEditForm({
      full_name: user.full_name,
      email: user.email,
      role_id: String(user.role_id),
      department_id: user.department_id ? String(user.department_id) : "",
    });

    try {
      const [userResponse, rolesResponse, departmentsResponse] =
        await Promise.all([
          fetch(`/api/admin/users/${user.id}`, { cache: "no-store" }),
          fetch("/api/admin/roles", { cache: "no-store" }),
          fetch("/api/admin/departments", { cache: "no-store" }),
        ]);

      const [userData, rolesData, departmentsData] = await Promise.all([
        userResponse.json().catch(() => null),
        rolesResponse.json().catch(() => null),
        departmentsResponse.json().catch(() => null),
      ]);

      if (!userResponse.ok) {
        throw new Error(userData?.detail || "Unable to load this user.");
      }
      if (!rolesResponse.ok) {
        throw new Error(rolesData?.detail || "Unable to load roles.");
      }
      if (!departmentsResponse.ok) {
        throw new Error(
          departmentsData?.detail || "Unable to load departments."
        );
      }
      if (!Array.isArray(rolesData) || !Array.isArray(departmentsData)) {
        throw new Error("The server returned invalid role or department data.");
      }

      const currentUser = userData as User;
      setRolesList(rolesData as Role[]);
      setDepartmentsList(departmentsData as Department[]);
      setEditForm({
        full_name: currentUser.full_name,
        email: currentUser.email,
        role_id: String(currentUser.role_id),
        department_id: currentUser.department_id
          ? String(currentUser.department_id)
          : "",
      });
      setEditingUser(currentUser);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Unable to load user details."
      );
    } finally {
      setEditLoading(false);
    }
  };

  const closeEditUser = () => {
    if (editSaving) return;
    setEditingUser(null);
    setEditError("");
    setEditSuccess("");
  };

  const handleUpdateUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingUser || editSaving || editLoading) return;

    const fullName = editForm.full_name.trim();
    const email = editForm.email.trim().toLowerCase();
    const roleId = Number(editForm.role_id);
    const departmentId = editForm.department_id
      ? Number(editForm.department_id)
      : null;
    const selectedEditRole = rolesList.find((role) => role.id === roleId);

    if (!fullName || !email || !roleId || !selectedEditRole) {
      setEditError("Please complete the name, email and role fields.");
      return;
    }
    if (selectedEditRole.name !== "Admin" && !departmentId) {
      setEditError("A department is required for Manager and Employee accounts.");
      return;
    }

    setEditSaving(true);
    setEditError("");

    try {
      const response = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullName,
          email,
          role_id: roleId,
          department_id: departmentId,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.detail || data?.message || "Unable to update this user."
        );
      }

      setEditSuccess(`${data.full_name || fullName} updated successfully.`);
      await loadUsers(true);
      window.setTimeout(() => {
        setEditingUser(null);
        setEditSuccess("");
        setEditError("");
      }, 900);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Unable to update this user."
      );
    } finally {
      setEditSaving(false);
    }
  };

  // ------------------------------------------------------
  // Activate / deactivate user
  // ------------------------------------------------------

  const openStatusConfirmation = (user: User) => {
    setStatusTarget(user);
    setStatusError("");
    setStatusSuccess("");
    setStatusSaving(false);
  };

  const closeStatusConfirmation = () => {
    if (statusSaving) return;
    setStatusTarget(null);
    setStatusError("");
    setStatusSuccess("");
  };

  const handleUpdateUserStatus = async () => {
    if (!statusTarget || statusSaving || statusSuccess) return;

    const targetUser = statusTarget;
    const nextStatus = !targetUser.is_active;

    setStatusSaving(true);
    setStatusError("");

    try {
      const response = await fetch(
        `/api/admin/users/${targetUser.id}/status`,
        {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ is_active: nextStatus }),
          cache: "no-store",
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail ||
            data?.message ||
            `Unable to ${nextStatus ? "activate" : "deactivate"} this account.`
        );
      }

      setStatusSuccess(
        `${data?.full_name || targetUser.full_name} has been ${
          nextStatus ? "activated" : "deactivated"
        } successfully.`
      );

      await loadUsers(true);

      window.setTimeout(() => {
        setStatusTarget(null);
        setStatusSuccess("");
        setStatusError("");
      }, 1000);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : "Unable to update this account's status."
      );
    } finally {
      setStatusSaving(false);
    }
  };

  // ------------------------------------------------------
  // Close modal
  // ------------------------------------------------------

  const closeCreateModal = () => {
    if (createLoading) return;

    setCreateOpen(false);
    setCreateError("");
    setCreateSuccess("");
    setCreateForm(initialCreateForm);
    setShowPassword(false);
  };

  // ------------------------------------------------------
  // Filter users
  // ------------------------------------------------------

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !term ||
        user.full_name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term);

      const matchesRole =
        roleFilter === "all" ||
        user.role_name === roleFilter;

      const matchesDepartment =
        departmentFilter === "all" ||
        (user.department_name ?? "Unassigned") === departmentFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active"
          ? user.is_active
          : !user.is_active);

      return (
        matchesSearch &&
        matchesRole &&
        matchesDepartment &&
        matchesStatus
      );
    });
  }, [users, search, roleFilter, departmentFilter, statusFilter]);

  const roles = useMemo(
    () => [...new Set(users.map((user) => user.role_name))].sort(),
    [users]
  );

  const departments = useMemo(
    () =>
      [
        ...new Set(
          users.map((user) => user.department_name ?? "Unassigned")
        ),
      ].sort(),
    [users]
  );

  // ------------------------------------------------------
  // Statistics
  // ------------------------------------------------------

  const activeCount = users.filter((user) => user.is_active).length;
  const inactiveCount = users.length - activeCount;

  const adminCount = users.filter(
    (user) => user.role_name === "Admin"
  ).length;

  const selectedRole = rolesList.find(
    (role) => role.id === Number(createForm.role_id)
  );

  const departmentRequired =
    selectedRole !== undefined && selectedRole.name !== "Admin";
  const selectedEditRole = rolesList.find(
    (role) => role.id === Number(editForm.role_id)
  );
  const editDepartmentRequired =
    selectedEditRole !== undefined && selectedEditRole.name !== "Admin";

  // ------------------------------------------------------
  // UI
  // ------------------------------------------------------

  return (
    <div className="space-y-7">

      {/* Page heading */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#526dff]">
            Administration / Access control
          </p>

          <h1 className="mt-2 text-[32px] font-semibold tracking-[-.055em] text-[#101828] sm:text-[38px]">
            User Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage workspace identities, organizational assignments and access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadUsers(true)}
            disabled={loading || refreshing}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh directory
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateError("");
              setCreateSuccess("");
              setCreateForm(initialCreateForm);
              setShowPassword(false);
              setCreateOpen(true);
              void loadFormOptions();
            }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#526dff] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#4358e8]"
          >
            <Plus size={15} />
            Create user
          </button>
        </div>
      </div>

      {/* Statistics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total users",
            value: total,
            icon: Users,
            color: "text-blue-600",
            background: "bg-blue-50",
          },
          {
            label: "Active accounts",
            value: activeCount,
            icon: UserCheck,
            color: "text-emerald-600",
            background: "bg-emerald-50",
          },
          {
            label: "Inactive accounts",
            value: inactiveCount,
            icon: UserX,
            color: "text-rose-600",
            background: "bg-rose-50",
          },
          {
            label: "Administrators",
            value: adminCount,
            icon: ShieldCheck,
            color: "text-violet-600",
            background: "bg-violet-50",
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {stat.label}
                </p>

                <span
                  className={`flex size-9 items-center justify-center rounded-xl ${stat.background} ${stat.color}`}
                >
                  <Icon size={17} />
                </span>
              </div>

              <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
                {loading ? "—" : stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* User directory */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Workspace directory
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {filteredUsers.length} of {total} users displayed
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 sm:w-64">
                <Search size={14} className="text-slate-400" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search users..."
                  className="w-full bg-transparent text-xs outline-none"
                />
              </label>

              <select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600"
              >
                <option value="all">All roles</option>

                {roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>

              <select
                value={departmentFilter}
                onChange={(event) =>
                  setDepartmentFilter(event.target.value)
                }
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600"
              >
                <option value="all">All departments</option>

                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-16 text-center text-sm text-slate-500">
            Loading workspace users...
          </div>
        ) : error ? (
          <div className="m-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
            <AlertCircle size={18} />

            <div>
              <p className="font-semibold">Unable to load users</p>
              <p className="mt-1">{error}</p>

              <button
                type="button"
                onClick={() => void loadUsers()}
                className="mt-3 font-semibold underline"
              >
                Try again
              </button>
            </div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-16 text-center">
            <Users size={28} className="mx-auto text-slate-300" />

            <p className="mt-3 text-sm font-semibold text-slate-700">
              No users found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "User",
                    "Role",
                    "Department",
                    "Account status",
                    "User ID",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 text-[9px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => {
                  const initials = user.full_name
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((part) => part[0].toUpperCase())
                    .join("");

                  return (
                    <tr
                      key={user.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-600">
                            {initials || "U"}
                          </span>

                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800">
                              {user.full_name}
                            </p>

                            <p className="mt-1 text-[10px] text-slate-400">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-[10px] font-semibold text-violet-700">
                          {user.role_name}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-600">
                        {user.department_name ?? "Unassigned"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${
                            user.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          <span className="size-1.5 rounded-full bg-current" />

                          {user.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-mono text-[10px] text-slate-400">
                        #{user.id}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void openEditUser(user)}
                            disabled={statusSaving}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 transition hover:border-[#526dff]/40 hover:bg-indigo-50 hover:text-[#526dff] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Pencil size={12} />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => openStatusConfirmation(user)}
                            disabled={statusSaving}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              user.is_active
                                ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            {user.is_active ? (
                              <UserX size={12} />
                            ) : (
                              <UserCheck size={12} />
                            )}
                            {user.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-100 px-5 py-4 text-[10px] text-slate-400">
          Showing {filteredUsers.length} matching users · Live workspace data
        </div>
      </section>

      {/* Edit User Modal */}

      {editingUser && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !editSaving) {
              closeEditUser();
            }
          }}
        >
          <div className="my-6 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Pencil size={18} />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Edit workspace user
                  </h2>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Update identity and organizational assignment · #{editingUser.id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={editSaving}
                onClick={closeEditUser}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                aria-label="Close edit user modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-5 p-6">
              {editError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <p>{editError}</p>
                </div>
              )}
              {editSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
                  <CheckCircle2 size={16} />
                  {editSuccess}
                </div>
              )}

              {editLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
                  <LoaderCircle size={16} className="animate-spin" />
                  Loading user details...
                </div>
              ) : (
                <>
                  <div>
                    <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                      Full name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      maxLength={150}
                      value={editForm.full_name}
                      onChange={(event) => {
                        setEditError("");
                        setEditForm((current) => ({
                          ...current,
                          full_name: event.target.value,
                        }));
                      }}
                      className="h-11 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none transition focus:border-[#526dff] focus:ring-2 focus:ring-[#526dff]/10"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                      Email address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      type="email"
                      maxLength={254}
                      value={editForm.email}
                      onChange={(event) => {
                        setEditError("");
                        setEditForm((current) => ({
                          ...current,
                          email: event.target.value,
                        }));
                      }}
                      className="h-11 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none transition focus:border-[#526dff] focus:ring-2 focus:ring-[#526dff]/10"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                        Organizational role <span className="text-rose-500">*</span>
                      </label>
                      <select
                        required
                        value={editForm.role_id}
                        onChange={(event) => {
                          setEditError("");
                          const nextRole = rolesList.find(
                            (role) => role.id === Number(event.target.value)
                          );
                          setEditForm((current) => ({
                            ...current,
                            role_id: event.target.value,
                            department_id:
                              nextRole?.name === "Admin"
                                ? ""
                                : current.department_id,
                          }));
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#526dff]"
                      >
                        <option value="">Select role</option>
                        {rolesList.map((role) => (
                          <option key={role.id} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                        Department
                        {editDepartmentRequired && (
                          <span className="text-rose-500"> *</span>
                        )}
                      </label>
                      <select
                        required={editDepartmentRequired}
                        disabled={!editForm.role_id || selectedEditRole?.name === "Admin"}
                        value={editForm.department_id}
                        onChange={(event) => {
                          setEditError("");
                          setEditForm((current) => ({
                            ...current,
                            department_id: event.target.value,
                          }));
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#526dff] disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        <option value="">
                          {!editForm.role_id
                            ? "Select role first"
                            : selectedEditRole?.name === "Admin"
                              ? "Not required for Admin"
                              : "Select department"}
                        </option>
                        {departmentsList.map((department) => (
                          <option key={department.id} value={department.id}>
                            {department.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <p className="rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">
                    Account status is not changed here. Use the dedicated account-status action when that feature is enabled.
                  </p>
                </>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  disabled={editSaving}
                  onClick={closeEditUser}
                  className="h-10 rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading || editSaving || Boolean(editSuccess)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#526dff] px-5 text-xs font-semibold text-white transition hover:bg-[#4358e8] disabled:opacity-50"
                >
                  {editSaving && <LoaderCircle size={14} className="animate-spin" />}
                  {editSaving ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activate / Deactivate Confirmation Modal */}

      {statusTarget && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !statusSaving) {
              closeStatusConfirmation();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="status-confirmation-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-start gap-3 border-b border-slate-100 px-6 py-5">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                  statusTarget.is_active
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                {statusTarget.is_active ? (
                  <UserX size={19} />
                ) : (
                  <UserCheck size={19} />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <h2
                  id="status-confirmation-title"
                  className="text-base font-semibold text-slate-900"
                >
                  {statusTarget.is_active
                    ? "Deactivate user account?"
                    : "Activate user account?"}
                </h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Review the account details before confirming this access change.
                </p>
              </div>

              <button
                type="button"
                disabled={statusSaving}
                onClick={closeStatusConfirmation}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                aria-label="Close status confirmation"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              {statusError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <p>{statusError}</p>
                </div>
              )}

              {statusSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
                  <CheckCircle2 size={16} />
                  <p>{statusSuccess}</p>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-800">
                  {statusTarget.full_name}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {statusTarget.email}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                  <span className="rounded-md bg-white px-2 py-1 font-semibold text-slate-600">
                    {statusTarget.role_name}
                  </span>
                  <span>
                    {statusTarget.department_name ?? "Unassigned"}
                  </span>
                  <span className="font-mono">#{statusTarget.id}</span>
                </div>
              </div>

              {!statusSuccess && (
                <p className="text-xs leading-5 text-slate-500">
                  {statusTarget.is_active
                    ? "This user will lose access to NexusOS until an administrator activates the account again."
                    : "This user will regain access to NexusOS after the account is activated."}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  disabled={statusSaving}
                  onClick={closeStatusConfirmation}
                  className="h-10 rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={statusSaving || Boolean(statusSuccess)}
                  onClick={() => void handleUpdateUserStatus()}
                  className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    statusTarget.is_active
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {statusSaving && (
                    <LoaderCircle size={14} className="animate-spin" />
                  )}
                  {statusSaving
                    ? "Updating account..."
                    : statusTarget.is_active
                      ? "Confirm deactivation"
                      : "Confirm activation"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}

      {createOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !createLoading
            ) {
              closeCreateModal();
            }
          }}
        >
          <div className="my-6 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            {/* Modal heading */}

            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <UserPlus size={19} />
                </span>

                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Create workspace user
                  </h2>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Add a new organizational account.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={createLoading}
                onClick={closeCreateModal}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                aria-label="Close create user modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal form */}

            <form onSubmit={handleCreateUser} className="space-y-5 p-6">
              {createError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <p>{createError}</p>
                </div>
              )}

              {createSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
                  <CheckCircle2 size={16} />
                  {createSuccess}
                </div>
              )}

              {optionsLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
                  <LoaderCircle size={16} className="animate-spin" />
                  Loading roles and departments...
                </div>
              ) : (
                <>
                  {/* Full name */}

                  <div>
                    <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                      Full name <span className="text-rose-500">*</span>
                    </label>

                    <input
                      required
                      maxLength={150}
                      value={createForm.full_name}
                      onChange={(event) => {
                        setCreateError("");

                        setCreateForm((current) => ({
                          ...current,
                          full_name: event.target.value,
                        }));
                      }}
                      placeholder="Enter employee's full name"
                      className="h-11 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none transition focus:border-[#526dff] focus:ring-2 focus:ring-[#526dff]/10"
                    />
                  </div>

                  {/* Email */}

                  <div>
                    <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                      Email address <span className="text-rose-500">*</span>
                    </label>

                    <input
                      required
                      type="email"
                      maxLength={254}
                      value={createForm.email}
                      onChange={(event) => {
                        setCreateError("");

                        setCreateForm((current) => ({
                          ...current,
                          email: event.target.value,
                        }));
                      }}
                      placeholder="employee@example.com"
                      className="h-11 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none transition focus:border-[#526dff] focus:ring-2 focus:ring-[#526dff]/10"
                    />
                  </div>

                  {/* Password */}

                  <div>
                    <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                      Temporary password{" "}
                      <span className="text-rose-500">*</span>
                    </label>

                    <div className="relative">
                      <input
                        required
                        type={showPassword ? "text" : "password"}
                        minLength={12}
                        maxLength={128}
                        value={createForm.password}
                        onChange={(event) => {
                          setCreateError("");

                          setCreateForm((current) => ({
                            ...current,
                            password: event.target.value,
                          }));
                        }}
                        placeholder="Minimum 12 characters"
                        className="h-11 w-full rounded-xl border border-slate-200 px-3 pr-12 text-xs outline-none transition focus:border-[#526dff] focus:ring-2 focus:ring-[#526dff]/10"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowPassword((value) => !value)
                        }
                        className="absolute inset-y-0 right-3 text-slate-400 hover:text-slate-700"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>

                    <p className="mt-1.5 text-[10px] text-slate-400">
                      Minimum 12 characters. Share temporary credentials securely.
                    </p>
                  </div>

                  {/* Role and department */}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                        Organizational role{" "}
                        <span className="text-rose-500">*</span>
                      </label>

                      <select
                        required
                        value={createForm.role_id}
                        onChange={(event) => {
                          setCreateError("");

                          const nextRole = rolesList.find(
                            (role) =>
                              role.id === Number(event.target.value)
                          );

                          setCreateForm((current) => ({
                            ...current,
                            role_id: event.target.value,
                            department_id:
                              nextRole?.name === "Admin"
                                ? ""
                                : current.department_id,
                          }));
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#526dff]"
                      >
                        <option value="">Select role</option>

                        {rolesList.map((role) => (
                          <option key={role.id} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-[11px] font-semibold text-slate-700">
                        Department
                        {departmentRequired && (
                          <span className="text-rose-500"> *</span>
                        )}
                      </label>

                      <select
                        required={departmentRequired}
                        disabled={
                          !createForm.role_id ||
                          selectedRole?.name === "Admin"
                        }
                        value={createForm.department_id}
                        onChange={(event) => {
                          setCreateError("");

                          setCreateForm((current) => ({
                            ...current,
                            department_id: event.target.value,
                          }));
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#526dff] disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        <option value="">
                          {!createForm.role_id
                            ? "Select role first"
                            : selectedRole?.name === "Admin"
                              ? "Not required for Admin"
                              : "Select department"}
                        </option>

                        {departmentsList.map((department) => (
                          <option
                            key={department.id}
                            value={department.id}
                          >
                            {department.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Account status */}

                  <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Activate account
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        Allow this user to access NexusOS.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={createForm.is_active}
                      onChange={(event) =>
                        setCreateForm((current) => ({
                          ...current,
                          is_active: event.target.checked,
                        }))
                      }
                      className="size-4 accent-[#526dff]"
                    />
                  </label>
                </>
              )}

              {/* Actions */}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  disabled={createLoading}
                  onClick={closeCreateModal}
                  className="h-10 rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    optionsLoading ||
                    createLoading ||
                    Boolean(createSuccess)
                  }
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#526dff] px-5 text-xs font-semibold text-white transition hover:bg-[#4358e8] disabled:opacity-50"
                >
                  {createLoading ? (
                    <LoaderCircle
                      size={14}
                      className="animate-spin"
                    />
                  ) : (
                    <UserPlus size={14} />
                  )}

                  {createLoading
                    ? "Creating account..."
                    : "Create user"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
