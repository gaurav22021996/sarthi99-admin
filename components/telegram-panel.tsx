"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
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
import { Textarea } from "@/components/ui/textarea";
import {
  adminApi,
  type AdminTelegramDetectResponse,
  type AdminTelegramPreviewResponse,
  ApiError,
} from "@/lib/api-client";

const CONTENT_TYPES = [
  { label: "Challenge Card (cc-...)", value: "challenge" },
  { label: "Study Reel (reel-...)", value: "reel" },
  { label: "Mock Test (test-...)", value: "test" },
  { label: "Study Post (post-...)", value: "post" },
] as const;

export function TelegramPanel() {
  const queryClient = useQueryClient();
  const [contentType, setContentType] = React.useState<"challenge" | "reel" | "test" | "post">("challenge");
  const [contentId, setContentId] = React.useState("");
  const [channelId, setChannelId] = React.useState("");
  const [customHook, setCustomHook] = React.useState("");
  const [ctaLabel, setCtaLabel] = React.useState("");
  const [forceRepost, setForceRepost] = React.useState(false);
  const [preview, setPreview] = React.useState<AdminTelegramPreviewResponse | null>(null);
  const [detected, setDetected] = React.useState<AdminTelegramDetectResponse | null>(null);

  const { data: statusData, isLoading: statusLoading } = useQuery({
    queryKey: ["admin", "telegram", "status"],
    queryFn: () => adminApi.getTelegramStatus(),
  });

  const detectMutation = useMutation({
    mutationFn: () => adminApi.detectTelegramChannels(channelId.trim() || undefined),
    onSuccess: (res) => {
      setDetected(res);
      toast.add({ title: `Found ${res.discoveredChannels.length} recent chat(s).`, type: "success" });
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Channel detection failed.", type: "error" }),
  });

  const pingMutation = useMutation({
    mutationFn: () =>
      adminApi.sendTelegramTestPing({
        channelId: channelId.trim() || undefined,
      }),
    onSuccess: (res) => {
      toast.add({ title: `Test ping sent (message #${res.message_id ?? "?"}).`, type: "success" });
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Test ping failed.", type: "error" }),
  });

  const previewMutation = useMutation({
    mutationFn: () =>
      adminApi.previewTelegramPost({
        contentType,
        contentId: contentId.trim(),
        customHook: customHook.trim() || undefined,
        ctaLabel: ctaLabel.trim() || undefined,
      }),
    onSuccess: (res) => {
      setPreview(res);
      if (!channelId && res.recommendedChannelId) {
        setChannelId(res.recommendedChannelId);
      }
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Preview failed.", type: "error" }),
  });

  const publishMutation = useMutation({
    mutationFn: () =>
      adminApi.publishToTelegram({
        contentType,
        contentId: contentId.trim(),
        channelId: channelId.trim() || undefined,
        customHook: customHook.trim() || undefined,
        ctaLabel: ctaLabel.trim() || undefined,
        forceRepost,
      }),
    onSuccess: async (res) => {
      const msg =
        res.status === "already_sent"
          ? `Already posted to ${res.channel_id} (msg #${res.telegram_message_id ?? "?"}). Enable Repost to bump ?v=.`
          : `Posted to ${res.channel_id} (msg #${res.telegram_message_id ?? "?"})`;
      toast.add({ title: msg, type: "success" });
      await queryClient.invalidateQueries({ queryKey: ["admin", "telegram", "status"] });
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Telegram publish failed.", type: "error" }),
  });

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Telegram Bot & Channel Status</CardTitle>
          <CardDescription>
            Light link-preview sharing via <code>sendMessage</code> + <code>link_preview_options</code> (1200×630 OG cards).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {statusLoading ? (
            <Spinner />
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant={statusData?.botConfigured ? "default" : "destructive"}>
                {statusData?.botConfigured ? "Bot Token Configured" : "Missing TELEGRAM_BOT_TOKEN"}
              </Badge>
              <Badge variant={statusData?.enabled ? "default" : "secondary"}>
                {statusData?.enabled ? "Auto-Publish ON" : "Auto-Publish OFF (Manual Only)"}
              </Badge>
              {statusData?.bot?.username && (
                <Badge variant="outline">Bot: {statusData.bot.username}</Badge>
              )}
              {statusData?.defaultChannelId && (
                <Badge variant="outline">Default: {statusData.defaultChannelId}</Badge>
              )}
              <Badge variant="outline">
                Sent Today: {statusData?.sentToday ?? 0} / {statusData?.dailyCap ?? 40}
              </Badge>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Input
              className="max-w-xs"
              placeholder="Channel ID (@sarthi99 or -100...)"
              value={channelId}
              onChange={(e) => setChannelId(e.target.value)}
            />
            <Button
              variant="outline"
              disabled={!statusData?.botConfigured || detectMutation.isPending}
              onClick={() => detectMutation.mutate()}
            >
              {detectMutation.isPending && <Spinner data-icon="inline-start" />}
              Detect Private Channels
            </Button>
            <Button
              variant="secondary"
              disabled={!statusData?.botConfigured || pingMutation.isPending}
              onClick={() => pingMutation.mutate()}
            >
              {pingMutation.isPending && <Spinner data-icon="inline-start" />}
              Send Test Ping
            </Button>
          </div>

          {detected && (
            <Alert>
              <AlertTitle>Channel Diagnostics</AlertTitle>
              <AlertDescription className="flex flex-col gap-2 text-xs">
                {detected.checkedChannel && (
                  <div>
                    Target <code>{detected.checkedChannel.id}</code>:{" "}
                    {detected.checkedChannel.ok
                      ? `Connected to "${detected.checkedChannel.title}" (${detected.checkedChannel.type})`
                      : `Error — ${detected.checkedChannel.error}`}
                  </div>
                )}
                {detected.discoveredChannels.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {detected.discoveredChannels.map((c) => (
                      <Button
                        key={c.id}
                        size="sm"
                        variant="outline"
                        onClick={() => setChannelId(c.username || c.id)}
                      >
                        Use {c.title} ({c.username || c.id})
                      </Button>
                    ))}
                  </div>
                ) : (
                  <div>
                    No recent private channels in <code>getUpdates</code>. Post one message in your private channel after adding the bot as Admin, then click Detect again.
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Compose & Post Content</CardTitle>
            <CardDescription>
              Preview the 1200×630 OG card and send directly to your test or production channel.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <FieldGroup>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Content Type</FieldLabel>
                  <Select
                    items={[...CONTENT_TYPES]}
                    value={contentType}
                    onValueChange={(v) => {
                      if (v === "challenge" || v === "reel" || v === "test" || v === "post") {
                        setContentType(v);
                        setPreview(null);
                      }
                    }}
                  >
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {CONTENT_TYPES.map((item) => (
                          <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="tg-content-id">Content ID</FieldLabel>
                  <Input
                    id="tg-content-id"
                    placeholder="cc-... / reel-... / test-..."
                    value={contentId}
                    onChange={(e) => setContentId(e.target.value)}
                  />
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="tg-hook">Custom Hook (optional)</FieldLabel>
                <Textarea
                  id="tg-hook"
                  rows={2}
                  placeholder="90% aspirants get this Time & Work trap wrong — can you solve in 45s?"
                  value={customHook}
                  onChange={(e) => setCustomHook(e.target.value)}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="tg-cta">Button CTA Label (optional)</FieldLabel>
                  <Input
                    id="tg-cta"
                    placeholder="🚀 Attempt Challenge on Sarthi99"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel>Force Repost (Cache-Bust ?v=)</FieldLabel>
                  <div className="flex items-center gap-2 pt-2">
                    <Switch checked={forceRepost} onCheckedChange={setForceRepost} />
                    <span className="text-xs text-muted-foreground">
                      Increment <code>?v=</code> & re-post if already sent
                    </span>
                  </div>
                </Field>
              </div>
            </FieldGroup>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                disabled={!contentId.trim() || previewMutation.isPending}
                onClick={() => previewMutation.mutate()}
              >
                {previewMutation.isPending && <Spinner data-icon="inline-start" />}
                Preview Card
              </Button>
              <Button
                disabled={!statusData?.botConfigured || !contentId.trim() || publishMutation.isPending}
                onClick={() => publishMutation.mutate()}
              >
                {publishMutation.isPending && <Spinner data-icon="inline-start" />}
                Post to Telegram
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Live Preview</CardTitle>
            <CardDescription>
              Challenge cards send as native Quiz Polls (<code>sendPoll</code>); Reels & Tests send via <code>sendMessage</code> + <code>link_preview_options</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {preview ? (
              preview.deliveryMode === "poll" ? (
                <>
                  <div className="flex items-center gap-2">
                    <Badge>Quiz Poll</Badge>
                    <span className="text-xs text-muted-foreground">Anonymous channel poll</span>
                  </div>
                  <div className="rounded-lg border bg-muted/40 p-3 text-sm font-semibold">
                    {preview.pollQuestion}
                  </div>
                  {preview.pollDescription && (
                    <pre className="whitespace-pre-wrap rounded-lg border bg-muted/20 p-3 text-xs">
                      {preview.pollDescription}
                    </pre>
                  )}
                  <div className="flex flex-col gap-1.5">
                    {(preview.pollOptions ?? []).map((opt, idx) => (
                      <div
                        key={idx}
                        className={`rounded-md border px-3 py-1.5 text-xs ${
                          idx === preview.pollCorrectOptionIndex ? "border-emerald-500/60 bg-emerald-500/10 font-medium" : ""
                        }`}
                      >
                        {opt} {idx === preview.pollCorrectOptionIndex ? "✓" : ""}
                      </div>
                    ))}
                  </div>
                  {preview.pollExplanation && (
                    <div className="rounded-md border bg-muted/20 p-2 text-xs text-muted-foreground">
                      <strong>Explanation tooltip:</strong> {preview.pollExplanation}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground">
                    CTA Button: <strong>{preview.ctaLabel}</strong> → <code>{preview.ctaUrl}</code>
                  </div>
                </>
              ) : (
                <>
                  {preview.ogImageUrl && (
                    <img
                      src={preview.ogImageUrl}
                      alt="OG Preview"
                      className="aspect-[1200/630] w-full rounded-lg border object-cover"
                    />
                  )}
                  <pre className="whitespace-pre-wrap rounded-md border bg-muted/40 p-3 text-xs">
                    {preview.textHtml}
                  </pre>
                  <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                    <span>Preview URL: <code>{preview.previewUrl}</code></span>
                    <span>CTA Button: <strong>{preview.ctaLabel}</strong> → <code>{preview.ctaUrl}</code></span>
                  </div>
                </>
              )
            ) : (
              <div className="flex h-48 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                Enter a Content ID and click Preview Card to inspect the poll or link-preview copy.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Telegram Publications</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            {(statusData?.publications ?? []).length === 0 ? (
              <span className="text-xs text-muted-foreground">No Telegram publications recorded yet.</span>
            ) : (
              (statusData?.publications ?? []).map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={p.status === "sent" ? "default" : p.status === "failed" ? "destructive" : "secondary"}>
                      {p.status}
                    </Badge>
                    <span className="font-mono">{p.contentType}:{p.contentId}</span>
                    <span className="text-muted-foreground">→ {p.channelId}</span>
                    <Badge variant="outline">v{p.ogVersion}</Badge>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    {p.telegramMessageId && <span>msg #{p.telegramMessageId}</span>}
                    {p.errorMessage && <span className="text-destructive">{p.errorMessage}</span>}
                    <span>{p.postedAt || p.scheduledFor || p.createdAt}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
