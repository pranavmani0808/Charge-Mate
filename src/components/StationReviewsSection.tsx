import React, { useState } from "react";
import { Star, MessageSquarePlus, CheckCircle2, AlertTriangle, X, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getStationReviews, addStationReview, type DriverReview } from "@/lib/community-reviews";
import { formatDistanceToNowStrict, parseISO } from "date-fns";

export function StationReviewsSection({
  stationId,
  stationName,
}: {
  stationId: string;
  stationName: string;
}) {
  const [reviews, setReviews] = useState<DriverReview[]>(() => getStationReviews(stationId));
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [author, setAuthor] = useState("");
  const [evModel, setEvModel] = useState("Tata Nexon.ev LR");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [chargerStatus, setChargerStatus] = useState<DriverReview["chargerStatus"]>("worked_great");
  const [highlightInput, setHighlightInput] = useState("");
  const [highlights, setHighlights] = useState<string[]>(["Clean Washroom", "Fast Charging"]);

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    const added = addStationReview({
      stationId,
      author: author.trim() || "Verified EV Driver",
      evModel,
      rating,
      comment: comment.trim(),
      chargerStatus,
      amenityHighlights: highlights,
    });

    setReviews([added, ...reviews]);
    setShowModal(false);
    setComment("");
  };

  const addHighlight = () => {
    if (highlightInput.trim() && !highlights.includes(highlightInput.trim())) {
      setHighlights([...highlights, highlightInput.trim()]);
      setHighlightInput("");
    }
  };

  const removeHighlight = (tag: string) => {
    setHighlights(highlights.filter((t) => t !== tag));
  };

  return (
    <section className="border-t border-border py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">Driver Reviews & Community Check-Ins</h2>
            {averageRating && (
              <span className="flex items-center gap-1 rounded bg-amber-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-amber-500">
                <Star className="size-3.5 fill-amber-500 text-amber-500" />
                {averageRating} / 5 ({reviews.length})
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Real driver check-ins, washroom conditions, and real charging speeds.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5"
          onClick={() => setShowModal(true)}
        >
          <MessageSquarePlus className="size-4 text-moss" />
          Add Driver Check-in
        </Button>
      </div>

      {/* Review List */}
      <div className="mt-5 space-y-3.5">
        {reviews.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            No driver check-ins yet. Be the first to share your charging experience at {stationName}!
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-lg border border-border bg-card p-4 text-sm transition-all shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">{rev.author}</span>
                  <span className="rounded bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                    {rev.evModel}
                  </span>
                  <span className="flex items-center gap-0.5 text-xs text-amber-500">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="size-3 fill-amber-500" />
                    ))}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    {rev.chargerStatus === "worked_great" ? (
                      <span className="inline-flex items-center gap-1 font-medium text-green-500">
                        <CheckCircle2 className="size-3" /> Worked smoothly
                      </span>
                    ) : rev.chargerStatus === "busy_queue" ? (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-500">
                        <AlertTriangle className="size-3" /> Minor queue
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                        Offline / Slow
                      </span>
                    )}
                  </span>
                  <span>·</span>
                  <span>{formatDistanceToNowStrict(parseISO(rev.timestamp))} ago</span>
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-foreground">{rev.comment}</p>

              {rev.amenityHighlights && rev.amenityHighlights.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {rev.amenityHighlights.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-sm bg-accent/60 px-2 py-0.5 text-[11px] font-medium text-moss"
                    >
                      ✓ {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Review Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-border bg-background p-6 shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-semibold text-foreground">Post Driver Check-In</h3>
                <p className="text-xs text-muted-foreground">{stationName}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowModal(false)}
                className="size-7"
              >
                <X className="size-4" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-foreground">Your Name</label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="e.g. Ramesh K."
                    className="mt-1 w-full rounded border border-border bg-input px-3 py-1.5 text-xs text-foreground focus:outline-moss"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground">Your EV Model</label>
                  <select
                    value={evModel}
                    onChange={(e) => setEvModel(e.target.value)}
                    className="mt-1 w-full rounded border border-border bg-input px-3 py-1.5 text-xs text-foreground focus:outline-moss"
                  >
                    <option value="Tata Nexon.ev LR">Tata Nexon.ev LR</option>
                    <option value="Tata Punch.ev LR">Tata Punch.ev LR</option>
                    <option value="Tata Curvv EV">Tata Curvv EV</option>
                    <option value="MG ZS EV">MG ZS EV</option>
                    <option value="MG Windsor EV">MG Windsor EV</option>
                    <option value="Mahindra XUV400">Mahindra XUV400</option>
                    <option value="Hyundai Ioniq 5">Hyundai Ioniq 5</option>
                    <option value="BYD Atto 3">BYD Atto 3</option>
                    <option value="Other EV">Other EV</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-foreground">Rating</label>
                  <div className="mt-1 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        type="button"
                        key={num}
                        onClick={() => setRating(num)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`size-4 ${
                            num <= rating
                              ? "fill-amber-500 text-amber-500"
                              : "text-muted-foreground/40"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-1 text-xs font-semibold">{rating}/5</span>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground">Charging Experience</label>
                  <select
                    value={chargerStatus}
                    onChange={(e) => setChargerStatus(e.target.value as any)}
                    className="mt-1 w-full rounded border border-border bg-input px-3 py-1.5 text-xs text-foreground focus:outline-moss"
                  >
                    <option value="worked_great">Worked smoothly (Fast)</option>
                    <option value="busy_queue">Busy / Minor wait time</option>
                    <option value="slow_charging">Dispenser derated / Slow</option>
                    <option value="offline">Gun had error / Offline</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-foreground">
                  Review / Driver Notes <span className="text-destructive">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share actual charge speed (kW), food court quality, washroom cleanliness, security..."
                  className="mt-1 w-full rounded border border-border bg-input p-2.5 text-xs text-foreground focus:outline-moss"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground">Amenity Highlights</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {highlights.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded bg-moss/20 px-2 py-0.5 text-[11px] font-medium text-moss"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeHighlight(tag)}
                        className="hover:text-destructive"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={highlightInput}
                    onChange={(e) => setHighlightInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addHighlight();
                      }
                    }}
                    placeholder="Add tag (e.g. 24/7 Security, Chai Stall)..."
                    className="flex-1 rounded border border-border bg-input px-2.5 py-1 text-xs text-foreground focus:outline-moss"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={addHighlight}
                  >
                    Add Tag
                  </Button>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="lime" size="sm">
                  Publish Check-In
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
