import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  MessageSquarePlus,
  Star,
  TriangleAlert,
  X,
} from "lucide-react";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useUserSettings } from "@/lib/UserSettingsProvider";
import {
  EXPERIENCES,
  PROBLEMS,
  addCheckin,
  isProblem,
  refreshCheckins,
  statusLabel,
  summarise,
  useStationCheckins,
  type CheckinStatus,
  type CheckinSummary,
  type RiderCheckin,
} from "@/lib/rider-checkins";

const SUGGESTED_TAGS = ["Clean washroom", "Food nearby", "Shaded parking", "Security on site"];

type Form = "checkin" | "problem";

export function StationReviewsSection({
  stationId,
  stationName,
}: {
  stationId: string;
  stationName: string;
}) {
  const checkins = useStationCheckins(stationId);
  const [form, setForm] = useState<Form | null>(null);
  const summary = summarise(checkins);
  const rated = checkins.filter((c) => c.rating !== null);
  const average = rated.length
    ? (rated.reduce((sum, c) => sum + c.rating!, 0) / rated.length).toFixed(1)
    : null;

  useEffect(() => {
    void refreshCheckins(stationId);
  }, [stationId]);

  return (
    <section className="border-t border-border py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">Rider check-ins</h2>
            {average && (
              <span className="flex items-center gap-1 rounded bg-amber-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-amber-500">
                <Star className="size-3.5 fill-amber-500 text-amber-500" />
                {average} / 5 ({rated.length})
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Reported by riders, not by the charging network.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="lime" onClick={() => setForm("checkin")}>
            <MessageSquarePlus />
            Check in
          </Button>
          <Button size="sm" variant="outline" onClick={() => setForm("problem")}>
            <TriangleAlert />
            Report a problem
          </Button>
        </div>
      </div>

      {summary && <SummaryBanner summary={summary} />}

      <div className="mt-5 space-y-3.5">
        {checkins.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            No check-ins yet. Charged here? Tell other riders how it went.
          </div>
        ) : (
          checkins.map((c) => <CheckinRow key={c.id} checkin={c} />)
        )}
      </div>

      <Dialog open={form !== null} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {form && (
            <CheckinForm
              form={form}
              stationId={stationId}
              stationName={stationName}
              onDone={() => setForm(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

const ago = (iso: string) => `${formatDistanceToNowStrict(parseISO(iso))} ago`;

function SummaryBanner({ summary }: { summary: CheckinSummary }) {
  const problem = summary.state === "problem";
  return (
    <p
      role="status"
      className={`mt-4 flex items-start gap-2 border-l-2 bg-muted p-3 text-sm ${problem ? "border-warn" : "border-moss"}`}
    >
      {problem ? (
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" />
      ) : (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-moss" />
      )}
      <span>
        {problem
          ? `${summary.reports} ${summary.reports === 1 ? "report" : "reports"} of trouble since the last successful charge. Latest: ${statusLabel(summary.latest.chargerStatus).toLowerCase()}, ${ago(summary.latest.timestamp)}.`
          : `A rider last charged here ${ago(summary.latest.timestamp)}.`}
      </span>
    </p>
  );
}

function CheckinRow({ checkin: c }: { checkin: RiderCheckin }) {
  const good = c.chargerStatus === "worked_great";
  return (
    <div className="rounded-lg border border-border bg-card p-4 text-sm shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${good ? "text-green-500" : isProblem(c.chargerStatus) ? "text-destructive" : "text-amber-500"}`}
        >
          {good ? <CheckCircle2 className="size-3.5" /> : <AlertTriangle className="size-3.5" />}
          {statusLabel(c.chargerStatus)}
        </span>
        <span className="text-xs text-muted-foreground">{ago(c.timestamp)}</span>
      </div>
      {c.comment && <p className="mt-2.5 text-xs leading-relaxed text-foreground">{c.comment}</p>}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground">{c.author || "EV rider"}</span>
        {c.evModel && <span className="rounded bg-muted px-2 py-0.5">{c.evModel}</span>}
        {c.rating !== null && (
          <span
            className="flex items-center gap-0.5 text-amber-500"
            aria-label={`${c.rating} out of 5`}
          >
            {Array.from({ length: c.rating }, (_, i) => (
              <Star key={i} className="size-3 fill-amber-500" />
            ))}
          </span>
        )}
        {c.amenityHighlights.map((tag) => (
          <span key={tag} className="rounded-sm bg-accent/60 px-2 py-0.5 font-medium text-moss">
            {tag}
          </span>
        ))}
        {c.mine && !c.shared && <span>Only on this device</span>}
      </div>
    </div>
  );
}

function CheckinForm({
  form,
  stationId,
  stationName,
  onDone,
}: {
  form: Form;
  stationId: string;
  stationName: string;
  onDone: () => void;
}) {
  const { settings } = useUserSettings();
  const options = form === "checkin" ? EXPERIENCES : PROBLEMS;
  const [status, setStatus] = useState<CheckinStatus | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [author, setAuthor] = useState("");
  const [evModel, setEvModel] = useState(
    `${settings.vehicleMake} ${settings.vehicleModelName}`.trim(),
  );
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleTag = (tag: string) =>
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag].slice(0, 6),
    );
  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !tags.includes(tag)) toggleTag(tag);
    setTagInput("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!status) return;
    setSaving(true);
    const result = await addCheckin({
      stationId,
      chargerStatus: status,
      rating: form === "checkin" ? rating : null,
      comment,
      author,
      evModel,
      amenityHighlights: form === "checkin" ? tags : [],
    });
    setSaving(false);
    if (result === "failed") {
      toast.error("Could not save this. Your browser is blocking storage.");
      return;
    }
    const saved = form === "checkin" ? "Check-in saved" : "Problem reported";
    toast.success(
      result === "shared" ? `${saved} and shared with riders` : `${saved} on this device only`,
    );
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle>{form === "checkin" ? "Check in" : "Report a problem"}</DialogTitle>
        <DialogDescription>{stationName}</DialogDescription>
      </DialogHeader>

      <fieldset>
        <legend className="text-xs font-medium">
          {form === "checkin" ? "How did it go?" : "What went wrong?"}
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {options.map((o) => (
            <label
              key={o.id}
              className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm ${status === o.id ? "border-moss bg-accent" : "border-border"}`}
            >
              <input
                type="radio"
                name="status"
                required
                className="accent-moss"
                checked={status === o.id}
                onChange={() => setStatus(o.id)}
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      {form === "checkin" && (
        <div>
          <p className="text-xs font-medium">Rating (optional)</p>
          <div className="mt-1 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                aria-label={`${n} out of 5`}
                aria-pressed={rating === n}
                onClick={() => setRating(rating === n ? null : n)}
                className="p-1"
              >
                <Star
                  className={`size-5 ${n <= (rating ?? 0) ? "fill-amber-500 text-amber-500" : "text-muted-foreground/40"}`}
                />
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="block text-xs font-medium">
        Notes (optional)
        <Textarea
          className="mt-1.5"
          rows={3}
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={
            form === "checkin" ? "Charging speed, wait, payment" : "Which gun, what the screen said"
          }
        />
      </label>

      {form === "checkin" && (
        <div>
          <p className="text-xs font-medium">Good to know (optional)</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[...new Set([...SUGGESTED_TAGS, ...tags])].map((tag) => (
              <button
                type="button"
                key={tag}
                aria-pressed={tags.includes(tag)}
                onClick={() => toggleTag(tag)}
                className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[11px] font-medium ${tags.includes(tag) ? "border-moss bg-accent text-moss" : "border-border text-muted-foreground"}`}
              >
                {tag}
                {tags.includes(tag) && <X className="size-3" />}
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              aria-label="Add your own"
              className="field-input h-9"
              maxLength={30}
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="Add your own"
            />
            <Button type="button" variant="outline" onClick={addTag}>
              Add
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium">
          Your name (optional)
          <input
            className="field-input mt-1.5"
            maxLength={40}
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
        </label>
        <label className="block text-xs font-medium">
          Your EV (optional)
          <input
            className="field-input mt-1.5"
            maxLength={60}
            value={evModel}
            onChange={(e) => setEvModel(e.target.value)}
          />
        </label>
      </div>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" variant="lime" disabled={saving}>
          {saving ? "Saving" : form === "checkin" ? "Post check-in" : "Send report"}
        </Button>
      </div>
    </form>
  );
}
