"use client";

import { useState, useEffect, useTransition, useRef } from "react";
import { Camera, ChevronDown, Search } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { createSession, updateSession, deleteSession } from "@/lib/actions/session-actions";
import { getPresignedUploadUrl } from "@/lib/actions/storage/upload-actions";
import { EMPTY_FILE } from "@/lib/validations/upload";
import { fireCelebration } from "@/components/features/stats/record-celebration";
import { deviceCalendarDate } from "@/lib/utils/calendar-date";
import { calculateProgressPercent } from "@/lib/utils/progress";
import { sumOfStitches } from "@/lib/utils/session-parts";
import type { ActiveProjectForPicker, LoggingPart, SessionPartStitches } from "@/types/session";
import type { EditSessionData } from "./edit-session";
import {
  overTotalText,
  partPastSize,
  topUpChange,
  type OverTotal,
  type PartChange,
} from "./over-total";
import { PartAmountRows } from "./part-amount-rows";
import {
  forNoPart,
  giveToPart,
  hasNegative,
  savedAmounts,
  splitOf,
  totalOf,
  type PartAmounts,
} from "./part-amounts";
import { WhichPartQuestion } from "./which-part-question";

const NO_PARTS: LoggingPart[] = [];

/** Long enough for the second tap of a double tap, too short to have read the question. */
const DOUBLE_TAP_MS = 500;

/** What the box needs to know about whichever project is selected. */
type ProjectTotals = Pick<
  ActiveProjectForPicker,
  "chartName" | "stitchesCompleted" | "totalStitches" | "parts"
>;

export interface LogSessionModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  activeProjects: ActiveProjectForPicker[];
  /** True when the project list failed to load, so an empty list must not read as "you have none" */
  projectsUnavailable?: boolean;
  imageUrls: Record<string, string>;
  editSession?: EditSessionData | null;
  lockedProjectId?: string;
  /**
   * Totals and parts for `lockedProjectId` when it is absent from `activeProjects`. The picker list
   * only carries active statuses, so a FINISHED, FFO or UNSTARTED project reaches the
   * modal with no figures -- and those are the ones most likely to be at or past 100%.
   * Without this the over-total question cannot be asked, the save falls back to the
   * server's after-the-fact warning, and no part can be picked.
   */
  lockedProjectTotals?: ProjectTotals;
}

