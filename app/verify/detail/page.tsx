"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  ArrowLeft01Icon,
  Cancel01Icon,
  CheckmarkBadge01Icon,
  CheckmarkCircle02Icon,
  Edit02Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { useAdminAuth } from "@/components/providers";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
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
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, ApiError, type Schemas } from "@/lib/api-client";

type TestQuestion = Schemas["AdminTestQuestionOut"];
type VerifyAction = Schemas["VerifyContentInput"]["action"];

function VerifyDetailContent() {
  const sp = useSearchParams();
  const contentType = sp.get("type") || "";
  const itemId = sp.get("id") || "";
  const queryClient = useQueryClient();
  const { hasRole } = useAdminAuth();

  const [reviewAction, setReviewAction] = React.useState<"request_changes" | "reject" | null>(null);
  const [reviewNotes, setReviewNotes] = React.useState("");
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");
  const [editingQuestion, setEditingQuestion] = React.useState<TestQuestion | null>(null);
  const [qText, setQText] = React.useState("");
  const [qExplanation, setQExplanation] = React.useState("");
  const [qCorrectId, setQCorrectId] = React.useState("");
  const [qPositiveMarks, setQPositiveMarks] = React.useState("2");
  const [qNegativeMarks, setQNegativeMarks] = React.useState("0.5");
  const [qIsDropped, setQIsDropped] = React.useState(false);
  const [qRevisionNote, setQRevisionNote] = React.useState("");
  const [qOptions, setQOptions] = React.useState<{ id: string; text: string }[]>([]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "verification-detail", contentType, itemId],
    queryFn: () => adminApi.verificationDetail(contentType, itemId),
    enabled: Boolean(contentType && itemId),
  });

  const refreshDetail = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "verification-detail", contentType, itemId] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "verification-queue"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
  };

  const verifyMutation = useMutation({
    mutationFn: ({ action, notes }: { action: VerifyAction; notes?: string }) =>
      adminApi.verifyContent(contentType, itemId, { action, notes }),
    onSuccess: async (res) => {
      toast.add({ title: `Updated status to ${res.verificationStatus}`, type: "success" });
      setReviewAction(null);
      setReviewNotes("");
      await refreshDetail();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Verification update failed.", type: "error" }),
  });

  const telegramPublishMutation = useMutation({
    mutationFn: () =>
      adminApi.publishToTelegram({
        contentType: contentType as "challenge" | "reel" | "test" | "post",
        contentId: itemId,
      }),
    onSuccess: (res) => {
      const msg =
        res.status === "already_sent"
          ? `Already on Telegram (${res.channel_id})`
          : `Posted to Telegram (${res.channel_id}, msg #${res.telegram_message_id ?? "?"})`;
      toast.add({ title: msg, type: "success" });
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Telegram publish failed.", type: "error" }),
  });

  const featureMutation = useMutation({
    mutationFn: (isFeatured: boolean) => adminApi.toggleFeature(contentType, itemId, isFeatured),
    onSuccess: async (res) => {
      toast.add({ title: res.isFeatured ? "Pinned as featured" : "Removed from featured", type: "success" });
      await refreshDetail();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Failed to update feature state.", type: "error" }),
  });

  const lifecycleMutation = useMutation({
    mutationFn: async (op: "cancel" | "archive" | "unarchive") => {
      if (op === "cancel") return adminApi.cancelTest(itemId, cancelReason);
      if (op === "archive") return adminApi.archiveTest(itemId);
      return adminApi.unarchiveTest(itemId);
    },
    onSuccess: async (res) => {
      toast.add({ title: `Test status updated: ${res.status}`, type: "success" });
      setCancelOpen(false);
      setCancelReason("");
      await refreshDetail();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Lifecycle update failed.", type: "error" }),
  });

  const editQuestionMutation = useMutation({
    mutationFn: () => {
      if (!editingQuestion) throw new Error("No question selected");
      const hasAttempts = (data?.attemptsCount ?? 0) > 0;
      return adminApi.editQuestion(editingQuestion.id, {
        questionText: qText,
        options: qOptions,
        correctOptionId: qCorrectId,
        explanation: qExplanation,
        positiveMarks: hasAttempts ? undefined : Number(qPositiveMarks),
        negativeMarks: hasAttempts ? undefined : Number(qNegativeMarks),
        isDropped: qIsDropped,
        revisionNote: qRevisionNote || undefined,
      });
    },
    onSuccess: async (res) => {
      toast.add({
        title: res.rescoringEnqueued
          ? "Question saved & rescore task queued for existing attempts."
          : "Question saved successfully.",
        type: "success",
      });
      setEditingQuestion(null);
      await refreshDetail();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Failed to save question.", type: "error" }),
  });

  function openQuestionEditor(q: TestQuestion) {
    setEditingQuestion(q);
    setQText(q.questionText);
    setQExplanation(q.explanation || "");
    setQCorrectId(q.correctOptionId);
    setQPositiveMarks(String(q.positiveMarks));
    setQNegativeMarks(String(q.negativeMarks));
    setQIsDropped(q.isDropped);
    setQRevisionNote(q.revisionNote || "");
    const normalizedOpts = Array.isArray(q.options)
      ? q.options.map((o: { id?: string; text?: string }) => ({
          id: String(o.id || ""),
          text: String(o.text || ""),
        }))
      : [];
    setQOptions(normalizedOpts);
  }

  if (!contentType || !itemId) {
    return (
      <AdminShell title="Inspect Content">
        <Alert variant="destructive">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>Missing content reference</AlertTitle>
          <AlertDescription>Select an item from the verification queue to inspect.</AlertDescription>
        </Alert>
      </AdminShell>
    );
  }

  const optionItems = qOptions.map((o) => ({ label: `${o.id}: ${o.text.slice(0, 40)}`, value: o.id }));
  const hasAttempts = (data?.attemptsCount ?? 0) > 0;

  return (
    <AdminShell
      title={data?.title || `${contentType.toUpperCase()} Review`}
      breadcrumbs={[
        { label: "Verification Queue", href: "/verify" },
        { label: itemId },
      ]}
      actions={
        <Button variant="outline" size="sm" render={<Link href="/verify" />} nativeButton={false}>
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} data-icon="inline-start" />
          Back to Queue
        </Button>
      }
    >
      {isLoading && (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>Failed to load content</AlertTitle>
          <AlertDescription>{error instanceof ApiError ? error.detail : "Unexpected error."}</AlertDescription>
        </Alert>
      )}

      {data && (
        <div className="flex flex-col gap-4">
          {/* Summary + Action Bar */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{data.contentType}</Badge>
                    <Badge variant={data.verificationStatus === "verified" ? "default" : "secondary"}>
                      {data.verificationStatus}
                    </Badge>
                    <Badge variant={data.isPublished ? "secondary" : "outline"}>
                      {data.isPublished ? "Published" : "Hidden"}
                    </Badge>
                    {data.isTakenDown && <Badge variant="destructive">Taken Down</Badge>}
                    {data.isAiGenerated && (
                      <Badge variant="secondary">
                        <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} data-icon="inline-start" />
                        AI Generated
                      </Badge>
                    )}
                    {data.isFeatured && <Badge>Featured</Badge>}
                  </div>
                  <CardTitle className="pt-1">{data.title || data.id}</CardTitle>
                  <CardDescription>
                    Author: {data.author?.name || data.author?.username || data.author?.id || "Unknown"}
                    {data.author?.isVerified ? " (Verified Creator)" : ""}
                    {typeof data.attemptsCount === "number" ? ` · Attempts: ${data.attemptsCount}` : ""}
                    {typeof data.totalMarks === "number" ? ` · Total Marks: ${data.totalMarks}` : ""}
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    disabled={verifyMutation.isPending}
                    onClick={() => verifyMutation.mutate({ action: "verify" })}
                  >
                    {verifyMutation.isPending ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <HugeiconsIcon icon={CheckmarkBadge01Icon} strokeWidth={2} data-icon="inline-start" />
                    )}
                    Verify & Publish
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={verifyMutation.isPending}
                    onClick={() => verifyMutation.mutate({ action: "approve" })}
                  >
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} data-icon="inline-start" />
                    Approve (Unverified)
                  </Button>
                  <Button
                    variant="outline"
                    disabled={verifyMutation.isPending}
                    onClick={() => setReviewAction("request_changes")}
                  >
                    Request Changes
                  </Button>
                  <Button
                    variant="destructive"
                    disabled={verifyMutation.isPending}
                    onClick={() => setReviewAction("reject")}
                  >
                    <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} data-icon="inline-start" />
                    Reject & Takedown
                  </Button>
                </div>
              </div>
            </CardHeader>

            {(data.verificationNotes || hasRole("ops_admin", "moderator", "super_admin")) && (
              <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <div className="text-xs text-muted-foreground">
                  {data.verificationNotes
                    ? `Latest review note: ${data.verificationNotes}`
                    : "No review notes recorded yet."}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasRole("ops_admin", "super_admin") && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={featureMutation.isPending}
                      onClick={() => featureMutation.mutate(!data.isFeatured)}
                    >
                      {data.isFeatured ? "Unfeature" : "Feature on Feed"}
                    </Button>
                  )}

                  {data.verificationStatus === "verified" &&
                    data.isPublished &&
                    !data.isTakenDown &&
                    ["challenge", "reel", "test", "post"].includes(data.contentType) &&
                    hasRole("content_reviewer", "moderator", "ops_admin", "super_admin") && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={telegramPublishMutation.isPending}
                        onClick={() => telegramPublishMutation.mutate()}
                      >
                        {telegramPublishMutation.isPending && <Spinner data-icon="inline-start" />}
                        Post to Telegram
                      </Button>
                    )}

                  {data.contentType === "test" && hasRole("ops_admin", "moderator", "super_admin") && (
                    <>
                      {data.isArchived ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={lifecycleMutation.isPending}
                          onClick={() => lifecycleMutation.mutate("unarchive")}
                        >
                          Unarchive Test
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={lifecycleMutation.isPending}
                          onClick={() => lifecycleMutation.mutate("archive")}
                        >
                          Archive Test
                        </Button>
                      )}
                      {data.status !== "cancelled" && (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={lifecycleMutation.isPending}
                          onClick={() => setCancelOpen(true)}
                        >
                          Cancel Test
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            )}
          </Card>

          {/* Entity Specific Inspector */}
          {data.contentType === "test" && (
            <Card>
              <CardHeader>
                <CardTitle>Questions ({data.questions?.length ?? 0})</CardTitle>
                <CardDescription>
                  {hasAttempts
                    ? "Students have attempted this test. Editing answer keys or dropping questions triggers automatic rescoring."
                    : "Zero attempts recorded. You can freely edit questions, options, keys, and mark weights."}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {(data.questions || []).map((q) => (
                  <div key={q.id} className="flex flex-col gap-2 rounded-lg border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Q{q.questionNumber}</Badge>
                        {q.section && <Badge variant="secondary">{q.section}</Badge>}
                        <Badge variant="outline">
                          +{q.positiveMarks} / -{q.negativeMarks}
                        </Badge>
                        {q.isDropped && <Badge variant="destructive">Dropped</Badge>}
                        {!q.isActive && <Badge variant="destructive">Hidden</Badge>}
                      </div>
                      <Button variant="outline" size="sm" onClick={() => openQuestionEditor(q)}>
                        <HugeiconsIcon icon={Edit02Icon} strokeWidth={2} data-icon="inline-start" />
                        Edit Question
                      </Button>
                    </div>
                    <p className="text-sm font-medium whitespace-pre-wrap">{q.questionText}</p>
                    <ItemGroup className="grid gap-1.5 sm:grid-cols-2">
                      {Array.isArray(q.options) &&
                        q.options.map((opt: { id?: string; text?: string }) => {
                          const isCorrect = opt.id === q.correctOptionId;
                          return (
                            <Item key={opt.id} variant="outline" size="xs">
                              <ItemContent>
                                <ItemTitle className="truncate">
                                  <strong>{opt.id}.</strong> {opt.text}
                                </ItemTitle>
                              </ItemContent>
                              {isCorrect && (
                                <ItemActions>
                                  <Badge>Correct</Badge>
                                </ItemActions>
                              )}
                            </Item>
                          );
                        })}
                    </ItemGroup>
                    {q.explanation && (
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                        <strong>Explanation:</strong> {q.explanation}
                      </p>
                    )}
                    {q.revisionNote && (
                      <p className="text-xs text-muted-foreground">
                        <strong>Revision note:</strong> {q.revisionNote}
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {data.contentType === "reel" && (
            <Card>
              <CardHeader>
                <CardTitle>Reel Video Preview</CardTitle>
                <CardDescription>{data.caption || "No caption"}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {data.videoUri && (
                  <div className="w-full max-w-xs">
                    <AspectRatio ratio={9 / 16} className="overflow-hidden rounded-lg border bg-muted">
                      <video
                        src={data.videoUri}
                        controls
                        className="size-full object-contain"
                      />
                    </AspectRatio>
                  </div>
                )}
                {data.tags && data.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {data.tags.map((tag) => (
                      <Badge key={tag} variant="outline">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {data.contentType === "post" && (
            <Card>
              <CardHeader>
                <CardTitle>Post Content</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-sm whitespace-pre-wrap">{data.caption || "(No caption)"}</p>
                {data.images && data.images.length > 0 && (
                  <div className="px-10">
                    <Carousel className="w-full max-w-xl">
                      <CarouselContent>
                        {data.images.map((url) => (
                          <CarouselItem key={url}>
                            <AspectRatio ratio={16 / 9} className="overflow-hidden rounded-md border bg-muted">
                              <img
                                src={url}
                                alt="Post attachment"
                                className="size-full object-contain"
                              />
                            </AspectRatio>
                          </CarouselItem>
                        ))}
                      </CarouselContent>
                      {data.images.length > 1 && (
                        <>
                          <CarouselPrevious />
                          <CarouselNext />
                        </>
                      )}
                    </Carousel>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {data.contentType === "challenge" && (
            <Card>
              <CardHeader>
                <CardTitle>Challenge Card</CardTitle>
                <CardDescription>
                  {data.subject || "General"} {data.topic ? `· ${data.topic}` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-sm font-medium whitespace-pre-wrap">{data.questionText}</p>
                <ItemGroup className="grid gap-1.5 sm:grid-cols-2">
                  {Array.isArray(data.options) &&
                    data.options.map((opt: { id?: string; text?: string }) => (
                      <Item key={opt.id} variant="outline" size="xs">
                        <ItemContent>
                          <ItemTitle>
                            <strong>{opt.id}.</strong> {opt.text}
                          </ItemTitle>
                        </ItemContent>
                        {opt.id === data.correctOptionId && (
                          <ItemActions>
                            <Badge>Correct</Badge>
                          </ItemActions>
                        )}
                      </Item>
                    ))}
                </ItemGroup>
                {data.explanation && (
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                    <strong>Explanation:</strong> {data.explanation}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Request Changes / Reject Dialog */}
      <Dialog open={reviewAction !== null} onOpenChange={(open) => !open && setReviewAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewAction === "reject" ? "Reject & Takedown Content" : "Request Changes"}
            </DialogTitle>
            <DialogDescription>
              {reviewAction === "reject"
                ? "This hides the item immediately from student feeds and marks it rejected."
                : "This unpublishes the item from discovery feeds while keeping it editable by the creator."}
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="review-notes">Reviewer Notes</FieldLabel>
              <Textarea
                id="review-notes"
                rows={4}
                placeholder="Explain what is wrong or needs correction..."
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewAction(null)}>
              Cancel
            </Button>
            <Button
              variant={reviewAction === "reject" ? "destructive" : "default"}
              disabled={verifyMutation.isPending || !reviewNotes.trim()}
              onClick={() =>
                reviewAction &&
                verifyMutation.mutate({ action: reviewAction, notes: reviewNotes.trim() })
              }
            >
              {verifyMutation.isPending && <Spinner data-icon="inline-start" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Test Dialog */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Test</DialogTitle>
            <DialogDescription>
              Stops new sessions and notifies enrolled participants.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="cancel-reason">Cancellation Reason</FieldLabel>
              <Textarea
                id="cancel-reason"
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Provide a clear reason (min 3 chars)..."
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Back
            </Button>
            <Button
              variant="destructive"
              disabled={lifecycleMutation.isPending || cancelReason.trim().length < 3}
              onClick={() => lifecycleMutation.mutate("cancel")}
            >
              {lifecycleMutation.isPending && <Spinner data-icon="inline-start" />}
              Cancel Test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Question Editor Dialog */}
      <Dialog
        open={editingQuestion !== null}
        onOpenChange={(open) => !open && setEditingQuestion(null)}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Question #{editingQuestion?.questionNumber}</DialogTitle>
            <DialogDescription>
              {hasAttempts
                ? "Test has student attempts: mark weights are locked and key/drop changes enqueue automatic rescoring."
                : "Test has zero attempts: edits update questions and recalculate test total marks immediately."}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[70vh]">
            <div className="flex flex-col gap-4 pr-3">
              {hasAttempts && (
                <Alert>
                  <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
                  <AlertTitle>Rescore Notice</AlertTitle>
                  <AlertDescription>
                    {data?.attemptsCount} attempt(s) exist. Changing the correct option or dropping this
                    question will trigger <code>rescore_test_attempts_task</code>.
                  </AlertDescription>
                </Alert>
              )}

              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="q-text">Question Text</FieldLabel>
                  <Textarea
                    id="q-text"
                    rows={3}
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                  />
                </Field>

                <div className="flex flex-col gap-2">
                  <FieldLabel>Options</FieldLabel>
                  {qOptions.map((opt, idx) => (
                    <div key={opt.id || idx} className="flex items-center gap-2">
                      <Badge variant="outline">{opt.id}</Badge>
                      <Input
                        value={opt.text}
                        onChange={(e) => {
                          const next = [...qOptions];
                          next[idx] = { ...next[idx], text: e.target.value };
                          setQOptions(next);
                        }}
                      />
                    </div>
                  ))}
                </div>

                <Field>
                  <FieldLabel>Correct Option</FieldLabel>
                  <Select
                    items={optionItems}
                    value={qCorrectId}
                    onValueChange={(val) => val && setQCorrectId(val)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {optionItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field data-disabled={hasAttempts || undefined}>
                    <FieldLabel htmlFor="q-pos">Positive Marks</FieldLabel>
                    <Input
                      id="q-pos"
                      type="number"
                      step="0.25"
                      disabled={hasAttempts}
                      value={qPositiveMarks}
                      onChange={(e) => setQPositiveMarks(e.target.value)}
                    />
                  </Field>
                  <Field data-disabled={hasAttempts || undefined}>
                    <FieldLabel htmlFor="q-neg">Negative Marks</FieldLabel>
                    <Input
                      id="q-neg"
                      type="number"
                      step="0.25"
                      disabled={hasAttempts}
                      value={qNegativeMarks}
                      onChange={(e) => setQNegativeMarks(e.target.value)}
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="q-exp">Explanation</FieldLabel>
                  <Textarea
                    id="q-exp"
                    rows={3}
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                  />
                </Field>

                <Field orientation="horizontal">
                  <Switch id="q-drop" checked={qIsDropped} onCheckedChange={setQIsDropped} />
                  <div className="flex flex-col">
                    <FieldLabel htmlFor="q-drop">Drop Question</FieldLabel>
                    <FieldDescription>Award full marks / exclude from scoring.</FieldDescription>
                  </div>
                </Field>

                <Separator />

                <Field>
                  <FieldLabel htmlFor="q-rev-note">Revision Note (Audit Log)</FieldLabel>
                  <Input
                    id="q-rev-note"
                    placeholder="Reason for edit or key revision"
                    value={qRevisionNote}
                    onChange={(e) => setQRevisionNote(e.target.value)}
                  />
                </Field>
              </FieldGroup>
            </div>
          </ScrollArea>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingQuestion(null)}>
              Cancel
            </Button>
            <Button
              disabled={editQuestionMutation.isPending}
              onClick={() => editQuestionMutation.mutate()}
            >
              {editQuestionMutation.isPending && <Spinner data-icon="inline-start" />}
              Save Question
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}

export default function VerificationDetailPage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Loading inspector...</div>}>
      <VerifyDetailContent />
    </React.Suspense>
  );
}
