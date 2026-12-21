import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { BoardSlot, PortfolioBoard } from "@/types/boards";

interface ProjectBoardsSectionProps {
  boards: PortfolioBoard[];
}

function SlotTile({
  slot,
  onSelect,
  className = "",
}: {
  slot: BoardSlot;
  onSelect: (slot: BoardSlot) => void;
  className?: string;
}) {
  const isLight = slot.theme === "light";

  return (
    <button
      type="button"
      onClick={() => onSelect(slot)}
      className={`group relative block overflow-hidden w-full h-full min-h-0 min-w-0 focus-visible:z-10 ${
        isLight ? "bg-[#F7F7F5] text-[#0D0D0E]" : "bg-[#0B0B0C] text-[#F2F2F0]"
      } ${className}`}
      aria-label={slot.caption || slot.alt || "Preview artwork"}
    >
      {slot.url ? (
        <img
          src={slot.url}
          alt={slot.alt}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center p-4 select-none">
          <span
            className={`font-display text-lg sm:text-2xl font-extrabold tracking-tight ${
              isLight ? "text-[#141416]" : "text-[#F0F0EE]"
            }`}
          >
            {slot.label || "SLOT"}
          </span>
          <span
            className={`mt-1 text-[9px] uppercase tracking-[0.2em] ${
              isLight ? "text-black/35" : "text-white/25"
            }`}
          >
            Showcase
          </span>
        </div>
      )}
    </button>
  );
}

