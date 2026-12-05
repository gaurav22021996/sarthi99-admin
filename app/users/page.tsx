"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "@/components/ui/toast";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckmarkBadge01Icon,
  CreditCardIcon,
  Search01Icon,
  Shield01Icon,
} from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { DataTable } from "@/components/data-table";
import { useAdminAuth } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, type AdminConsumerUserRow, ApiError } from "@/lib/api-client";

function UsersPageContent() {
  const sp = useSearchParams();
  const queryClient = useQueryClient();
  const { hasRole } = useAdminAuth();
  const isSuperAdmin = hasRole("super_admin");
  const canModerate = hasRole("moderator", "super_admin");

  const [searchInput, setSearchInput] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [suspendedOnly, setSuspendedOnly] = React.useState(sp.get("suspended") === "true");
  const [verifiedOnly, setVerifiedOnly] = React.useState(false);
  const [offset, setOffset] = React.useState(0);
  const limit = 25;

  const [suspendTarget, setSuspendTarget] = React.useState<AdminConsumerUserRow | null>(null);
  const [suspendReason, setSuspendReason] = React.useState("");
  const [suspendHours, setSuspendHours] = React.useState("");

  const [proTarget, setProTarget] = React.useState<AdminConsumerUserRow | null>(null);
  const [grantPro, setGrantPro] = React.useState(true);
  const [proDays, setProDays] = React.useState("30");
  const [proPlanId, setProPlanId] = React.useState("admin_grant");
  const [proReason, setProReason] = React.useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "users", searchQuery, suspendedOnly, verifiedOnly, offset],
    queryFn: () =>
      adminApi.listUsers({
        search: searchQuery || undefined,
        is_suspended: suspendedOnly ? true : undefined,
        is_verified: verifiedOnly ? true : undefined,
        offset,
        limit,
      }),
  });

  const invalidateUsers = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
  };

  const badgeMutation = useMutation({
    mutationFn: ({ userId, isVerified }: { userId: string; isVerified: boolean }) =>
      adminApi.toggleVerifiedBadge(userId, { isVerified, reason: "Updated via admin console" }),
    onSuccess: async (u) => {
      toast.add({ title: u.isVerified ? "Verified badge granted" : "Verified badge removed", type: "success" });
      await invalidateUsers();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Failed to update badge.", type: "error" }),
  });

  const suspendMutation = useMutation({
    mutationFn: () => {
      if (!suspendTarget) throw new Error("No target");
      const nextSuspended = !suspendTarget.isSuspended;
      return adminApi.suspendUser(suspendTarget.id, {
        isSuspended: nextSuspended,
        reason: suspendReason.trim() || undefined,
        durationHours: nextSuspended && suspendHours.trim() ? Number(suspendHours) : undefined,
      });
    },
    onSuccess: async (u) => {
      toast.add({ title: u.isSuspended ? "User suspended" : "User suspension lifted", type: "success" });
      setSuspendTarget(null);
      setSuspendReason("");
      setSuspendHours("");
      await invalidateUsers();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Suspension action failed.", type: "error" }),
  });

  const proMutation = useMutation({
    mutationFn: () => {
      if (!proTarget) throw new Error("No target");
      return adminApi.proOverride(proTarget.id, {
        grantPro,
        durationDays: Number(proDays) || 30,
        planId: proPlanId.trim() || "admin_grant",
        reason: proReason.trim(),
      });
    },
    onSuccess: async (u) => {
      toast.add({ title: `Subscription updated: ${u.subscriptionTier} (${u.subscriptionStatus})`, type: "success" });
      setProTarget(null);
      setProReason("");
      await invalidateUsers();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Pro override failed.", type: "error" }),
  });

  const columns: ColumnDef<AdminConsumerUserRow>[] = [
    {
      id: "identity",
      header: "User",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5">
            <span className="font-medium">{row.original.name || row.original.username || "Unnamed"}</span>
            {row.original.isVerified && <Badge>Verified</Badge>}
            {row.original.isSuspended && <Badge variant="destructive">Suspended</Badge>}
          </div>
          <span className="text-[0.7rem] text-muted-foreground">
            {row.original.email || row.original.phone || row.original.id}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "strikeCount",
      header: "Strikes",
      cell: ({ row }) => <span className="tabular-nums text-xs">{row.original.strikeCount}</span>,
    },
    {
      id: "subscription",
      header: "Subscription",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Badge variant={row.original.subscriptionTier === "pro" ? "default" : "outline"}>
            {row.original.subscriptionTier}
          </Badge>
          <span className="text-xs text-muted-foreground">{row.original.subscriptionStatus}</span>
        </div>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Joined",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.createdAt ? new Date(row.original.createdAt).toLocaleDateString() : "—"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          {canModerate && (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={badgeMutation.isPending}
                onClick={() =>
                  badgeMutation.mutate({
                    userId: row.original.id,
                    isVerified: !row.original.isVerified,
                  })
                }
              >
                <HugeiconsIcon icon={CheckmarkBadge01Icon} strokeWidth={2} data-icon="inline-start" />
                {row.original.isVerified ? "Unverify" : "Verify"}
              </Button>
              <Button
                variant={row.original.isSuspended ? "secondary" : "destructive"}
                size="sm"
                onClick={() => setSuspendTarget(row.original)}
              >
                <HugeiconsIcon icon={Shield01Icon} strokeWidth={2} data-icon="inline-start" />
                {row.original.isSuspended ? "Unsuspend" : "Suspend"}
              </Button>
            </>
          )}
          {isSuperAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setProTarget(row.original);
                setGrantPro(row.original.subscriptionTier !== "pro");
              }}
            >
              <HugeiconsIcon icon={CreditCardIcon} strokeWidth={2} data-icon="inline-start" />
              Pro Override
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Users & Creators">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 pt-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearchQuery(searchInput.trim());
              setOffset(0);
            }}
          >
            <InputGroup className="w-72">
              <InputGroupInput
                placeholder="Search name, username, email, phone..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <InputGroupAddon align="inline-end">
                <Button type="submit" size="icon-xs" variant="ghost">
                  <HugeiconsIcon icon={Search01Icon} strokeWidth={2} />
                </Button>
              </InputGroupAddon>
            </InputGroup>
          </form>

          <div className="flex items-center gap-2">
            <Switch
              id="filter-suspended"
              checked={suspendedOnly}
              onCheckedChange={(v) => {
                setSuspendedOnly(v);
                setOffset(0);
              }}
            />
            <Label htmlFor="filter-suspended">Suspended Only</Label>
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="filter-verified"
              checked={verifiedOnly}
              onCheckedChange={(v) => {
                setVerifiedOnly(v);
                setOffset(0);
              }}
            />
            <Label htmlFor="filter-verified">Verified Creators Only</Label>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={data?.items ?? []}
        isLoading={isLoading}
        pagination={{
          offset,
          limit,
          total: data?.total ?? 0,
          onOffsetChange: setOffset,
        }}
      />

      {/* Suspend / Unsuspend Dialog */}
      <Dialog open={suspendTarget !== null} onOpenChange={(open) => !open && setSuspendTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {suspendTarget?.isSuspended ? "Lift User Suspension" : "Suspend User"}
            </DialogTitle>
            <DialogDescription>
              {suspendTarget?.email || suspendTarget?.username || suspendTarget?.id}
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            {!suspendTarget?.isSuspended && (
              <Field>
                <FieldLabel htmlFor="suspend-hours">Duration (hours, optional)</FieldLabel>
                <Input
                  id="suspend-hours"
                  type="number"
                  min={1}
                  placeholder="Leave blank for indefinite suspension"
                  value={suspendHours}
                  onChange={(e) => setSuspendHours(e.target.value)}
                />
                <FieldDescription>
                  Sets <code>auth:suspended_user</code> in Redis and revokes refresh sessions.
                </FieldDescription>
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor="suspend-reason">Reason</FieldLabel>
              <Textarea
                id="suspend-reason"
                rows={3}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="Reason logged in AdminAuditLog..."
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSuspendTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={suspendTarget?.isSuspended ? "default" : "destructive"}
              disabled={suspendMutation.isPending}
              onClick={() => suspendMutation.mutate()}
            >
              {suspendMutation.isPending && <Spinner data-icon="inline-start" />}
              {suspendTarget?.isSuspended ? "Unsuspend" : "Confirm Suspension"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pro Override Dialog */}
      <Dialog open={proTarget !== null} onOpenChange={(open) => !open && setProTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pro Subscription Override</DialogTitle>
            <DialogDescription>
              Calls <code>set_user_pro_entitlement()</code> and updates Redis immediately.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field orientation="horizontal">
              <Switch id="grant-pro" checked={grantPro} onCheckedChange={setGrantPro} />
              <FieldLabel htmlFor="grant-pro">Grant Active Pro Access</FieldLabel>
            </Field>
            {grantPro && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="pro-days">Duration (Days)</FieldLabel>
                  <Input
                    id="pro-days"
                    type="number"
                    min={1}
                    value={proDays}
                    onChange={(e) => setProDays(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="pro-plan">Plan Tag</FieldLabel>
                  <Input
                    id="pro-plan"
                    value={proPlanId}
                    onChange={(e) => setProPlanId(e.target.value)}
                  />
                </Field>
              </div>
            )}
            <Field>
              <FieldLabel htmlFor="pro-reason">Override Reason (required)</FieldLabel>
              <Textarea
                id="pro-reason"
                rows={2}
                value={proReason}
                onChange={(e) => setProReason(e.target.value)}
                placeholder="Support ticket / educator partnership / giveaway..."
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={proMutation.isPending || proReason.trim().length < 3}
              onClick={() => proMutation.mutate()}
            >
              {proMutation.isPending && <Spinner data-icon="inline-start" />}
              Save Entitlement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}

export default function UsersPage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Loading users...</div>}>
      <UsersPageContent />
    </React.Suspense>
  );
}
