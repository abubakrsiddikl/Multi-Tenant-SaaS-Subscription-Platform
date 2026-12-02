"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IInvitation } from "@/types/saas.type";
import type { IUser } from "@/types/auth.type";
import {
  buttonClassName,
  DataTable,
  ErrorState,
  inputClassName,
  LoadingState,
  PageHeading,
  StatusBadge,
  StatusBanner,
} from "./shared";

export function MembersManagement() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<IInvitation["role"]>("ORG_MEMBER");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [issuedInvitations, setIssuedInvitations] = useState<IInvitation[]>([]);
  const queryClient = useQueryClient();
  const currentUser = useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: () => backendRequest<IUser>("user/me"),
  });
  const members = useQuery({
    queryKey: queryKeys.members,
    queryFn: () => backendRequest<IUser[]>("organizations/me/members"),
  });
  const invite = useMutation({
    mutationFn: (payload: { email: string; role: IInvitation["role"] }) =>
      backendRequest<IInvitation>("invitations", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: async (response) => {
      setEmail("");
      setSuccessMessage(`Invitation sent to ${response.data.email}.`);
      setErrorMessage("");
      setIssuedInvitations((previous) => [response.data, ...previous]);
      await queryClient.invalidateQueries({ queryKey: queryKeys.members });
    },
    onError: (error) => {
      setErrorMessage(error.message);
      setSuccessMessage("");
    },
  });
  const updateRole = useMutation({
    mutationFn: ({ id, nextRole }: { id: string; nextRole: IInvitation["role"] }) =>
      backendRequest<IUser>(`organizations/me/members/${id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.members }),
  });
  const removeMember = useMutation({
    mutationFn: (id: string) =>
      backendRequest<IUser>(`organizations/me/members/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.members }),
  });
  const revokeInvitation = useMutation({
    mutationFn: (id: string) =>
      backendRequest<IInvitation>(`invitations/${id}`, { method: "DELETE" }),
    onSuccess: (_response, id) => {
      setIssuedInvitations((previous) =>
        previous.filter((invitation) => invitation._id !== id),
      );
      setSuccessMessage("Invitation revoked.");
    },
    onError: (error) => setErrorMessage(error.message),
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    invite.mutate({ email, role });
  };

  return (
    <>
      <PageHeading
        title="Organization members"
        description="Invite teammates and manage their organization roles."
      />
      <section className="mb-8 rounded-xl border bg-card p-5">
        <h2 className="mb-4 font-semibold">Invite a teammate</h2>
        <StatusBanner error={errorMessage} success={successMessage} />
        <form className="grid gap-3 sm:grid-cols-[1fr_200px_auto]" onSubmit={onSubmit}>
          <input
            className={inputClassName}
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="teammate@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <select className={inputClassName} value={role} onChange={(event) => setRole(event.target.value as IInvitation["role"])}>
            <option value="ORG_MEMBER">Organization member</option>
            <option value="ORG_ADMIN">Organization admin</option>
          </select>
          <button className={buttonClassName} type="submit" disabled={invite.isPending}>
            {invite.isPending ? "Sending..." : "Send invite"}
          </button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">
          The invitation email is valid for seven days. The backend does not expose a pending-invitation list, so this list includes invitations created during this visit.
        </p>
      </section>

      {issuedInvitations.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">Invitations created in this visit</h2>
          <DataTable
            rows={issuedInvitations}
            columns={[
              { key: "email", label: "Email", render: (invitation) => invitation.email },
              { key: "role", label: "Role", render: (invitation) => <StatusBadge value={invitation.role} /> },
              { key: "expires", label: "Expires", render: (invitation) => new Date(invitation.expiresAt).toLocaleDateString() },
              {
                key: "revoke",
                label: "Action",
                render: (invitation) => (
                  <button
                    className="h-9 rounded-md border border-destructive/30 px-3 text-xs text-destructive hover:bg-destructive/5"
                    type="button"
                    disabled={revokeInvitation.isPending}
                    onClick={() => revokeInvitation.mutate(invitation._id)}
                  >
                    Revoke
                  </button>
                ),
              },
            ]}
          />
        </section>
      )}

      <h2 className="mb-3 text-lg font-semibold">Active members</h2>
      {members.isPending ? (
        <LoadingState />
      ) : members.isError ? (
        <ErrorState message={members.error.message} />
      ) : (
        <DataTable
          rows={members.data.data}
          columns={[
            { key: "name", label: "Name", render: (member) => member.name },
            { key: "email", label: "Email", render: (member) => member.email },
            { key: "role", label: "Role", render: (member) => <StatusBadge value={member.role} /> },
            { key: "status", label: "Status", render: (member) => <StatusBadge value={member.status} /> },
            {
              key: "actions",
              label: "Manage",
              render: (member) => (
                <div className="flex items-center gap-2">
                  <select
                    className="h-9 max-w-48 rounded-md border bg-background px-2 text-xs"
                    aria-label={`Set role for ${member.name}`}
                    value={member.role}
                    disabled={
                      updateRole.isPending ||
                      member.status !== "ACTIVE" ||
                      member._id === currentUser.data?.data._id
                    }
                    onChange={(event) =>
                      updateRole.mutate({
                        id: member._id,
                        nextRole: event.target.value as IInvitation["role"],
                      })
                    }
                  >
                    <option value="ORG_MEMBER">Member</option>
                    <option value="ORG_ADMIN">Admin</option>
                  </select>
                  <button
                    className="h-9 rounded-md border border-destructive/30 px-3 text-xs text-destructive hover:bg-destructive/5"
                    type="button"
                    disabled={
                      removeMember.isPending ||
                      member._id === currentUser.data?.data._id
                    }
                    onClick={() => {
                      if (window.confirm(`Remove ${member.name} from this organization?`)) {
                        removeMember.mutate(member._id);
                      }
                    }}
                  >
                    Remove
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}
      {(updateRole.isError || removeMember.isError || revokeInvitation.isError) && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {updateRole.error?.message ?? removeMember.error?.message ?? revokeInvitation.error?.message}
        </p>
      )}
    </>
  );
}
