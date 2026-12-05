"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "@/components/ui/toast";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { DataTable } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { adminApi, type AdminUser, ApiError, type Schemas } from "@/lib/api-client";

type AdminRole = NonNullable<Schemas["AdminTeamCreateInput"]["role"]>;

const ROLE_ITEMS: { label: string; value: AdminRole }[] = [
  { label: "Content Reviewer", value: "content_reviewer" },
  { label: "Moderator", value: "moderator" },
  { label: "Ops Admin", value: "ops_admin" },
  { label: "Super Admin", value: "super_admin" },
];

export default function AdminTeamPage() {
  const queryClient = useQueryClient();
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState<AdminRole>("content_reviewer");
  const [tempPassword, setTempPassword] = React.useState("");
  const [linkedUserId, setLinkedUserId] = React.useState("");

  const [resetTarget, setResetTarget] = React.useState<AdminUser | null>(null);
  const [resetPwd, setResetPwd] = React.useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "team"],
    queryFn: () => adminApi.listTeam(),
  });

  const refreshTeam = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "team"] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createTeamMember({
        email: email.trim(),
        name: name.trim(),
        role,
        temporaryPassword: tempPassword,
        linkedUserId: linkedUserId.trim() || undefined,
      }),
    onSuccess: async (m) => {
      toast.add({ title: `Admin created: ${m.email} (must change password on first login).`, type: "success" });
      setInviteOpen(false);
      setEmail("");
      setName("");
      setTempPassword("");
      setLinkedUserId("");
      await refreshTeam();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Failed to invite admin.", type: "error" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Schemas["AdminTeamUpdateInput"] }) =>
      adminApi.updateTeamMember(id, payload),
    onSuccess: async () => {
      toast.add({ title: "Admin member updated.", type: "success" });
      await refreshTeam();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Update failed.", type: "error" }),
  });

  const resetMutation = useMutation({
    mutationFn: () => {
      if (!resetTarget) throw new Error("No target");
      return adminApi.resetTeamPassword(resetTarget.id, resetPwd);
    },
    onSuccess: async () => {
      toast.add({ title: "Temporary password set and active sessions revoked.", type: "success" });
      setResetTarget(null);
      setResetPwd("");
      await refreshTeam();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Reset failed.", type: "error" }),
  });

  const columns: ColumnDef<AdminUser>[] = [
    {
      id: "member",
      header: "Admin Member",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-medium">{row.original.name}</span>
          <span className="text-xs text-muted-foreground">{row.original.email}</span>
        </div>
      ),
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => (
        <Select
          items={ROLE_ITEMS}
          value={row.original.role as AdminRole}
          onValueChange={(nextRole) => {
            if (nextRole && nextRole !== row.original.role) {
              updateMutation.mutate({
                id: row.original.id,
                payload: { role: nextRole as AdminRole },
              });
            }
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {ROLE_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      ),
    },
    {
      accessorKey: "must_change_password",
      header: "Onboarding",
      cell: ({ row }) => (
        <Badge variant={row.original.must_change_password ? "secondary" : "outline"}>
          {row.original.must_change_password ? "Pending Password Change" : "Active"}
        </Badge>
      ),
    },
    {
      accessorKey: "is_active",
      header: "Active",
      cell: ({ row }) => (
        <Switch
          checked={row.original.is_active}
          disabled={updateMutation.isPending}
          onCheckedChange={(checked) =>
            updateMutation.mutate({ id: row.original.id, payload: { isActive: checked } })
          }
        />
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={() => setResetTarget(row.original)}>
            Reset Password
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell
      title="Admin Team & RBAC"
      actions={
        <Button size="sm" onClick={() => setInviteOpen(true)}>
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
          Add Admin Member
        </Button>
      }
    >
      <DataTable columns={columns} data={data ?? []} isLoading={isLoading} />

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Admin Team Member</DialogTitle>
            <DialogDescription>
              Invited admins must change their temporary password on first login.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="adm-name">Full Name</FieldLabel>
              <Input id="adm-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="adm-email">Email</FieldLabel>
              <Input id="adm-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel>Role</FieldLabel>
              <Select items={ROLE_ITEMS} value={role} onValueChange={(v) => v && setRole(v as AdminRole)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {ROLE_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="adm-pwd">Temporary Password (min 10 chars)</FieldLabel>
              <Input id="adm-pwd" type="password" value={tempPassword} onChange={(e) => setTempPassword(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="adm-link">Linked Consumer User ID (optional)</FieldLabel>
              <Input id="adm-link" value={linkedUserId} onChange={(e) => setLinkedUserId(e.target.value)} />
              <FieldDescription>
                Enforces self-dealing guard against verifying/modifying own content.
              </FieldDescription>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button disabled={createMutation.isPending || tempPassword.length < 10} onClick={() => createMutation.mutate()}>
              {createMutation.isPending && <Spinner data-icon="inline-start" />}
              Create Admin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetTarget !== null} onOpenChange={(open) => !open && setResetTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password for {resetTarget?.email}</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="reset-pwd">New Temporary Password (min 10 chars)</FieldLabel>
              <Input id="reset-pwd" type="password" value={resetPwd} onChange={(e) => setResetPwd(e.target.value)} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetTarget(null)}>Cancel</Button>
            <Button disabled={resetMutation.isPending || resetPwd.length < 10} onClick={() => resetMutation.mutate()}>
              {resetMutation.isPending && <Spinner data-icon="inline-start" />}
              Reset & Revoke Sessions
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
