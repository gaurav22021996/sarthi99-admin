"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { HugeiconsIcon } from "@hugeicons/react";
import { EyeIcon, Search01Icon, SparklesIcon } from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { DataTable } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { adminApi, type VerificationQueueItem } from "@/lib/api-client";

const STATUS_ITEMS = [
  { label: "All Statuses", value: "all" },
  { label: "Pending Review", value: "pending_review" },
  { label: "Unverified", value: "unverified" },
  { label: "Verified", value: "verified" },
  { label: "Changes Requested", value: "changes_requested" },
  { label: "Rejected", value: "rejected" },
];

function statusBadgeVariant(status: string) {
  switch (status) {
    case "verified":
      return "default" as const;
    case "pending_review":
      return "secondary" as const;
    case "rejected":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

function VerificationQueueContent() {
  const sp = useSearchParams();
  const [contentType, setContentType] = React.useState<string>(sp.get("content_type") || "all");
  const [statusFilter, setStatusFilter] = React.useState<string>(sp.get("status") || "all");
  const [aiOnly, setAiOnly] = React.useState<boolean>(sp.get("ai") === "true");
  const [searchInput, setSearchInput] = React.useState<string>("");
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [offset, setOffset] = React.useState<number>(0);
  const limit = 25;

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "verification-queue", contentType, statusFilter, aiOnly, searchQuery, offset],
    queryFn: () =>
      adminApi.verificationQueue({
        content_type: contentType === "all" ? undefined : contentType,
        verification_status: statusFilter === "all" ? undefined : statusFilter,
        is_ai_generated: aiOnly ? true : undefined,
        search: searchQuery || undefined,
        offset,
        limit,
      }),
  });

  const columns: ColumnDef<VerificationQueueItem>[] = [
    {
      accessorKey: "contentType",
      header: "Type",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Badge variant="outline">{row.original.contentType}</Badge>
          {row.original.isAiGenerated && (
            <Badge variant="secondary">
              <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} data-icon="inline-start" />
              AI
            </Badge>
          )}
        </div>
      ),
    },
    {
      accessorKey: "title",
      header: "Content",
      cell: ({ row }) => (
        <div className="flex max-w-md flex-col gap-0.5">
          <span className="truncate font-medium">{row.original.title}</span>
          <span className="truncate text-[0.7rem] text-muted-foreground">{row.original.id}</span>
        </div>
      ),
    },
    {
      accessorKey: "authorName",
      header: "Author",
      cell: ({ row }) => (
        <span className="text-xs">{row.original.authorName || row.original.authorId}</span>
      ),
    },
    {
      accessorKey: "verificationStatus",
      header: "Verification",
      cell: ({ row }) => (
        <Badge variant={statusBadgeVariant(row.original.verificationStatus)}>
          {row.original.verificationStatus}
        </Badge>
      ),
    },
    {
      id: "visibility",
      header: "Visibility",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Badge variant={row.original.isPublished ? "secondary" : "outline"}>
            {row.original.isPublished ? "Published" : "Hidden"}
          </Badge>
          {row.original.isTakenDown && <Badge variant="destructive">Taken Down</Badge>}
        </div>
      ),
    },
    {
      accessorKey: "reportCount",
      header: "Reports",
      cell: ({ row }) => (
        <span className="tabular-nums text-xs">{row.original.reportCount}</span>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {new Date(row.original.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="outline"
          size="sm"
          render={
            <Link
              href={`/verify/detail?type=${encodeURIComponent(row.original.contentType)}&id=${encodeURIComponent(row.original.id)}`}
            />
          }
          nativeButton={false}
        >
          <HugeiconsIcon icon={EyeIcon} strokeWidth={2} data-icon="inline-start" />
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Content Verification Queue">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          <ToggleGroup
            value={[contentType]}
            onValueChange={(vals) => {
              const next = vals[0] || "all";
              setContentType(next);
              setOffset(0);
            }}
          >
            <ToggleGroupItem value="all">All</ToggleGroupItem>
            <ToggleGroupItem value="test">Tests</ToggleGroupItem>
            <ToggleGroupItem value="reel">Reels</ToggleGroupItem>
            <ToggleGroupItem value="post">Posts</ToggleGroupItem>
            <ToggleGroupItem value="challenge">Challenges</ToggleGroupItem>
          </ToggleGroup>

          <Select
            items={STATUS_ITEMS}
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val || "all");
              setOffset(0);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STATUS_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setSearchQuery(searchInput.trim());
              setOffset(0);
            }}
          >
            <InputGroup className="w-64">
              <InputGroupInput
                placeholder="Search title, caption, question..."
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
              id="ai-only"
              checked={aiOnly}
              onCheckedChange={(checked) => {
                setAiOnly(checked);
                setOffset(0);
              }}
            />
            <Label htmlFor="ai-only">AI Generated Only</Label>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={data?.items ?? []}
        isLoading={isLoading}
        emptyTitle="Verification queue is empty"
        emptyDescription="No items match the current verification filters."
        pagination={{
          offset,
          limit,
          total: data?.total ?? 0,
          onOffsetChange: setOffset,
        }}
      />
    </AdminShell>
  );
}

export default function VerificationQueuePage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Loading queue...</div>}>
      <VerificationQueueContent />
    </React.Suspense>
  );
}
