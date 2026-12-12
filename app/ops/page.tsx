"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "@/components/ui/toast";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, Megaphone01Icon } from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { DataTable } from "@/components/data-table";
import { AppVersionPanel } from "@/components/app-version-panel";
import { AppCampaignPanel } from "@/components/app-campaign-panel";
import { TelegramPanel } from "@/components/telegram-panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { adminApi, type AdminStandbyVaultListResponse, ApiError } from "@/lib/api-client";

type VaultRow = AdminStandbyVaultListResponse["items"][number];

const AUDIENCE_ITEMS = [
  { label: "All Active Users", value: "all" },
  { label: "Pro Subscribers Only", value: "pro" },
  { label: "Free Users Only", value: "free" },
];

export default function OpsPage() {
  const queryClient = useQueryClient();
  const [vaultOffset, setVaultOffset] = React.useState(0);
  const [vaultSubject, setVaultSubject] = React.useState("");

  const [annTitle, setAnnTitle] = React.useState("");
  const [annBody, setAnnBody] = React.useState("");
  const [annSectorId, setAnnSectorId] = React.useState("");
  const [annAudience, setAnnAudience] = React.useState("all");
  const [annPath, setAnnPath] = React.useState("");
  const [previewCount, setPreviewCount] = React.useState<number | null>(null);

  const { data: vaultData, isLoading: vaultLoading } = useQuery({
    queryKey: ["admin", "standby-vault", vaultSubject, vaultOffset],
    queryFn: () =>
      adminApi.listStandbyVault({
        subject: vaultSubject || undefined,
        offset: vaultOffset,
        limit: 20,
      }),
  });

  const { data: flags } = useQuery({
    queryKey: ["admin", "ops-flags"],
    queryFn: () => adminApi.getPipelineFlags(),
  });

  const deleteVaultMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteStandbyVault(id),
    onSuccess: async () => {
      toast.add({ title: "Standby vault question deleted.", type: "success" });
      await queryClient.invalidateQueries({ queryKey: ["admin", "standby-vault"] });
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Delete failed.", type: "error" }),
  });

  const announcementPayload = () => ({
    title: annTitle.trim(),
    body: annBody.trim(),
    sectorId: annSectorId.trim() || undefined,
    isProOnly: annAudience === "pro" ? true : annAudience === "free" ? false : undefined,
    deepLinkPath: annPath.trim() || undefined,
  });

  const previewMutation = useMutation({
    mutationFn: () => adminApi.previewAnnouncement(announcementPayload()),
    onSuccess: (res) => setPreviewCount(res.recipientCount),
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Preview failed.", type: "error" }),
  });

  const sendMutation = useMutation({
    mutationFn: () => adminApi.sendAnnouncement(announcementPayload()),
    onSuccess: (res) => {
      toast.add({ title: `Announcement delivered to ${res.notificationsCreated} user(s).`, type: "success" });
      setAnnTitle("");
      setAnnBody("");
      setPreviewCount(null);
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Send failed.", type: "error" }),
  });

  const vaultCols: ColumnDef<VaultRow>[] = [
    {
      id: "topic",
      header: "Subject & Topic",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 text-xs">
          <span className="font-medium">{row.original.subject}</span>
          <span className="text-muted-foreground">
            {row.original.sectorId} · {row.original.topic}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "questionText",
      header: "Question",
      cell: ({ row }) => (
        <span className="line-clamp-2 max-w-md text-xs">{row.original.questionText}</span>
      ),
    },
    {
      accessorKey: "isUsed",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.isUsed ? "outline" : "secondary"}>
          {row.original.isUsed ? "Used" : "Available"}
        </Badge>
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
            disabled={deleteVaultMutation.isPending}
            onClick={() => deleteVaultMutation.mutate(row.original.id)}
          >
            <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} data-icon="inline-start" />
            Prune
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Operations, Standby Vault & Announcements">
      <Tabs defaultValue="vault">
        <TabsList>
          <TabsTrigger value="vault">Standby Vault</TabsTrigger>
          <TabsTrigger value="announcements">Push Announcements</TabsTrigger>
          <TabsTrigger value="telegram">Telegram Channel</TabsTrigger>
          <TabsTrigger value="app-version">App Version</TabsTrigger>
          <TabsTrigger value="campaign">Campaign &amp; Splash</TabsTrigger>
          <TabsTrigger value="flags">Pipeline Flags</TabsTrigger>
        </TabsList>

        <TabsContent value="vault" className="flex flex-col gap-4 pt-2">
          <Card>
            <CardContent className="flex items-center gap-3 pt-4">
              <Input
                className="max-w-xs"
                placeholder="Filter by subject..."
                value={vaultSubject}
                onChange={(e) => {
                  setVaultSubject(e.target.value);
                  setVaultOffset(0);
                }}
              />
            </CardContent>
          </Card>

          <DataTable
            columns={vaultCols}
            data={vaultData?.items ?? []}
            isLoading={vaultLoading}
            pagination={{
              offset: vaultOffset,
              limit: 20,
              total: vaultData?.total ?? 0,
              onOffsetChange: setVaultOffset,
            }}
          />
        </TabsContent>

        <TabsContent value="announcements" className="pt-2">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Broadcast Announcement</CardTitle>
              <CardDescription>
                Always preview the recipient count before dispatching notifications.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="ann-title">Title</FieldLabel>
                  <Input id="ann-title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="ann-body">Body</FieldLabel>
                  <Textarea id="ann-body" rows={3} value={annBody} onChange={(e) => setAnnBody(e.target.value)} />
                </Field>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field>
                    <FieldLabel htmlFor="ann-sec">Sector ID (optional)</FieldLabel>
                    <Input id="ann-sec" placeholder="sec-ssc" value={annSectorId} onChange={(e) => setAnnSectorId(e.target.value)} />
                  </Field>
                  <Field>
                    <FieldLabel>Audience</FieldLabel>
                    <Select items={AUDIENCE_ITEMS} value={annAudience} onValueChange={(v) => v && setAnnAudience(v)}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {AUDIENCE_ITEMS.map((item) => (
                            <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="ann-path">Deep Link (optional)</FieldLabel>
                    <Input id="ann-path" placeholder="/practice" value={annPath} onChange={(e) => setAnnPath(e.target.value)} />
                  </Field>
                </div>
              </FieldGroup>

              {previewCount !== null && (
                <Alert>
                  <HugeiconsIcon icon={Megaphone01Icon} strokeWidth={2} />
                  <AlertTitle>Dry-Run Recipient Preview</AlertTitle>
                  <AlertDescription>
                    This broadcast will notify <strong>{previewCount}</strong> active user(s).
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={previewMutation.isPending || annTitle.trim().length < 3 || annBody.trim().length < 3}
                  onClick={() => previewMutation.mutate()}
                >
                  {previewMutation.isPending && <Spinner data-icon="inline-start" />}
                  Preview Recipient Count
                </Button>
                <Button
                  disabled={sendMutation.isPending || previewCount === null || previewCount === 0}
                  onClick={() => sendMutation.mutate()}
                >
                  {sendMutation.isPending && <Spinner data-icon="inline-start" />}
                  Send Announcement
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="telegram" className="pt-2">
          <TelegramPanel />
        </TabsContent>

        <TabsContent value="app-version" className="pt-2">
          <AppVersionPanel />
        </TabsContent>

        <TabsContent value="campaign" className="pt-2">
          <AppCampaignPanel />
        </TabsContent>

        <TabsContent value="flags" className="pt-2">
          <Card>
            <CardHeader>
              <CardTitle>Active Backend Pipeline Flags</CardTitle>
              <CardDescription>
                Read-only snapshot from <code>app/config.py</code> ({flags?.appEnv || "env"}).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ItemGroup className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {flags &&
                  Object.entries(flags).map(([k, v]) => (
                    <Item key={k} variant="outline" size="sm">
                      <ItemContent>
                        <ItemTitle className="truncate font-mono text-xs">{k}</ItemTitle>
                      </ItemContent>
                      <ItemActions>
                        <Badge variant={v === true ? "default" : "outline"}>{String(v)}</Badge>
                      </ItemActions>
                    </Item>
                  ))}
              </ItemGroup>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminShell>
  );
}
