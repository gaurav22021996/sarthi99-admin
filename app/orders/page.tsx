"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { DataTable } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { adminApi, type AdminSubscriptionOrderListResponse } from "@/lib/api-client";

type OrderRow = AdminSubscriptionOrderListResponse["items"][number];

const STATUS_ITEMS = [
  { label: "All Order Statuses", value: "all" },
  { label: "Paid", value: "paid" },
  { label: "Created", value: "created" },
  { label: "Failed", value: "failed" },
  { label: "Refunded", value: "refunded" },
];

export default function SubscriptionOrdersPage() {
  const [searchInput, setSearchInput] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [offset, setOffset] = React.useState(0);
  const limit = 30;

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "subscription-orders", searchQuery, statusFilter, offset],
    queryFn: () =>
      adminApi.listSubscriptionOrders({
        search: searchQuery || undefined,
        status: statusFilter === "all" ? undefined : statusFilter,
        offset,
        limit,
      }),
  });

  const columns: ColumnDef<OrderRow>[] = [
    {
      accessorKey: "id",
      header: "Order ID",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-mono text-xs font-medium">{row.original.id}</span>
          <span className="font-mono text-[0.7rem] text-muted-foreground">
            User: {row.original.userId}
          </span>
        </div>
      ),
    },
    {
      id: "plan",
      header: "Plan & Amount",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 text-xs">
          <span className="font-medium">{row.original.planId}</span>
          <span className="tabular-nums text-muted-foreground">
            {row.original.currency} {row.original.amount}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.status === "paid"
              ? "default"
              : row.original.status === "failed"
                ? "destructive"
                : "outline"
          }
        >
          {row.original.status}
        </Badge>
      ),
    },
    {
      id: "gateway",
      header: "Gateway Refs",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 font-mono text-[0.7rem] text-muted-foreground">
          <span>{row.original.gateway}</span>
          {row.original.gatewayOrderId && <span>ord: {row.original.gatewayOrderId}</span>}
          {row.original.gatewayPaymentId && <span>pay: {row.original.gatewayPaymentId}</span>}
        </div>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {new Date(row.original.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <AdminShell title="Subscription Orders Diagnostics">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 pt-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearchQuery(searchInput.trim());
              setOffset(0);
            }}
          >
            <InputGroup className="w-80">
              <InputGroupInput
                placeholder="Order ID, User ID, Razorpay order/payment ID..."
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

          <Select
            items={STATUS_ITEMS}
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v || "all");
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
    </AdminShell>
  );
}
