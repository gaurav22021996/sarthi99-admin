"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  ArrowLeft01Icon,
  CheckmarkCircle02Icon,
  Delete02Icon,
  Flag02Icon,
} from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { useAdminAuth } from "@/components/providers";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, ApiError } from "@/lib/api-client";

function ReportDetailContent() {
  const sp = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { hasRole } = useAdminAuth();

  const source = sp.get("source") || "";
  const contentType = sp.get("type") || "";
  const contentId = sp.get("id") || "";

  const [restoreOpen, setRestoreOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [hardDeleteOpen, setHardDeleteOpen] = React.useState(false);
  const [forceDelete, setForceDelete] = React.useState(false);
  const [issueStrike, setIssueStrike] = React.useState(true);
  const [note, setNote] = React.useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "report-detail", source, contentType, contentId],
    queryFn: () => adminApi.reportDetail(source, contentType, contentId),
    enabled: Boolean(source && contentType && contentId),
  });

  const canModerate = hasRole("moderator", "super_admin");
  const isSuperAdmin = hasRole("super_admin");

  const resolveMutation = useMutation({
    mutationFn: (resolution: "dismiss_and_restore" | "confirm_takedown") =>
      adminApi.resolveReport(source, contentType, contentId, {
        resolution,
        issueStrike: resolution === "confirm_takedown" ? issueStrike : false,
        note: note.trim() || undefined,
      }),
    onSuccess: async (res) => {
      toast.add({
        title:
          res.resolution === "dismiss_and_restore"
            ? "Reports dismissed and content restored (takedown-exempt)."
            : "Takedown confirmed.",
        type: "success",
      });
      setRestoreOpen(false);
      setConfirmOpen(false);
      setNote("");
      await queryClient.invalidateQueries({ queryKey: ["admin", "report-detail", source, contentType, contentId] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
    onError: (err) =>
      toast.add({
        title: err instanceof ApiError ? err.detail : "Failed to resolve report.",
        type: "error",
      }),
  });

  const hardDeleteMutation = useMutation({
    mutationFn: () => adminApi.hardDeleteContent(contentType, contentId, note.trim() || "Hard-deleted by moderation", forceDelete),
    onSuccess: async (res) => {
      toast.add({
        title: `Content deleted. Purged ${res.purgedMediaObjects} R2 object(s).`,
        type: "success",
      });
      setHardDeleteOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      router.replace("/reports");
    },
    onError: (err) =>
      toast.add({
        title: err instanceof ApiError ? err.detail : "Hard delete failed.",
        type: "error",
      }),
  });

  if (!source || !contentType || !contentId) {
    return (
      <AdminShell title="Report Review">
        <Alert variant="destructive">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>Missing report parameters</AlertTitle>
          <AlertDescription>Select a report from the moderation queue.</AlertDescription>
        </Alert>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title={`Report Review: ${contentType} (${contentId})`}
      breadcrumbs={[
        { label: "Reports", href: "/reports" },
        { label: contentId },
      ]}
      actions={
        <Button variant="outline" size="sm" render={<Link href="/reports" />} nativeButton={false}>
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} data-icon="inline-start" />
          Back to Reports
        </Button>
      }
    >
      {isLoading && <Skeleton className="h-64 w-full" />}

      {error && (
        <Alert variant="destructive">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>Unable to load report</AlertTitle>
          <AlertDescription>{error instanceof ApiError ? error.detail : "Unexpected error."}</AlertDescription>
        </Alert>
      )}

      {data && (
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{data.source}</Badge>
                  <Badge variant="outline">{data.contentType}</Badge>
                  {data.entity ? (
                    <>
                      <Badge
                        variant={
                          data.entity.isTakenDown || data.entity.isActive === false
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {data.entity.isTakenDown || data.entity.isActive === false
                          ? "Hidden / Taken Down"
                          : "Live"}
                      </Badge>
                      {Boolean(data.entity.takedownExempt) && (
                        <Badge variant="secondary">Takedown Exempt</Badge>
                      )}
                    </>
                  ) : (
                    <Badge variant="destructive">Entity Missing / Deleted</Badge>
                  )}
                </div>

                {canModerate && data.entity && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setRestoreOpen(true)}
                    >
                      <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} data-icon="inline-start" />
                      Dismiss & Restore
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setConfirmOpen(true)}
                    >
                      <HugeiconsIcon icon={Flag02Icon} strokeWidth={2} data-icon="inline-start" />
                      Confirm Takedown
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => setHardDeleteOpen(true)}
                    >
                      <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} data-icon="inline-start" />
                      Hard Delete + R2 Purge
                    </Button>
                  </div>
                )}
              </div>
              <CardTitle className="pt-1">Target Entity Snapshot</CardTitle>
              <CardDescription>
                Owner ID: {String(data.entity?.ownerId || "Unknown")} · Report count:{" "}
                {String(data.entity?.reportCount ?? data.reports.length)}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {data.parentContext && (
                <Alert>
                  <AlertTitle>
                    Parent {String(data.parentContext.type)} ({String(data.parentContext.id)})
                  </AlertTitle>
                  <AlertDescription>
                    {String(data.parentContext.caption || "(No caption)")}
                  </AlertDescription>
                </Alert>
              )}

              {data.psychometrics && (
                <ItemGroup className="grid gap-3 sm:grid-cols-4">
                  <Item variant="outline">
                    <ItemContent>
                      <ItemDescription>Discrimination Index</ItemDescription>
                      <ItemTitle className="text-base tabular-nums">
                        {data.psychometrics.discriminationIndex.toFixed(3)}
                      </ItemTitle>
                    </ItemContent>
                  </Item>
                  <Item variant="outline">
                    <ItemContent>
                      <ItemDescription>Difficulty Index</ItemDescription>
                      <ItemTitle className="text-base tabular-nums">
                        {(data.psychometrics.difficultyIndex * 100).toFixed(1)}%
                      </ItemTitle>
                    </ItemContent>
                  </Item>
                  <Item variant="outline">
                    <ItemContent>
                      <ItemDescription>Attempts / Correct</ItemDescription>
                      <ItemTitle className="text-base tabular-nums">
                        {data.psychometrics.attemptsCount} / {data.psychometrics.correctCount}
                      </ItemTitle>
                    </ItemContent>
                  </Item>
                  <Item variant="outline">
                    <ItemContent>
                      <ItemDescription>Option Distribution</ItemDescription>
                      <ItemTitle className="font-mono text-xs">
                        {JSON.stringify(data.psychometrics.optionDistribution)}
                      </ItemTitle>
                    </ItemContent>
                  </Item>
                </ItemGroup>
              )}

              <CodeBlock size="sm">
                <CodeBlockHeader>
                  <CodeBlockTitle>Entity JSON Snapshot</CodeBlockTitle>
                  <CodeBlockActions>
                    <CodeBlockCopyButton value={JSON.stringify(data.entity, null, 2)} />
                  </CodeBlockActions>
                </CodeBlockHeader>
                <CodeBlockContent wrap className="max-h-72">
                  {JSON.stringify(data.entity, null, 2)}
                </CodeBlockContent>
              </CodeBlock>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Individual Reports ({data.reports.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reporter</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Details</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.reports.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-mono text-xs">{r.userId}</TableCell>
                        <TableCell>
                          <Badge variant={r.userId === "user_system" ? "destructive" : "outline"}>
                            {r.reason}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-md text-xs">{r.details || "—"}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{r.status}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(r.createdAt).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Dismiss & Restore AlertDialog */}
      <AlertDialog open={restoreOpen} onOpenChange={setRestoreOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Dismiss Reports & Restore Content?</AlertDialogTitle>
            <AlertDialogDescription>
              Sets <code>is_taken_down = false</code>, <code>is_active = true</code>, resets report
              count to 0, marks <code>takedown_exempt = true</code>, and resyncs parent comment
              counts if applicable.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="restore-note">Resolution Note (optional)</FieldLabel>
              <Textarea
                id="restore-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
          </FieldGroup>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={resolveMutation.isPending}
              onClick={() => resolveMutation.mutate("dismiss_and_restore")}
            >
              {resolveMutation.isPending && <Spinner data-icon="inline-start" />}
              Restore Content
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Takedown Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Takedown</DialogTitle>
            <DialogDescription>
              Keeps the content hidden and marks open reports as resolved/confirmed.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field orientation="horizontal">
              <Checkbox
                id="issue-strike"
                checked={issueStrike}
                onCheckedChange={(v) => setIssueStrike(Boolean(v))}
              />
              <FieldLabel htmlFor="issue-strike">Increment author strike count (+1)</FieldLabel>
            </Field>
            <Field>
              <FieldLabel htmlFor="takedown-note">Resolution Note</FieldLabel>
              <Textarea
                id="takedown-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={resolveMutation.isPending}
              onClick={() => resolveMutation.mutate("confirm_takedown")}
            >
              {resolveMutation.isPending && <Spinner data-icon="inline-start" />}
              Confirm Takedown
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hard Delete AlertDialog */}
      <AlertDialog open={hardDeleteOpen} onOpenChange={setHardDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete & Purge R2 Media?</AlertDialogTitle>
            <AlertDialogDescription>
              Irreversibly deletes the database row and purges associated Cloudflare R2 assets. Tests
              with existing student attempts are blocked unless <code>force=true</code> is used by a
              super_admin.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="delete-reason">Deletion Reason</FieldLabel>
              <Textarea
                id="delete-reason"
                rows={2}
                placeholder="DMCA / illegal content / spam"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
            {isSuperAdmin && contentType === "test" && (
              <Field orientation="horizontal">
                <Checkbox
                  id="force-delete"
                  checked={forceDelete}
                  onCheckedChange={(v) => setForceDelete(Boolean(v))}
                />
                <FieldLabel htmlFor="force-delete">
                  Force delete even if student attempts exist (super_admin)
                </FieldLabel>
              </Field>
            )}
          </FieldGroup>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={hardDeleteMutation.isPending}
              onClick={() => hardDeleteMutation.mutate()}
            >
              {hardDeleteMutation.isPending && <Spinner data-icon="inline-start" />}
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}

export default function ReportDetailPage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Loading report...</div>}>
      <ReportDetailContent />
    </React.Suspense>
  );
}
