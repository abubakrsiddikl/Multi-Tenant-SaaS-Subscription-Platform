"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IUser, TRole } from "@/types/auth.type";
import {
  DataTable,
  ErrorState,
  inputClassName,
  LoadingState,
  PageHeading,
  StatusBadge,
} from "./shared";

const roles: TRole[] = ["PLATFORM_ADMIN", "ORG_ADMIN", "ORG_MEMBER"];

export function UsersManagement() {
  const [search, setSearch] = useState("");
  const query = useMemo(() => {
    const params = new URLSearchParams({ page: "1", limit: "50" });
    if (search.trim()) params.set("searchTerm", search.trim());
    return params.toString();
  }, [search]);
  const queryClient = useQueryClient();
  const currentUser = useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: () => backendRequest<IUser>("user/me"),
  });
  const users = useQuery({
    queryKey: queryKeys.users(query),
    queryFn: () => backendRequest<IUser[]>(`user/all-users?${query}`),
  });
  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: TRole }) =>
      backendRequest<IUser>(`user/promote/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });

  return (
    <>
      <PageHeading
        title="Users"
        description="Search platform accounts and manage assigned roles."
      />
      <div className="mb-4 max-w-md">
        <input
          className={inputClassName}
          aria-label="Search users"
          placeholder="Search name, email, or phone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {users.isPending ? (
        <LoadingState />
      ) : users.isError ? (
        <ErrorState message={users.error.message} />
      ) : (
        <DataTable
          rows={users.data.data}
          columns={[
            { key: "name", label: "Name", render: (row) => row.name },
            { key: "email", label: "Email", render: (row) => row.email },
            { key: "role", label: "Role", render: (row) => <StatusBadge value={row.role} /> },
            { key: "status", label: "Account status", render: (row) => <StatusBadge value={row.status} /> },
            {
              key: "actions",
              label: "Change role",
              render: (row) => (
                <select
                  className="h-9 max-w-48 rounded-md border bg-background px-2 text-xs"
                  aria-label={`Set role for ${row.name}`}
                  value={row.role}
                  disabled={changeRole.isPending || row._id === currentUser.data?.data._id}
                  onChange={(event) =>
                    changeRole.mutate({ id: row._id, role: event.target.value as TRole })
                  }
                >
                  {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>
              ),
            },
          ]}
        />
      )}
      {changeRole.isError && <p role="alert" className="mt-3 text-sm text-destructive">{changeRole.error.message}</p>}
    </>
  );
}