export function ProjectBoardsSection({ boards }: ProjectBoardsSectionProps) {
  const [selectedSlot, setSelectedSlot] = useState<{
    boardTitle: string;
    slot: BoardSlot;
  } | null>(null);

  useEffect(() => {
    if (!selectedSlot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedSlot(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedSlot]);

  return (
    <section id="projects" className="py-10 sm:py-16 px-5 sm:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-5xl space-y-20 sm:space-y-28">
        {boards.map((board) => {
          const isWhiteFrame = board.frameColor === "white";

          return (
            <div key={board.id} id={board.id} className="relative scroll-mt-24">
              {/* Board Title */}
              <h2 className="font-display text-4xl sm:text-6xl font-medium tracking-tight text-ink mb-6 sm:mb-8">
                {board.title}
              </h2>

              {/* Framed Board Container */}
              <div
                className={`shadow-board p-2 sm:p-2.5 ${
                  isWhiteFrame
                    ? "bg-white"
                    : "bg-[#050506] border border-white/80"
                }`}
              >
                {board.layout === "brand-identity" ? (
                  /* Exact 4-column, 8-slot Brand Identity wireframe layout */
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1.45fr] gap-2 overflow-hidden lg:aspect-[16/9]">
                    {/* Column 1: Wide top (1fr) + Large bottom (2fr) */}
                    <div className="grid grid-rows-[1fr_2fr] gap-2 min-h-[360px] lg:min-h-0 min-w-0 h-full">
                      {board.slots.slice(0, 2).map((slot) => (
                        <div
                          key={slot.id}
                          className="relative w-full h-full min-h-0 min-w-0 overflow-hidden"
                        >
                          <SlotTile
                            slot={slot}
                            onSelect={(s) =>
                              setSelectedSlot({ boardTitle: board.title, slot: s })
                            }
                          />
                        </div>
                      ))}
                    </div>

                    {/* Column 2: Tall top (1.35fr) + Shorter bottom (1fr) */}
                    <div className="grid grid-rows-[1.35fr_1fr] gap-2 min-h-[360px] lg:min-h-0 min-w-0 h-full">
                      {board.slots.slice(2, 4).map((slot) => (
                        <div
                          key={slot.id}
                          className="relative w-full h-full min-h-0 min-w-0 overflow-hidden"
                        >
                          <SlotTile
                            slot={slot}
                            onSelect={(s) =>
                              setSelectedSlot({ boardTitle: board.title, slot: s })
                            }
                          />
                        </div>
                      ))}
                    </div>

                    {/* Column 3: Tall top (1.35fr) + Shorter bottom (1fr) */}
                    <div className="grid grid-rows-[1.35fr_1fr] gap-2 min-h-[360px] lg:min-h-0 min-w-0 h-full">
                      {board.slots.slice(4, 6).map((slot) => (
                        <div
                          key={slot.id}
                          className="relative w-full h-full min-h-0 min-w-0 overflow-hidden"
                        >
                          <SlotTile
                            slot={slot}
                            onSelect={(s) =>
                              setSelectedSlot({ boardTitle: board.title, slot: s })
                            }
                          />
                        </div>
                      ))}
                    </div>

                    {/* Column 4: Wide top (1fr) + Large bottom (2fr) */}
                    <div className="grid grid-rows-[1fr_2fr] gap-2 min-h-[360px] lg:min-h-0 min-w-0 h-full">
                      {board.slots.slice(6, 8).map((slot) => (
                        <div
                          key={slot.id}
                          className="relative w-full h-full min-h-0 min-w-0 overflow-hidden"
                        >
                          <SlotTile
                            slot={slot}
                            onSelect={(s) =>
                              setSelectedSlot({ boardTitle: board.title, slot: s })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : board.layout === "brand-flyer" ? (
                  /* Exact 5-column, 10-slot Brand Flyer wireframe layout */
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 overflow-hidden lg:aspect-[16/8.2]">
                    {[
                      { slice: [0, 2], rows: "grid-rows-[1fr_1.75fr]" },
                      { slice: [2, 4], rows: "grid-rows-[1.18fr_1fr]" },
                      { slice: [4, 6], rows: "grid-rows-[1.18fr_1fr]" },
                      { slice: [6, 8], rows: "grid-rows-[1.18fr_1fr]" },
                      { slice: [8, 10], rows: "grid-rows-[1fr_1.75fr]" },
                    ].map((col, colIdx) => (
                      <div
                        key={colIdx}
                        className={`grid ${col.rows} gap-2 min-h-[340px] lg:min-h-0 min-w-0 h-full`}
                      >
                        {board.slots.slice(col.slice[0], col.slice[1]).map((slot) => (
                          <div
                            key={slot.id}
                            className="relative w-full h-full min-h-0 min-w-0 overflow-hidden"
                          >
                            <SlotTile
                              slot={slot}
                              onSelect={(s) =>
                                setSelectedSlot({ boardTitle: board.title, slot: s })
                              }
                            />
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  /* Full-width 3x3 square presentation grid (comfortable wide aspect on desktop) */
                  <div
                    className={`grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2 overflow-hidden ${
                      isWhiteFrame ? "bg-white" : "bg-[#050506]"
                    }`}
                  >
                    {board.slots.slice(0, 9).map((slot) => (
                      <div
                        key={slot.id}
                        className="relative aspect-square lg:aspect-[4/3] w-full min-h-0 min-w-0 overflow-hidden"
                      >
                        <SlotTile
                          slot={slot}
                          onSelect={(s) =>
                            setSelectedSlot({ boardTitle: board.title, slot: s })
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Reference left-bar caption below board */}
              <div className="mt-8 flex items-start gap-3">
                <span
                  className="mt-0.5 inline-block h-8 w-[3px] bg-white/85 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-ink-dim">
                    {board.metaLabel}
                  </p>
                  <p className="mt-0.5 text-sm sm:text-base font-medium text-ink">
                    {board.metaValue}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Simple Lightbox Preview */}
      {selectedSlot && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-5 backdrop-blur-sm"
          onClick={() => setSelectedSlot(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-canvas-card border border-canvas-border rounded-lg p-3 sm:p-4 shadow-board"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedSlot(null)}
              aria-label="Close preview"
              className="absolute right-3 top-3 z-10 rounded-full bg-black/80 p-2 text-white hover:bg-white hover:text-black transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="aspect-square sm:aspect-[4/3] w-full overflow-hidden bg-black flex items-center justify-center">
              {selectedSlot.slot.url ? (
                <img
                  src={selectedSlot.slot.url}
                  alt={selectedSlot.slot.alt}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="text-center p-8">
                  <p className="font-display text-3xl font-bold text-white">
                    {selectedSlot.slot.label}
                  </p>
                  <p className="mt-2 text-sm text-ink-dim">
                    Artwork preview coming soon.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-ink-soft px-1">
              <span>{selectedSlot.boardTitle}</span>
              <span>{selectedSlot.slot.caption || selectedSlot.slot.alt}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