export function LogSessionModal({
  isOpen,
  onOpenChange,
  activeProjects,
  projectsUnavailable = false,
  imageUrls,
  editSession,
  lockedProjectId,
  lockedProjectTotals,
}: LogSessionModalProps) {
  const isEditing = !!editSession;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [date, setDate] = useState(deviceCalendarDate());
  const [stitchCount, setStitchCount] = useState("");
  /** What she typed beside each part; null until she types, when the saved split shows */
  const [typedAmounts, setTypedAmounts] = useState<PartAmounts | null>(null);
  /** Parts given stitches by the "which part" question, whose rows stay in view */
  const [pickedPartIds, setPickedPartIds] = useState<string[]>([]);
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [photoKey, setPhotoKey] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  /** When the "which part" question was asked, while it waits for an answer; null when it is not */
  const [partAskedAt, setPartAskedAt] = useState<number | null>(null);
  /** What the "past 100%" question names while it waits for an answer; empty when it is not asked */
  const [overTotals, setOverTotals] = useState<OverTotal[]>([]);
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  // The object URL behind photoPreview, kept so it can be released when it stops being shown
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!showProjectDropdown) return;
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowProjectDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showProjectDropdown]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  useEffect(() => {
    // Released on close, but the shown preview is only cleared on the next open: clearing it on
    // close would flash the camera placeholder while the dialog fades out
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    if (!isOpen) return;

    // Every open starts from the session being opened, so the last one's preview never carries over
    setPhotoPreview(null);

    if (editSession) {
      setSelectedProjectId(editSession.projectId);
      setDate(editSession.date);
      setStitchCount(String(editSession.stitchCount));
      if (editSession.timeSpentMinutes != null) {
        setHours(String(Math.floor(editSession.timeSpentMinutes / 60)));
        setMinutes(String(editSession.timeSpentMinutes % 60));
      } else {
        setHours("");
        setMinutes("");
      }
      setPhotoKey(editSession.photoKey);
    } else {
      setSelectedProjectId(lockedProjectId ?? "");
      setDate(deviceCalendarDate());
      setStitchCount("");
      setHours("");
      setMinutes("");
      setPhotoKey(null);
    }
    setTypedAmounts(null);
    setPickedPartIds([]);
    setProjectSearch("");
    setShowDeleteConfirm(false);
    setShowProjectDropdown(false);
    setPartAskedAt(null);
    setOverTotals([]);
  }, [isOpen, editSession, lockedProjectId]);

  const listedProject = activeProjects.find((p) => p.projectId === selectedProjectId);
  const selectedProject: ProjectTotals | undefined =
    listedProject ??
    (selectedProjectId && selectedProjectId === lockedProjectId ? lockedProjectTotals : undefined);
  const selectedProjectName =
    selectedProject?.chartName ??
    (editSession && selectedProjectId === editSession.projectId
      ? editSession.projectName
      : undefined);
  const filteredProjects = activeProjects.filter((p) =>
    p.chartName.toLowerCase().includes(projectSearch.toLowerCase()),
  );

  const editingThisProject = editSession?.projectId === selectedProjectId;
  const projectParts =
    selectedProject?.parts ?? (editingThisProject ? editSession.projectParts : null) ?? NO_PARTS;
  const hasParts = projectParts.length > 0;
  const amounts =
    typedAmounts ?? (editingThisProject ? savedAmounts(editSession, projectParts) : {});

  const total = hasParts ? totalOf(amounts) : parseInt(stitchCount, 10);
  const isValid = !!selectedProjectId && total >= 1 && !(hasParts && hasNegative(amounts));

  const totalMinutes = (parseInt(hours, 10) || 0) * 60 + (parseInt(minutes, 10) || 0);

  async function handlePhotoUpload(file: File) {
    if (file.size === 0) {
      toast.error(EMPTY_FILE);
      return;
    }
    setIsUploading(true);
    try {
      const result = await getPresignedUploadUrl({
        category: "sessions",
        projectId: selectedProjectId,
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
      });

      if (!result.success) {
        toast.error("Photo upload failed. You can try again or save without a photo.");
        return;
      }

      const response = await fetch(result.url, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      if (!response.ok) {
        toast.error("Photo upload failed. You can try again or save without a photo.");
        return;
      }

      setPhotoKey(result.key);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = URL.createObjectURL(file);
      setPhotoPreview(previewUrlRef.current);
    } catch (error) {
      console.error("Photo upload failed:", error);
      toast.error("Photo upload failed. You can try again or save without a photo.");
    } finally {
      setIsUploading(false);
    }
  }

  function handlePhotoClick() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      handlePhotoUpload(file);
    }
    // A browser reports no change when the same file is picked twice, so a refused photo
    // could not be chosen again
    e.target.value = "";
  }

  /**
   * The over-total question Beth ruled on (2026-08-17): warn but allow. Answered from the
   * picker's own figures so it can be asked *before* the write. An edit is measured against
   * the project total with the session's current count taken back out, which is the same
   * delta the server applies. Returns null when there is nothing to ask about — including
   * when the project is not in the picker list, where the server's `overTotal` warning is
   * the fallback that still names the over-log afterwards.
   */
  function projectPastTotal(): OverTotal | null {
    if (!selectedProject || selectedProject.totalStitches <= 0) return null;
    // Only this project's own completed count contains this session's stitches -- after a
    // project switch the subtraction would come off a total that never included them
    const withoutThisSession =
      selectedProject.stitchesCompleted - (editingThisProject ? editSession.stitchCount : 0);
    const projected =
      withoutThisSession +
      total +
      topUpChange(projectParts, { date, forNoPart: moreForNoPart(), changes: partChanges() });
    if (projected <= selectedProject.totalStitches) return null;
    return {
      name: selectedProject.chartName,
      isProject: true,
      projected,
      total: selectedProject.totalStitches,
    };
  }

  /** Every part this session names or named before, with what it had given it and now gives it. */
  function partChanges(): PartChange[] {
    const savedSplit = editingThisProject ? editSession.parts : [];
    const split = splitOf(amounts, projectParts);
    const stitchesIn = (given: SessionPartStitches[], partId: string) =>
      given.find((share) => share.partId === partId)?.stitches ?? 0;

    return projectParts
      .map((part) => ({
        part,
        alreadyGiven: stitchesIn(savedSplit, part.id),
        stitches: stitchesIn(split, part.id),
      }))
      .filter(({ alreadyGiven, stitches }) => alreadyGiven > 0 || stitches > 0);
  }

  /** How many more stitches this session leaves to no part than it did before. */
  function moreForNoPart(): number {
    const before = editingThisProject
      ? editSession.stitchCount - sumOfStitches(editSession.parts)
      : 0;
    return total - sumOfStitches(splitOf(amounts, projectParts)) - before;
  }

  /** The same question for each part this session names, against the part's own size. */
  function partsPastSize(): OverTotal[] {
    return partChanges()
      .filter(({ stitches }) => stitches > 0)
      .flatMap(({ part, ...change }) => partPastSize(part, change) ?? []);
  }

  function dropQuestions() {
    setPartAskedAt(null);
    setOverTotals([]);
  }

  // The question goes with its buttons, so the keyboard is handed to the one that logs
  function handleGoBack() {
    dropQuestions();
    saveRef.current?.focus();
  }

  function handlePickPart(partId: string) {
    setTypedAmounts(giveToPart(amounts, partId));
    setPickedPartIds((current) => [...current, partId]);
    handleGoBack();
  }

  // "Log With No Part" takes the place of the button that asked, so a double tap lands on it
  function handleNoPart() {
    if (partAskedAt !== null && Date.now() - partAskedAt < DOUBLE_TAP_MS) return;
    handleSave({ noPart: true });
  }

  /** Takes what she has already answered. The part is asked first: her pick can take one past 100%. */
  function handleSave({ noPart = false, overTotal: confirmedOverTotal = false } = {}) {
    if (!isValid || isUploading) return;

    // The date box's max stops the picker but not a typed date. An edit that leaves the date alone
    // passes: a session logged further east can still be dated tomorrow back home.
    if (date > deviceCalendarDate() && date !== editSession?.date) {
      toast.error("Date cannot be in the future");
      return;
    }

    if (hasParts && !noPart && moreForNoPart() > 0) {
      setPartAskedAt(Date.now());
      return;
    }
    setPartAskedAt(null);

    if (!confirmedOverTotal) {
      const project = projectPastTotal();
      const pending = [...partsPastSize(), ...(project ? [project] : [])];
      if (pending.length > 0) {
        setOverTotals(pending);
        return;
      }
    }
    // Saying yes about a part says nothing about a project whose figures were not here to ask with
    const confirmedProject = confirmedOverTotal && overTotals.some(({ isProject }) => isProject);
    setOverTotals([]);

    const formData = {
      projectId: selectedProjectId,
      date,
      stitchCount: total,
      // Left out where the box offered no parts, so an edit from there keeps the saved split
      ...(hasParts && { parts: splitOf(amounts, projectParts) }),
      timeSpentMinutes: totalMinutes > 0 ? totalMinutes : null,
      photoKey,
    };

    startTransition(async () => {
      try {
        if (isEditing && editSession) {
          const result = await updateSession(editSession.id, formData);
          if (result.success) {
            toast.success("Session updated");
            if (result.warning === "overTotal" && !confirmedProject) {
              toast.warning(
                "This session pushes progress past 100% — is your stitch count accurate?",
              );
            }
            onOpenChange(false);
            return;
          }
          toast.error(result.error);
        } else {
          const result = await createSession(formData);
          if (result.success) {
            if (result.brokenRecords && result.brokenRecords.length > 0) {
              fireCelebration(result.brokenRecords);
            } else {
              toast.success("Session logged");
            }
            if (result.warning === "overTotal" && !confirmedProject) {
              toast.warning(
                "This session pushes progress past 100% — is your stitch count accurate?",
              );
            }
            onOpenChange(false);
            return;
          }
          toast.error(result.error);
        }
      } catch (error) {
        console.error("Session save failed:", error);
        toast.error("Session could not be saved. Check your connection and try again.");
      }
    });
  }

  function handleDelete() {
    if (!editSession) return;

    startTransition(async () => {
      try {
        const result = await deleteSession(editSession.id);
        if (result.success) {
          toast.success("Session deleted");
          onOpenChange(false);
          return;
        }
        toast.error("Session could not be deleted. Check your connection and try again.");
      } catch (error) {
        console.error("Session delete failed:", error);
        toast.error("Session could not be deleted. Check your connection and try again.");
      }
    });
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Session" : "Log Stitches"}</DialogTitle>
        </DialogHeader>

        <div className="min-w-0 space-y-4">
          {!lockedProjectId && (
            <div ref={dropdownRef} className="relative">
              <label
                htmlFor="project-picker-trigger"
                className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wider uppercase"
              >
                Project
              </label>
              <button
                id="project-picker-trigger"
                type="button"
                onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                className="border-input flex h-8 w-full items-center justify-between rounded-lg border bg-transparent px-2.5 py-1 text-sm"
              >
                <span className={selectedProjectName ? "text-foreground" : "text-muted-foreground"}>
                  {selectedProjectName ??
                    (projectsUnavailable ? "Couldn't load your projects" : "Select a project...")}
                </span>
                <ChevronDown className="text-muted-foreground h-4 w-4 shrink-0" />
              </button>

              {showProjectDropdown && (
                <div className="bg-popover border-border absolute top-full right-0 left-0 z-10 mt-1 max-h-56 overflow-hidden rounded-lg border shadow-xl">
                  <div className="border-border border-b p-2">
                    <div className="relative">
                      <Search className="text-muted-foreground absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search projects..."
                        value={projectSearch}
                        onChange={(e) => setProjectSearch(e.target.value)}
                        className="bg-muted border-input focus:ring-primary/40 w-full rounded-md border py-1.5 pr-3 pl-8 text-sm outline-none focus:ring-1"
                        autoFocus
                      />
                    </div>
                  </div>
                  <div className="max-h-44 overflow-y-auto">
                    {filteredProjects.map((project) => (
                      <button
                        key={project.projectId}
                        type="button"
                        onClick={() => {
                          if (project.projectId !== selectedProjectId) {
                            setTypedAmounts(null);
                            setPickedPartIds([]);
                          }
                          setSelectedProjectId(project.projectId);
                          setShowProjectDropdown(false);
                          setProjectSearch("");
                          dropQuestions();
                        }}
                        className={`hover:bg-accent flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors ${
                          project.projectId === selectedProjectId
                            ? "bg-[var(--status-in-progress-bg)] text-[var(--status-in-progress-text)]"
                            : "text-foreground"
                        }`}
                      >
                        <div className="bg-muted h-7 w-7 shrink-0 overflow-hidden rounded">
                          {project.coverThumbnailUrl && imageUrls[project.coverThumbnailUrl] ? (
                            <img
                              src={imageUrls[project.coverThumbnailUrl]}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="text-muted-foreground flex h-full w-full items-center justify-center text-[9px]">
                              ?
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{project.chartName}</p>
                          <p className="text-muted-foreground text-[11px]">
                            {project.totalStitches > 0
                              ? `${calculateProgressPercent(project.stitchesCompleted, project.totalStitches)}% complete`
                              : "0% complete"}
                          </p>
                        </div>
                      </button>
                    ))}
                    {filteredProjects.length === 0 && (
                      <p
                        className="text-muted-foreground px-3 py-4 text-center text-sm"
                        role="status"
                      >
                        {projectsUnavailable
                          ? "Couldn't load your projects. Try refreshing the page."
                          : "No matching projects"}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="session-date"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wider uppercase"
            >
              Date
            </label>
            <DateInput
              id="session-date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={deviceCalendarDate()}
            />
            <p className="text-muted-foreground mt-1 text-sm">
              Defaults to today. Change to backfill older sessions.
            </p>
          </div>

          {hasParts ? (
            <PartAmountRows
              key={selectedProjectId}
              parts={projectParts}
              keptPartIds={[
                ...(editingThisProject ? editSession.parts.map((part) => part.partId) : []),
                ...pickedPartIds,
              ]}
              amounts={amounts}
              onChange={(next) => {
                setTypedAmounts(next);
                dropQuestions();
              }}
            />
          ) : (
            <div>
              <label
                htmlFor="session-stitch-count"
                className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wider uppercase"
              >
                Stitch Count
              </label>
              <Input
                id="session-stitch-count"
                type="number"
                min={1}
                value={stitchCount}
                onChange={(e) => {
                  setStitchCount(e.target.value);
                  setOverTotals([]);
                }}
                placeholder="e.g. 423"
              />
              <p className="text-muted-foreground mt-1 text-sm">
                Number of stitches completed this session
              </p>
            </div>
          )}

          <div>
            <span className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wider uppercase">
              Time Spent{" "}
              <span className="text-muted-foreground/70 tracking-normal normal-case">
                (optional)
              </span>
            </span>
            <div className="flex items-center gap-2">
              <Input
                aria-label="Hours"
                type="number"
                min={0}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="0"
                className="w-20 text-center"
              />
              <span className="text-muted-foreground text-xs">hrs</span>
              <Input
                aria-label="Minutes"
                type="number"
                min={0}
                max={59}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                placeholder="0"
                className="w-20 text-center"
              />
              <span className="text-muted-foreground text-xs">min</span>
            </div>
          </div>

          <div>
            <span className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wider uppercase">
              Progress Photo{" "}
              <span className="text-muted-foreground/70 tracking-normal normal-case">
                (optional)
              </span>
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            {photoPreview || photoKey ? (
              <div className="flex items-center gap-3">
                <div className="border-border h-12 w-12 overflow-hidden rounded-lg border">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Session photo preview"
                      className="h-full w-full object-cover"
                    />
                  ) : photoKey && imageUrls[photoKey] ? (
                    <img
                      src={imageUrls[photoKey]}
                      alt="Session photo"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="bg-muted flex h-full w-full items-center justify-center">
                      <Camera className="text-muted-foreground h-4 w-4" />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handlePhotoClick}
                  className="text-xs text-[var(--status-in-progress-text)] hover:underline"
                >
                  Replace photo
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handlePhotoClick}
                disabled={isUploading}
                className="border-border text-muted-foreground flex w-full items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm transition-colors hover:border-[var(--status-in-progress-dot)] hover:text-[var(--status-in-progress-text)]"
              >
                <Camera className="h-4 w-4" />
                {isUploading ? "Uploading..." : "Add progress photo"}
              </button>
            )}
          </div>

          {partAskedAt !== null && (
            <WhichPartQuestion
              stitches={forNoPart(amounts)}
              parts={projectParts}
              onPick={handlePickPart}
            />
          )}

          {overTotals.length > 0 && (
            <div
              role="alert"
              className="border-warning-border bg-warning-muted text-warning-muted-foreground rounded-lg border p-3 text-sm"
            >
              {overTotalText(overTotals)} {isEditing ? "Save" : "Log"} it anyway?
            </div>
          )}
        </div>

        <DialogFooter className="sm:justify-between">
          <div className="flex items-center">
            {isEditing && !showDeleteConfirm && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="text-destructive text-xs transition-colors hover:opacity-80"
              >
                Delete session
              </button>
            )}
            {isEditing && showDeleteConfirm && (
              <div className="flex items-center gap-2">
                <span className="text-destructive text-xs">Delete?</span>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleDelete}
                  disabled={isPending}
                  className="h-6 px-2 text-xs"
                >
                  Yes
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="h-6 px-2 text-xs"
                >
                  No
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {partAskedAt !== null ? (
              <>
                <Button variant="ghost" onClick={handleGoBack}>
                  Go Back
                </Button>
                <Button
                  ref={saveRef}
                  variant="outline"
                  onClick={handleNoPart}
                  disabled={isUploading}
                >
                  {isEditing ? "Save With No Part" : "Log With No Part"}
                </Button>
              </>
            ) : overTotals.length > 0 ? (
              <>
                <Button variant="ghost" onClick={() => setOverTotals([])} disabled={isPending}>
                  Go Back
                </Button>
                <Button
                  onClick={() => handleSave({ noPart: true, overTotal: true })}
                  disabled={isPending || isUploading}
                  autoFocus
                >
                  {isEditing ? "Save Anyway" : "Log Anyway"}
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
                  {isEditing ? "Discard Changes" : "Discard"}
                </Button>
                <Button
                  ref={saveRef}
                  onClick={() => handleSave()}
                  disabled={!isValid || isPending || isUploading}
                  className="disabled:opacity-40"
                >
                  {isUploading ? "Uploading..." : isEditing ? "Save Changes" : "Log Stitches"}
                </Button>
              </>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
