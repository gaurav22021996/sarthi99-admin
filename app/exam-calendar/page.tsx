"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "@/components/ui/toast";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, PlusSignIcon, RefreshIcon } from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { DataTable } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { adminApi, ApiError, type ExamCalendarItem } from "@/lib/api-client";

export default function ExamCalendarPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [sectorId, setSectorId] = React.useState("");
  const [examId, setExamId] = React.useState("");
  const [examName, setExamName] = React.useState("");
  const [tierName, setTierName] = React.useState("Prelims");
  const [examDate, setExamDate] = React.useState("");
  const [priorityBoosted, setPriorityBoosted] = React.useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "exam-calendar"],
    queryFn: () => adminApi.listExamCalendar(),
  });

  const refreshCalendar = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "exam-calendar"] });
  };

  const syncSeedMutation = useMutation({
    mutationFn: () => adminApi.syncExamCalendarSeed(),
    onSuccess: async () => {
      toast.add({ title: "Exam calendar synced with seed blueprints.", type: "success" });
      await refreshCalendar();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Sync failed.", type: "error" }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createExamCalendar({
        sector_id: sectorId.trim(),
        exam_id: examId.trim(),
        exam_name: examName.trim(),
        tier_name: tierName.trim() || "Prelims",
        exam_date: examDate ? new Date(examDate).toISOString() : null,
        is_active: true,
        is_priority_boosted: priorityBoosted,
      }),
    onSuccess: async () => {
      toast.add({ title: "Exam calendar entry created.", type: "success" });
      setCreateOpen(false);
      setSectorId("");
      setExamId("");
      setExamName("");
      setExamDate("");
      await refreshCalendar();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Create failed.", type: "error" }),
  });

  const togglePriorityMutation = useMutation({
    mutationFn: ({ id, boosted }: { id: string; boosted: boolean }) =>
      adminApi.updateExamCalendar(id, { is_priority_boosted: boosted }),
    onSuccess: async () => {
      toast.add({ title: "Priority boost updated.", type: "success" });
      await refreshCalendar();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Update failed.", type: "error" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteExamCalendar(id),
    onSuccess: async () => {
      toast.add({ title: "Calendar entry deleted.", type: "success" });
      await refreshCalendar();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Delete failed.", type: "error" }),
  });

  const columns: ColumnDef<ExamCalendarItem>[] = [
    {
      accessorKey: "exam_name",
      header: "Exam",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.exam_name}</span>
          <span className="font-mono text-[0.7rem] text-muted-foreground">
            {row.original.sector_id} · {row.original.exam_id}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "tier_name",
      header: "Tier",
      cell: ({ row }) => <Badge variant="outline">{row.original.tier_name || "Prelims"}</Badge>,
    },
    {
      accessorKey: "exam_date",
      header: "Exam Date",
      cell: ({ row }) => (
        <span className="text-xs">
          {row.original.exam_date ? new Date(row.original.exam_date).toLocaleDateString() : "TBA"}
        </span>
      ),
    },
    {
      accessorKey: "is_priority_boosted",
      header: "Priority Boost",
      cell: ({ row }) => (
        <Switch
          checked={row.original.is_priority_boosted}
          disabled={togglePriorityMutation.isPending}
          onCheckedChange={(checked) =>
            togglePriorityMutation.mutate({ id: row.original.id, boosted: checked })
          }
        />
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            variant="destructive"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(row.original.id)}
          >
            <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} data-icon="inline-start" />
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell
      title="Exam Calendar Management"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={syncSeedMutation.isPending}
            onClick={() => syncSeedMutation.mutate()}
          >
            <HugeiconsIcon icon={RefreshIcon} strokeWidth={2} data-icon="inline-start" />
            Sync Seed Blueprints
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
            Add Exam Date
          </Button>
        </div>
      }
    >
      <DataTable
        columns={columns}
        data={data ?? []}
        isLoading={isLoading}
        emptyTitle="No exam calendar entries"
        emptyDescription="Add an exam cycle or sync seed blueprints."
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Exam Calendar Entry</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="cal-sec">Sector ID</FieldLabel>
              <Input id="cal-sec" placeholder="sec-banking" value={sectorId} onChange={(e) => setSectorId(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="cal-exam-id">Exam ID</FieldLabel>
              <Input id="cal-exam-id" placeholder="sbi-po" value={examId} onChange={(e) => setExamId(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="cal-exam-name">Exam Name</FieldLabel>
              <Input id="cal-exam-name" placeholder="SBI PO Prelims 2026" value={examName} onChange={(e) => setExamName(e.target.value)} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="cal-tier">Tier</FieldLabel>
                <Input id="cal-tier" value={tierName} onChange={(e) => setTierName(e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="cal-date">Exam Date</FieldLabel>
                <Input id="cal-date" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
              </Field>
            </div>
            <Field orientation="horizontal">
              <Switch id="cal-boost" checked={priorityBoosted} onCheckedChange={setPriorityBoosted} />
              <FieldLabel htmlFor="cal-boost">Priority Boosted</FieldLabel>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button disabled={createMutation.isPending} onClick={() => createMutation.mutate()}>
              {createMutation.isPending && <Spinner data-icon="inline-start" />}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
