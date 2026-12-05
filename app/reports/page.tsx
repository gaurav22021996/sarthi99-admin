"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, EyeIcon } from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { DataTable } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { adminApi, type ModerationReportsListResponse } from "@/lib/api-client";

type ReportSummaryRow = ModerationReportsListResponse["items"][number];

const TYPE_ITEMS = [
  { label: "All Content Types", value: "all" },
  { label: "Posts", value: "post" },
  { label: "Reels", value: "reel" },
  { label: "Tests", value: "test" },
  { label: "Questions", value: "question" },
  { label: "Challenge Cards", value: "challenge" },
  { label: "Comments", value: "comment" },
  { label: "Statuses / Stories", value: "status" },
];

function ReportsQueueContent() {
  const sp = useSearchParams();
  const initialTab =
    sp.get("psychometrics") === "true"
      ? "psychometrics"
      : sp.get("taken_down_only") === "true"
        ? "takedowns"
        : "pending";

  const [tab, setTab] = React.useState<string>(initialTab);
  const [contentType, setContentType] = React.useState<string>("all");
  const [offset, setOffset] = React.useState<number>(0);
  const limit = 30;

  const queryParams = React.useMemo(() => {
    if (tab === "takedowns") {
      return {
        source: "all",
        status: "pending",
        taken_down_only: true,
        content_type: contentType === "all" ? undefined : contentType,
        offset,
        limit,
      };
    }
    if (tab === "psychometrics") {
      return {
        source: "question",
        status: "pending",
        auto_flagged_psychometrics: true,
        offset,
        limit,
      };
    }
    if (tab === "dismissed") {
      return {
        source: "all",
        status: "dismissed",
        content_type: contentType === "all" ? undefined : contentType,
        offset,
        limit,
      };
    }
    if (tab === "resolved") {
      return {
        source: "content",
        status: "resolved",
        content_type: contentType === "all" ? undefined : contentType,
        offset,
        limit,
      };
    }
    return {
      source: sp.get("source") || "all",
      status: "pending",
      content_type: contentType === "all" ? undefined : contentType,
      offset,
      limit,
    };
  }, [contentType, offset, sp, tab]);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "reports", queryParams],
    queryFn: () => adminApi.listReports(queryParams),
  });

  const columns: ColumnDef<ReportSummaryRow>[] = [
    {
      accessorKey: "source",
      header: "Queue",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Badge variant="outline">{row.original.source}</Badge>
          {row.original.autoFlaggedPsychometrics && (
            <Badge variant="destructive">
              <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} data-icon="inline-start" />
              Psychometrics
            </Badge>
          )}
        </div>
      ),
    },
    {
      accessorKey: "contentType",
      header: "Target",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-medium capitalize">{row.original.contentType}</span>
          <span className="font-mono text-[0.7rem] text-muted-foreground">
            {row.original.contentId}
          </span>
        </div>
      ),
    },
    {
      id: "state",
      header: "Current State",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          {row.original.isTakenDown || !row.original.isActive ? (
            <Badge variant="destructive">Hidden / Taken Down</Badge>
          ) : (
            <Badge variant="secondary">Live</Badge>
          )}
          {row.original.entityMissing && <Badge variant="outline">Deleted</Badge>}
        </div>
      ),
    },
    {
      accessorKey: "reportsInStatus",
      header: "Reports",
      cell: ({ row }) => (
        <span className="tabular-nums text-xs">
          {row.original.reportsInStatus} (total {row.original.totalReportCount})
        </span>
      ),
    },
    {
      accessorKey: "latestReportAt",
      header: "Latest Report",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {new Date(row.original.latestReportAt).toLocaleString()}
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
              href={`/reports/detail?source=${encodeURIComponent(row.original.source)}&type=${encodeURIComponent(row.original.contentType)}&id=${encodeURIComponent(row.original.contentId)}`}
            />
          }
          nativeButton={false}
        >
          <HugeiconsIcon icon={EyeIcon} strokeWidth={2} data-icon="inline-start" />
          Review
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Reports & Takedown Moderation">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-4">
          <Tabs
            value={tab}
            onValueChange={(val) => {
              setTab(val);
              setOffset(0);
            }}
          >
            <TabsList>
              <TabsTrigger value="takedowns">Auto-Taken Down</TabsTrigger>
              <TabsTrigger value="pending">Open Reports</TabsTrigger>
              <TabsTrigger value="psychometrics">Psychometric Auto-Flags</TabsTrigger>
              <TabsTrigger value="resolved">Confirmed Takedowns</TabsTrigger>
              <TabsTrigger value="dismissed">Dismissed / Restored</TabsTrigger>
            </TabsList>
          </Tabs>

          {tab !== "psychometrics" && (
            <Select
              items={TYPE_ITEMS}
              value={contentType}
              onValueChange={(val) => {
                setContentType(val || "all");
                setOffset(0);
              }}
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {TYPE_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={data?.items ?? []}
        isLoading={isLoading}
        emptyTitle="No reports in this queue"
        emptyDescription="All matching reports have been resolved."
        pagination={{
          offset,
          limit,
          onOffsetChange: setOffset,
        }}
      />
    </AdminShell>
  );
}

export default function ReportsPage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Loading reports...</div>}>
      <ReportsQueueContent />
    </React.Suspense>
  );
}
