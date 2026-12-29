
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  Circle,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  ShieldCheck,
  Users,
  UserCog,
  Building2,
  X,
} from "lucide-react";

// ------------------------------------------------------
// Types
// ------------------------------------------------------

interface Role {
  id: number;
  name: string;
  description: string | null;
}

interface Permission {
  id: number;
  key: string;
  name: string;
  description: string | null;
}

type PermissionCategory = {
  key: string;
  title: string;
  description: string;
  icon: typeof Users;
  permissions: Permission[];
};

const CATEGORY_CONFIG = [
  {
    key: "users",
    title: "User Management",
    description: "Control access to organizational user accounts.",
    icon: Users,
  },
  {
    key: "roles",
    title: "Role Management",
    description: "Control access to organizational roles and policies.",
    icon: ShieldCheck,
  },
  {
    key: "departments",
    title: "Department Management",
    description: "Control access to department administration.",
    icon: Building2,
  },
];

const ROLE_ICONS: Record<string, typeof Shield> = {
  Admin: ShieldCheck,
  Manager: UserCog,
  Employee: Users,
};

// ------------------------------------------------------
// Component
// ------------------------------------------------------

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);

  const [assignedPermissions, setAssignedPermissions] = useState<number[]>([]);
  const [draftPermissions, setDraftPermissions] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  // ------------------------------------------------------
  // Derived values
  // ------------------------------------------------------

  const selectedRole = roles.find(
    (role) => role.id === selectedRoleId
  );

  const isAdminRole = selectedRole?.name === "Admin";

  const hasChanges = useMemo(() => {
    if (assignedPermissions.length !== draftPermissions.length) {
      return true;
    }

    return assignedPermissions.some(
      (id) => !draftPermissions.includes(id)
    );
  }, [assignedPermissions, draftPermissions]);

  const categories: PermissionCategory[] = useMemo(
    () =>
      CATEGORY_CONFIG.map((category) => ({
        ...category,
        permissions: permissions
          .filter((permission) =>
            permission.key.startsWith(`${category.key}.`)
          )
          .sort((a, b) => a.id - b.id),
      })),
    [permissions]
  );

  const assignedCount = draftPermissions.length;

  // ------------------------------------------------------
  // API helpers
  // ------------------------------------------------------

  const readResponse = async (response: Response) => {
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.detail ||
          data?.message ||
          `Request failed with status ${response.status}.`
      );
    }

    return data;
  };

  // ------------------------------------------------------
  // Load roles and permissions
  // ------------------------------------------------------

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [rolesResponse, permissionsResponse] = await Promise.all([
        fetch("/api/admin/roles", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        }),
        fetch("/api/admin/permissions", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        }),
      ]);

      const [rolesData, permissionsData] = await Promise.all([
        readResponse(rolesResponse),
        readResponse(permissionsResponse),
      ]);

      if (!Array.isArray(rolesData)) {
        throw new Error("Invalid roles response from the server.");
      }

      if (!Array.isArray(permissionsData)) {
        throw new Error("Invalid permissions response from the server.");
      }

      setRoles(rolesData);
      setPermissions(permissionsData);

      if (rolesData.length > 0) {
        const adminRole = rolesData.find(
          (role: Role) => role.name === "Admin"
        );

        setSelectedRoleId(adminRole?.id ?? rolesData[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load role management data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  // ------------------------------------------------------
  // Load selected role permissions
  // ------------------------------------------------------

  const loadRolePermissions = useCallback(
    async (roleId: number, quiet = false) => {
      if (quiet) {
        setRefreshing(true);
      } else {
        setRoleLoading(true);
      }

      setSaveError("");
      setSuccess("");

      try {
        const response = await fetch(
          `/api/admin/roles/${roleId}/permissions`,
          {
            headers: { Accept: "application/json" },
            cache: "no-store",
          }
        );

        const data = await readResponse(response);

        if (!Array.isArray(data)) {
          throw new Error("Invalid role permissions response.");
        }

        const ids = data.map((permission: Permission) => permission.id);

        setAssignedPermissions(ids);
        setDraftPermissions(ids);
      } catch (err) {
        setAssignedPermissions([]);
        setDraftPermissions([]);

        setSaveError(
          err instanceof Error
            ? err.message
            : "Unable to load role permissions."
        );
      } finally {
        setRoleLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedRoleId !== null) {
      void loadRolePermissions(selectedRoleId);
    }
  }, [selectedRoleId, loadRolePermissions]);

  // ------------------------------------------------------
  // Role selection
  // ------------------------------------------------------

  const handleRoleSelection = (roleId: number) => {
    if (roleId === selectedRoleId || saving || roleLoading) return;

    if (hasChanges) {
      const discard = window.confirm(
        "You have unsaved permission changes. Discard them and switch roles?"
      );

      if (!discard) return;
    }

    setSaveError("");
    setSuccess("");
    setSelectedRoleId(roleId);
  };

  // ------------------------------------------------------
  // Permission toggle
  // ------------------------------------------------------

  const togglePermission = (permissionId: number) => {
    if (isAdminRole || saving || roleLoading) return;

    setSaveError("");
    setSuccess("");

    setDraftPermissions((current) =>
      current.includes(permissionId)
        ? current.filter((id) => id !== permissionId)
        : [...current, permissionId]
    );
  };

  // ------------------------------------------------------
  // Category selection
  // ------------------------------------------------------

  const toggleCategory = (categoryPermissions: Permission[]) => {
    if (isAdminRole || saving || roleLoading) return;

    const ids = categoryPermissions.map((permission) => permission.id);

    const allSelected = ids.every((id) =>
      draftPermissions.includes(id)
    );

    setSaveError("");
    setSuccess("");

    setDraftPermissions((current) =>
      allSelected
        ? current.filter((id) => !ids.includes(id))
        : [...new Set([...current, ...ids])]
    );
  };

  // ------------------------------------------------------
  // Discard changes
  // ------------------------------------------------------

  const discardChanges = () => {
    setDraftPermissions(assignedPermissions);
    setSaveError("");
    setSuccess("");
  };

  // ------------------------------------------------------
  // Save permissions
  // ------------------------------------------------------

  const savePermissions = async () => {
    if (
      selectedRoleId === null ||
      isAdminRole ||
      !hasChanges ||
      saving
    ) {
      return;
    }

    setSaving(true);
    setSaveError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/roles/${selectedRoleId}/permissions`,
        {
          method: "PUT",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            permission_ids: draftPermissions,
          }),
          cache: "no-store",
        }
      );

      const data = await readResponse(response);

      if (!Array.isArray(data)) {
        throw new Error("Invalid response received after saving.");
      }

      const savedIds = data.map(
        (permission: Permission) => permission.id
      );

      setAssignedPermissions(savedIds);
      setDraftPermissions(savedIds);
      setSuccess(
        `Permissions for ${selectedRole?.name ?? "this role"} were updated successfully.`
      );
      setConfirmOpen(false);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Unable to save role permissions."
      );
    } finally {
      setSaving(false);
    }
  };

  // ------------------------------------------------------
  // Loading state
  // ------------------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <LoaderCircle size={20} className="animate-spin text-[#526dff]" />
          Loading access management...
        </div>
      </div>
    );
  }

  // ------------------------------------------------------
  // Error state
  // ------------------------------------------------------

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 text-red-600" size={20} />
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-red-900">
              Unable to load access management
            </h2>
            <p className="mt-1 text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadInitialData()}
              className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------
  // UI
  // ------------------------------------------------------

  return (
    <div className="space-y-7">
      {/* Heading */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#526dff]">
            Administration / Access control
          </p>

          <h1 className="mt-2 text-[32px] font-semibold tracking-[-.055em] text-[#101828] sm:text-[38px]">
            Roles &amp; Permissions
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Define what each organizational role can access and manage
            across NexusOS.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (selectedRoleId !== null) {
              void loadRolePermissions(selectedRoleId, true);
            }
          }}
          disabled={refreshing || roleLoading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh permissions
        </button>
      </div>

      {/* Summary cards */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">
              Organizational roles
            </p>
            <Shield size={18} className="text-[#526dff]" />
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
            {roles.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Configured access levels
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">
              Available permissions
            </p>
            <LockKeyhole size={18} className="text-[#526dff]" />
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
            {permissions.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Across {categories.filter((item) => item.permissions.length > 0).length} categories
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">
              Selected role access
            </p>
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
            {assignedCount}
            <span className="ml-1 text-sm font-medium text-slate-400">
              / {permissions.length}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Currently selected permissions
          </p>
        </div>
      </div>

      {/* Role selector */}

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Organizational roles
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Select a role to inspect or configure its permissions.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {roles.map((role) => {
            const active = role.id === selectedRoleId;
            const Icon = ROLE_ICONS[role.name] ?? Shield;

            return (
              <button
                key={role.id}
                type="button"
                onClick={() => handleRoleSelection(role.id)}
                disabled={saving || roleLoading}
                className={`rounded-2xl border p-5 text-left transition ${
                  active
                    ? "border-[#526dff] bg-[#f5f7ff] shadow-sm"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`flex size-10 items-center justify-center rounded-xl ${
                      active
                        ? "bg-[#e5eaff] text-[#526dff]"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Icon size={19} />
                  </span>

                  {active ? (
                    <CheckCircle2 size={18} className="text-[#526dff]" />
                  ) : (
                    <Circle size={18} className="text-slate-300" />
                  )}
                </div>

                <h3 className="mt-4 text-sm font-semibold text-slate-900">
                  {role.name}
                </h3>

                <p className="mt-1 min-h-8 text-xs leading-5 text-slate-500">
                  {role.description || "Organizational access role."}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3">
                  <span className="text-[10px] font-medium text-slate-400">
                    Role ID: {role.id}
                  </span>

                  <span
                    className={`text-[10px] font-semibold ${
                      active ? "text-[#526dff]" : "text-slate-400"
                    }`}
                  >
                    {active ? "Selected" : "Select role"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Permission workspace */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                {selectedRole?.name ?? "Role"} permissions
              </h2>

              {isAdminRole && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
                  <LockKeyhole size={11} />
                  Protected role
                </span>
              )}

              {hasChanges && !isAdminRole && (
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
                  Unsaved changes
                </span>
              )}
            </div>

            <p className="mt-1 text-xs text-slate-500">
              {isAdminRole
                ? "Essential Admin access is protected from changes in this interface."
                : "Select the capabilities this role should be allowed to use."}
            </p>
          </div>

          {!isAdminRole && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={discardChanges}
                disabled={!hasChanges || saving || roleLoading}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <RotateCcw size={13} />
                Discard
              </button>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={!hasChanges || saving || roleLoading}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#526dff] px-4 text-xs font-semibold text-white transition hover:bg-[#4058e8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Save size={14} />
                Save changes
              </button>
            </div>
          )}
        </div>

        {/* Feedback */}

        {saveError && (
          <div className="mx-5 mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {success && (
          <div className="mx-5 mt-5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Permission loading */}

        {roleLoading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
            <LoaderCircle size={19} className="animate-spin text-[#526dff]" />
            Loading role permissions...
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {categories.map((category) => {
              const Icon = category.icon;
              const categoryIds = category.permissions.map(
                (permission) => permission.id
              );

              const selectedCount = categoryIds.filter((id) =>
                draftPermissions.includes(id)
              ).length;

              const allSelected =
                categoryIds.length > 0 &&
                selectedCount === categoryIds.length;

              return (
                <div key={category.key} className="p-5">
                  <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                        <Icon size={17} />
                      </span>

                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {category.title}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {category.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-semibold text-slate-400">
                        {selectedCount}/{category.permissions.length} enabled
                      </span>

                      {!isAdminRole && category.permissions.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            toggleCategory(category.permissions)
                          }
                          disabled={saving}
                          className="text-[10px] font-semibold text-[#526dff] hover:text-[#354bd4] disabled:opacity-40"
                        >
                          {allSelected ? "Clear category" : "Enable category"}
                        </button>
                      )}
                    </div>
                  </div>

                  {category.permissions.length === 0 ? (
                    <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-400">
                      No permissions are currently defined in this category.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {category.permissions.map((permission) => {
                        const checked = draftPermissions.includes(
                          permission.id
                        );

                        const originallyAssigned =
                          assignedPermissions.includes(permission.id);

                        return (
                          <button
                            key={permission.id}
                            type="button"
                            onClick={() =>
                              togglePermission(permission.id)
                            }
                            disabled={isAdminRole || saving}
                            aria-pressed={checked}
                            className={`flex w-full items-center justify-between gap-4 rounded-xl border p-3 text-left transition ${
                              checked
                                ? "border-[#dbe3ff] bg-[#f8f9ff]"
                                : "border-slate-100 bg-white hover:bg-slate-50"
                            } ${
                              isAdminRole
                                ? "cursor-default"
                                : "cursor-pointer"
                            } disabled:opacity-90`}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-semibold text-slate-800">
                                  {permission.name}
                                </span>

                                {checked !== originallyAssigned && (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-semibold text-amber-700">
                                    Modified
                                  </span>
                                )}
                              </span>

                              <span className="mt-1 block text-[11px] leading-5 text-slate-500">
                                {permission.description || permission.key}
                              </span>

                              <span className="mt-1 block font-mono text-[9px] text-slate-400">
                                {permission.key}
                              </span>
                            </span>

                            <span
                              className={`flex size-7 shrink-0 items-center justify-center rounded-full border transition ${
                                checked
                                  ? "border-[#526dff] bg-[#526dff] text-white"
                                  : "border-slate-300 bg-white text-transparent"
                              }`}
                            >
                              {checked && <Check size={14} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom action bar */}

        {!isAdminRole && (
          <div className="flex flex-col justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-[11px] text-slate-500">
              {hasChanges
                ? `${Math.abs(draftPermissions.length - assignedPermissions.length)} net permission count difference. Review modified permissions before saving.`
                : "All changes are saved. No pending modifications."}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={discardChanges}
                disabled={!hasChanges || saving}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-white disabled:opacity-40"
              >
                Discard changes
              </button>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={!hasChanges || saving || roleLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#526dff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4058e8] disabled:opacity-40"
              >
                <Save size={13} />
                Save permissions
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Save confirmation */}

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setConfirmOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="permission-confirm-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#eef1ff] text-[#526dff]">
                <ShieldCheck size={21} />
              </span>

              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={saving}
                aria-label="Close confirmation"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-40"
              >
                <X size={17} />
              </button>
            </div>

            <h2
              id="permission-confirm-title"
              className="mt-5 text-lg font-semibold text-slate-900"
            >
              Apply permission changes?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              You are updating the permissions assigned to the{" "}
              <strong className="text-slate-800">
                {selectedRole?.name}
              </strong>{" "}
              role. This affects users assigned to this role.
            </p>

            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Currently assigned
                </span>
                <strong className="text-slate-800">
                  {assignedPermissions.length}
                </strong>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  After saving
                </span>
                <strong className="text-[#526dff]">
                  {draftPermissions.length}
                </strong>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void savePermissions()}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#526dff] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#4058e8] disabled:opacity-50"
              >
                {saving ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                {saving ? "Saving..." : "Confirm and save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
