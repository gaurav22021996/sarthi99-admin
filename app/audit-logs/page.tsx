"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { HugeiconsIcon } from "@hugeicons/react";
import { EyeIcon } from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { DataTable } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { adminApi, type AdminAuditLogListResponse } from "@/lib/api-client";

type AuditRow = AdminAuditLogListResponse["items"][number];

export default function AuditLogsPage() {
  const [actionFilter, setActionFilter] = React.useState("");
  const [targetIdFilter, setTargetIdFilter] = React.useState("");
  const [offset, setOffset] = React.useState(0);
  const [selected, setSelected] = React.useState<AuditRow | null>(null);
  const limit = 30;

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "audit-logs", actionFilter, targetIdFilter, offset],
    queryFn: () =>
      adminApi.listAuditLogs({
        action: actionFilter.trim() || undefined,
        target_id: targetIdFilter.trim() || undefined,
        offset,
        limit,
      }),
  });

  const columns: ColumnDef<AuditRow>[] = [
    {
      accessorKey: "action",
      header: "Action",
      cell: ({ row }) => <Badge variant="outline">{row.original.action}</Badge>,
    },
    {
      id: "target",
      header: "Target",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 text-xs">
          <span className="font-medium">{row.original.target_type}</span>
          <span className="font-mono text-[0.7rem] text-muted-foreground">
            {row.original.target_id}
          </span>
        </div>
      ),
    },
    {
      id: "actor",
      header: "Actor",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 text-xs">
          <span className="font-mono">{row.original.actor_id || "—"}</span>
          <span className="text-muted-foreground">{row.original.actor_role}</span>
        </div>
      ),
    },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: ({ row }) => (
        <span className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
          {row.original.reason || "—"}
        </span>
      ),
    },
    {
      accessorKey: "created_at",
      header: "Timestamp",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {new Date(row.original.created_at).toLocaleString()}
        </span>
      ),
    },
    {
      id: "diff",
      header: "",
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => setSelected(row.original)}>
          <HugeiconsIcon icon={EyeIcon} strokeWidth={2} data-icon="inline-start" />
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Immutable Audit Logs">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-4">
          <Input
            className="max-w-xs"
            placeholder="Filter by exact action (e.g. verify_verify)..."
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setOffset(0);
            }}
          />
          <Input
            className="max-w-xs"
            placeholder="Filter by target ID..."
            value={targetIdFilter}
            onChange={(e) => {
              setTargetIdFilter(e.target.value);
              setOffset(0);
            }}
          />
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

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Audit Event: {selected?.action}</DialogTitle>
            <DialogDescription>
              {selected?.target_type} ({selected?.target_id}) · Actor: {selected?.actor_id}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]">
            <div className="flex flex-col gap-3 pr-3 text-xs">
              <div>
                <strong>IP Address:</strong> {selected?.ip_address || "—"}
              </div>
              <div>
                <strong>User Agent:</strong> {selected?.user_agent || "—"}
              </div>
              {selected?.reason && (
                <div>
                  <strong>Reason:</strong> {selected.reason}
                </div>
              )}
              <CodeBlock size="sm">
                <CodeBlockHeader>
                  <CodeBlockTitle>Change Diff</CodeBlockTitle>
                  <CodeBlockActions>
                    <CodeBlockCopyButton value={JSON.stringify(selected?.diff_json ?? {}, null, 2)} />
                  </CodeBlockActions>
                </CodeBlockHeader>
                <CodeBlockContent wrap>
                  {JSON.stringify(selected?.diff_json ?? {}, null, 2)}
                </CodeBlockContent>
              </CodeBlock>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
