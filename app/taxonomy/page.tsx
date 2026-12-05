"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon, PlusSignIcon } from "@hugeicons/core-free-icons";

import { AdminShell } from "@/components/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { adminApi, type AdminExamOut, ApiError } from "@/lib/api-client";

function TaxonomyPageContent() {
  const sp = useSearchParams();
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState(sp.get("tab") === "community" ? "community" : "exams");

  const [newSectorOpen, setNewSectorOpen] = React.useState(false);
  const [secId, setSecId] = React.useState("");
  const [secName, setSecName] = React.useState("");

  const [newExamOpen, setNewExamOpen] = React.useState(false);
  const [exId, setExId] = React.useState("");
  const [exSectorId, setExSectorId] = React.useState("");
  const [exName, setExName] = React.useState("");
  const [exSlug, setExSlug] = React.useState("");
  const [exTiers, setExTiers] = React.useState("Prelims, Mains");
  const [exPopular, setExPopular] = React.useState(false);

  const [mergeTarget, setMergeTarget] = React.useState<AdminExamOut | null>(null);
  const [canonicalId, setCanonicalId] = React.useState("");

  const { data: tax, isLoading: taxLoading } = useQuery({
    queryKey: ["admin", "taxonomy"],
    queryFn: () => adminApi.getTaxonomy(),
  });

  const { data: communityExams } = useQuery({
    queryKey: ["admin", "community-exams"],
    queryFn: () => adminApi.listCommunityExams(),
  });

  const refreshTax = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "taxonomy"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "community-exams"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
  };

  const createSectorMutation = useMutation({
    mutationFn: () =>
      adminApi.createSector({
        id: secId.trim(),
        name: secName.trim(),
        displayOrder: 0,
        isActive: true,
      }),
    onSuccess: async () => {
      toast.add({ title: "Exam sector created and taxonomy cache invalidated.", type: "success" });
      setNewSectorOpen(false);
      setSecId("");
      setSecName("");
      await refreshTax();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Failed to create sector.", type: "error" }),
  });

  const createExamMutation = useMutation({
    mutationFn: () =>
      adminApi.createExam({
        id: exId.trim(),
        sectorId: exSectorId,
        name: exName.trim(),
        slug: exSlug.trim() || exId.trim(),
        tiers: exTiers
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        isPopular: exPopular,
        isVerified: true,
      }),
    onSuccess: async () => {
      toast.add({ title: "Target exam created.", type: "success" });
      setNewExamOpen(false);
      setExId("");
      setExName("");
      setExSlug("");
      await refreshTax();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Failed to create exam.", type: "error" }),
  });

  const toggleExamPopular = useMutation({
    mutationFn: ({ id, isPopular }: { id: string; isPopular: boolean }) =>
      adminApi.updateExam(id, { isPopular }),
    onSuccess: async () => {
      toast.add({ title: "Exam updated.", type: "success" });
      await refreshTax();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Update failed.", type: "error" }),
  });

  const resolveCommunityMutation = useMutation({
    mutationFn: ({
      examId,
      action,
      targetExamId,
    }: {
      examId: string;
      action: "approve" | "merge_into" | "reject";
      targetExamId?: string;
    }) => adminApi.resolveCommunityExam(examId, { action, targetExamId }),
    onSuccess: async () => {
      toast.add({ title: "Community exam resolved.", type: "success" });
      setMergeTarget(null);
      setCanonicalId("");
      await refreshTax();
    },
    onError: (err) => toast.add({ title: err instanceof ApiError ? err.detail : "Resolution failed.", type: "error" }),
  });

  const sectorItems = (tax?.sectors ?? []).map((s) => ({ label: s.name, value: s.id }));
  const verifiedExamItems = (tax?.exams ?? [])
    .filter((e) => e.isVerified)
    .map((e) => ({ label: `${e.name} (${e.id})`, value: e.id }));

  return (
    <AdminShell
      title="Taxonomy & Target Exams"
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setNewSectorOpen(true)}>
            <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
            New Sector
          </Button>
          <Button
            size="sm"
            onClick={() => {
              if (!exSectorId && sectorItems[0]) setExSectorId(sectorItems[0].value);
              setNewExamOpen(true);
            }}
          >
            <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
            New Target Exam
          </Button>
        </div>
      }
    >
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="exams">Sectors & Exams ({tax?.exams.length ?? 0})</TabsTrigger>
          <TabsTrigger value="community">
            Community Exams Queue ({communityExams?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="subjects">Subjects & Topics ({tax?.subjects.length ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="exams" className="flex flex-col gap-4 pt-2">
          <Card>
            <CardHeader>
              <CardTitle>Exam Sectors</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {tax?.sectors.map((s) => (
                <Badge key={s.id} variant={s.isActive ? "secondary" : "outline"}>
                  {s.name} ({s.id})
                </Badge>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Target Exams</CardTitle>
              <CardDescription>
                Verified exams appear directly in <code>/taxonomy/tree</code> (Redis cache auto-invalidated).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Exam</TableHead>
                      <TableHead>Sector</TableHead>
                      <TableHead>Tiers</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Popular</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(tax?.exams ?? []).map((e) => (
                      <TableRow key={e.id}>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{e.name}</span>
                            <span className="font-mono text-[0.7rem] text-muted-foreground">
                              {e.id}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">{e.sectorId}</TableCell>
                        <TableCell className="text-xs">{e.tiers.join(", ") || "—"}</TableCell>
                        <TableCell>
                          <Badge variant={e.isVerified ? "secondary" : "destructive"}>
                            {e.createdBy} · {e.isVerified ? "verified" : "pending"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={e.isPopular}
                            disabled={toggleExamPopular.isPending}
                            onCheckedChange={(checked) =>
                              toggleExamPopular.mutate({ id: e.id, isPopular: checked })
                            }
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                    {!taxLoading && (tax?.exams.length ?? 0) === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="py-6 text-center text-xs text-muted-foreground">
                          No exams found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="community" className="pt-2">
          <Card>
            <CardHeader>
              <CardTitle>Community Submitted Target Exams</CardTitle>
              <CardDescription>
                Approve to make canonical, merge duplicates into an existing exam, or reject.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(communityExams ?? []).length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} />
                    </EmptyMedia>
                    <EmptyTitle>No pending community exams</EmptyTitle>
                    <EmptyDescription>All community-created exam entries are reviewed.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Sector</TableHead>
                        <TableHead>Slug</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(communityExams ?? []).map((ex) => (
                        <TableRow key={ex.id}>
                          <TableCell className="font-medium">{ex.name}</TableCell>
                          <TableCell className="text-xs">{ex.sectorId}</TableCell>
                          <TableCell className="font-mono text-xs">{ex.slug}</TableCell>
                          <TableCell className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                resolveCommunityMutation.mutate({ examId: ex.id, action: "approve" })
                              }
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setMergeTarget(ex);
                                if (verifiedExamItems[0]) setCanonicalId(verifiedExamItems[0].value);
                              }}
                            >
                              Merge Into
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() =>
                                resolveCommunityMutation.mutate({ examId: ex.id, action: "reject" })
                              }
                            >
                              Reject
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subjects" className="pt-2">
          <div className="grid gap-4 md:grid-cols-2">
            {(tax?.subjects ?? []).map((sub) => (
              <Card key={sub.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{sub.name}</CardTitle>
                  <CardDescription>{sub.id}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  {sub.topics.map((t: { id?: string; name?: string }) => (
                    <Badge key={String(t.id)} variant="outline">
                      {String(t.name)}
                    </Badge>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* New Sector Dialog */}
      <Dialog open={newSectorOpen} onOpenChange={setNewSectorOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Exam Sector</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="sec-id">Sector ID</FieldLabel>
              <Input id="sec-id" placeholder="sec-teaching" value={secId} onChange={(e) => setSecId(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="sec-name">Display Name</FieldLabel>
              <Input id="sec-name" placeholder="Teaching (CTET/TET)" value={secName} onChange={(e) => setSecName(e.target.value)} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewSectorOpen(false)}>Cancel</Button>
            <Button disabled={createSectorMutation.isPending} onClick={() => createSectorMutation.mutate()}>
              {createSectorMutation.isPending && <Spinner data-icon="inline-start" />}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Target Exam Dialog */}
      <Dialog open={newExamOpen} onOpenChange={setNewExamOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Target Exam</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel>Sector</FieldLabel>
              <Select items={sectorItems} value={exSectorId} onValueChange={(v) => v && setExSectorId(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {sectorItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="ex-id">Exam ID</FieldLabel>
              <Input id="ex-id" placeholder="ctet-paper-1" value={exId} onChange={(e) => setExId(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="ex-name">Exam Name</FieldLabel>
              <Input id="ex-name" placeholder="CTET Paper 1" value={exName} onChange={(e) => setExName(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="ex-slug">Slug</FieldLabel>
              <Input id="ex-slug" placeholder="ctet-paper-1" value={exSlug} onChange={(e) => setExSlug(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="ex-tiers">Tiers (comma-separated)</FieldLabel>
              <Input id="ex-tiers" value={exTiers} onChange={(e) => setExTiers(e.target.value)} />
            </Field>
            <Field orientation="horizontal">
              <Switch id="ex-pop" checked={exPopular} onCheckedChange={setExPopular} />
              <FieldLabel htmlFor="ex-pop">Mark as Popular</FieldLabel>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewExamOpen(false)}>Cancel</Button>
            <Button disabled={createExamMutation.isPending} onClick={() => createExamMutation.mutate()}>
              {createExamMutation.isPending && <Spinner data-icon="inline-start" />}
              Create Exam
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Merge Community Exam Dialog */}
      <Dialog open={mergeTarget !== null} onOpenChange={(open) => !open && setMergeTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Merge Community Exam</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel>Merge &quot;{mergeTarget?.name}&quot; into Canonical Exam</FieldLabel>
              <Select items={verifiedExamItems} value={canonicalId} onValueChange={(v) => v && setCanonicalId(v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {verifiedExamItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMergeTarget(null)}>Cancel</Button>
            <Button
              disabled={resolveCommunityMutation.isPending || !canonicalId}
              onClick={() =>
                mergeTarget &&
                resolveCommunityMutation.mutate({
                  examId: mergeTarget.id,
                  action: "merge_into",
                  targetExamId: canonicalId,
                })
              }
            >
              Merge & Remove Duplicate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}

export default function TaxonomyPage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Loading taxonomy...</div>}>
      <TaxonomyPageContent />
    </React.Suspense>
  );
}
