import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Database,
  Inbox,
  LogOut,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { AdminLogin } from "@/components/AdminLogin";
import {
  ApiError,
  clearAuthToken,
  createBoardApi,
  deleteBoardApi,
  deleteSlotImageApi,
  fetchBackendHealth,
  fetchBoards,
  fetchEnquiriesApi,
  fetchProfile,
  getAuthToken,
  logoutAdmin,
  updateBoardApi,
  updateProfileApi,
  updateSlotMetaApi,
  uploadHeroImageApi,
  uploadPortraitApi,
  uploadSlotImageApi,
  verifyAdminSession,
} from "@/lib/api";
import type {
  BoardSlot,
  EnquiryItem,
  PortfolioBoard,
  SiteProfile,
} from "@/types/boards";

export default function AdminPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState<string | null>(null);
  const [dbType, setDbType] = useState<string>("unknown");

  const [tab, setTab] = useState<"boards" | "enquiries">("boards");
  const [boards, setBoards] = useState<PortfolioBoard[]>([]);
  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingSlotId, setUploadingSlotId] = useState<string | null>(null);

  const flash = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const handleAuthError = useCallback((err: unknown) => {
    if (err instanceof ApiError && err.status === 401) {
      clearAuthToken();
      setUsername(null);
      return;
    }
    if (err instanceof ApiError) {
      setErrorMsg(err.message);
    } else {
      setErrorMsg("Backend request failed. Check that FastAPI is running.");
    }
  }, []);

  const loadAllData = useCallback(async () => {
    try {
      const [apiBoards, apiProfile, apiEnquiries, health] = await Promise.all([
        fetchBoards(),
        fetchProfile(),
        fetchEnquiriesApi(),
        fetchBackendHealth(),
      ]);
      setBoards(apiBoards);
      setProfile(apiProfile);
      setEnquiries(apiEnquiries);
      setDbType(health.database);
      setActiveBoardId((prev) =>
        apiBoards.some((b) => b.id === prev) ? prev : apiBoards[0]?.id || ""
      );
    } catch (err) {
      handleAuthError(err);
    }
  }, [handleAuthError]);

  const checkServerSession = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUsername(null);
      setCheckingAuth(false);
      return;
    }
    try {
      const me = await verifyAdminSession();
      setUsername(me.username);
      await loadAllData();
    } catch {
      clearAuthToken();
      setUsername(null);
      setBoards([]);
      setProfile(null);
      setEnquiries([]);
    } finally {
      setCheckingAuth(false);
    }
  }, [loadAllData]);

  useEffect(() => {
    void checkServerSession();

    // Re-validate session server-side on browser back/forward cache restore or tab focus
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setCheckingAuth(true);
        void checkServerSession();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible" && getAuthToken()) {
        verifyAdminSession().catch(() => {
          clearAuthToken();
          setUsername(null);
          setBoards([]);
          setProfile(null);
          setEnquiries([]);
        });
      }
    };

    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [checkServerSession]);

  const handleLoginSuccess = async (user: string) => {
    setUsername(user);
    await loadAllData();
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setUsername(null);
    setBoards([]);
    setProfile(null);
    setEnquiries([]);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-ink-soft">
        Verifying session...
      </div>
    );
  }

  if (!username) {
    return <AdminLogin onSuccess={handleLoginSuccess} />;
  }

  const activeBoard = boards.find((b) => b.id === activeBoardId) || boards[0];

  const handleUploadSlotImage = async (slotId: string, file: File) => {
    if (!activeBoard) return;
    try {
      setUploadingSlotId(slotId);
      const updatedSlot = await uploadSlotImageApi(activeBoard.id, slotId, file);
      setBoards((prev) =>
        prev.map((b) =>
          b.id !== activeBoard.id
            ? b
            : {
                ...b,
                slots: b.slots.map((s) => (s.id === slotId ? updatedSlot : s)),
              }
        )
      );
      flash("Image saved to database!");
    } catch (err) {
      handleAuthError(err);
    } finally {
      setUploadingSlotId(null);
    }
  };

  const handleRemoveSlotImage = async (slotId: string) => {
    if (!activeBoard) return;
    try {
      const updatedSlot = await deleteSlotImageApi(activeBoard.id, slotId);
      setBoards((prev) =>
        prev.map((b) =>
          b.id !== activeBoard.id
            ? b
            : {
                ...b,
                slots: b.slots.map((s) => (s.id === slotId ? updatedSlot : s)),
              }
        )
      );
      flash("Image removed from slot.");
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleSaveSlotMeta = async (slotId: string, patch: Partial<BoardSlot>) => {
    if (!activeBoard) return;
    setBoards((prev) =>
      prev.map((b) =>
        b.id !== activeBoard.id
          ? b
          : {
              ...b,
              slots: b.slots.map((s) => (s.id === slotId ? { ...s, ...patch } : s)),
            }
      )
    );
    try {
      await updateSlotMetaApi(activeBoard.id, slotId, patch);
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleSaveBoardMeta = async (patch: Partial<PortfolioBoard>) => {
    if (!activeBoard) return;
    setBoards((prev) =>
      prev.map((b) => (b.id === activeBoard.id ? { ...b, ...patch } : b))
    );
    try {
      await updateBoardApi(activeBoard.id, patch);
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleAddBoard = async () => {
    try {
      const created = await createBoardApi({
        title: "New Project Board",
        category: "Projects",
        metaLabel: "CATEGORY",
        metaValue: "Custom Upload",
        layout: "grid-3x3",
        frameColor: "white",
      });
      setBoards((prev) => [...prev, created]);
      setActiveBoardId(created.id);
      flash("New board created in database.");
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleDeleteBoard = async (id: string) => {
    if (boards.length <= 1) {
      setErrorMsg("Keep at least one board.");
      return;
    }
    try {
      await deleteBoardApi(id);
      const next = boards.filter((b) => b.id !== id);
      setBoards(next);
      setActiveBoardId(next[0]?.id || "");
      flash("Board deleted.");
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleProfileSave = async (patch: Partial<SiteProfile>) => {
    if (!profile) return;
    setProfile({ ...profile, ...patch });
    try {
      await updateProfileApi(patch);
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handlePortraitUpload = async (file: File) => {
    try {
      const updated = await uploadPortraitApi(file);
      setProfile(updated);
      flash("Portrait uploaded to database!");
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleHeroImageUpload = async (file: File) => {
    try {
      const updated = await uploadHeroImageApi(file);
      setProfile(updated);
      flash("Hero cover image updated!");
    } catch (err) {
      handleAuthError(err);
    }
  };

  return (
    <div className="min-h-screen px-5 sm:px-8 py-10">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-canvas-border pb-6">
          <div>
            <div className="flex items-center gap-3 text-xs uppercase tracking-[0.16em]">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-ink-soft hover:text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Portfolio
              </Link>
              <span className="text-ink-dim">•</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <Database className="h-3.5 w-3.5" />
                {dbType.toUpperCase()}
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-white">
              Admin Panel
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              Signed in as <strong className="text-white">{username}</strong>{" "}
              (JWT protected) — every image slot uploads separately to the
              backend database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {notice && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-950/40 px-3 py-1.5 text-xs text-emerald-300">
                <Check className="h-3.5 w-3.5" />
                {notice}
              </span>
            )}
            {errorMsg && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-950/40 px-3 py-1.5 text-xs text-red-300">
                {errorMsg}
              </span>
            )}

            <button
              type="button"
              onClick={() => setTab(tab === "boards" ? "enquiries" : "boards")}
              className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border bg-canvas-card px-4 py-2 text-xs text-ink-soft hover:text-white hover:border-white/30 transition-colors"
            >
              <Inbox className="h-3.5 w-3.5" />
              {tab === "boards"
                ? `Enquiries (${enquiries.length})`
                : "Back to Boards"}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-900/60 bg-red-950/30 px-4 py-2 text-xs text-red-300 hover:bg-red-950/70 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>

        {tab === "enquiries" ? (
          <div className="mt-8 rounded-lg border border-canvas-border bg-canvas-card/90 p-6">
            <h2 className="font-display text-xl font-semibold text-white mb-4">
              Contact Enquiries ({enquiries.length})
            </h2>
            {enquiries.length === 0 ? (
              <p className="text-sm text-ink-dim">No enquiries yet.</p>
            ) : (
              <div className="space-y-4">
                {enquiries.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-canvas-border bg-canvas-soft p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white text-sm">
                        {item.name} —{" "}
                        <a
                          href={`mailto:${item.email}`}
                          className="text-amber-warm underline underline-offset-2"
                        >
                          {item.email}
                        </a>
                      </span>
                      <span className="text-ink-dim">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-ink-soft">
                      {item.projectType && (
                        <span className="rounded border border-canvas-border px-2 py-0.5">
                          {item.projectType}
                        </span>
                      )}
                      {item.budgetRange && (
                        <span className="rounded border border-canvas-border px-2 py-0.5">
                          {item.budgetRange}
                        </span>
                      )}
                    </div>
                    <p className="mt-3 text-sm text-ink-soft whitespace-pre-wrap">
                      {item.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Sidebar */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="rounded-lg border border-canvas-border bg-canvas-card/90 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xs uppercase tracking-[0.16em] text-ink-soft font-semibold">
                    Project Boards
                  </h2>
                  <button
                    type="button"
                    onClick={handleAddBoard}
                    className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[11px] font-semibold text-black hover:bg-ink transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    Add Board
                  </button>
                </div>

                <div className="space-y-2">
                  {boards.map((board) => {
                    const active = activeBoard?.id === board.id;
                    const uploadedCount = board.slots.filter((s) => !!s.url).length;
                    return (
                      <button
                        key={board.id}
                        type="button"
                        onClick={() => setActiveBoardId(board.id)}
                        className={`w-full flex items-center justify-between rounded-md border px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? "nav-pill-active text-white"
                            : "border-canvas-border bg-canvas-soft text-ink-soft hover:text-white hover:border-white/25"
                        }`}
                      >
                        <div>
                          <p className="text-sm font-medium leading-tight">
                            {board.title}
                          </p>
                          <p className="text-[11px] text-ink-dim mt-0.5">
                            {board.metaValue}
                          </p>
                        </div>
                        <span className="text-[11px] tabular-nums text-amber-warm">
                          {uploadedCount}/{board.slots.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {profile && (
                <div className="rounded-lg border border-canvas-border bg-canvas-card/90 p-5 space-y-4">
                  <h2 className="text-xs uppercase tracking-[0.16em] text-ink-soft font-semibold">
                    Contact & Media
                  </h2>

                  <div className="flex items-center gap-4">
                    <div className="h-20 w-16 border border-white/50 bg-canvas-soft overflow-hidden shrink-0 flex items-center justify-center">
                      {profile.portraitUrl ? (
                        <img
                          src={profile.portraitUrl}
                          alt={profile.name}
                          className="h-full w-full object-cover grayscale"
                        />
                      ) : activeBoard.layout === "brand-flyer" ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2.5">
                        {[
                          { indices: [0, 1], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top L · Square", "Bot L · Tall"] },
                          { indices: [2, 3], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C1 · Tall", "Bot C1 · Box"] },
                          { indices: [4, 5], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C2 · Tall", "Bot C2 · Box"] },
                          { indices: [6, 7], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C3 · Tall", "Bot C3 · Box"] },
                          { indices: [8, 9], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top R · Square", "Bot R · Tall"] },
                        ].map((col, colIdx) => (
                          <div key={colIdx} className={`grid ${col.rows} gap-2.5`}>
                            {col.indices.map((slotIdx, rowIdx) => {
                              const slot = activeBoard.slots[slotIdx];
                              if (!slot) return null;
                              return (
                                <div
                                  key={slot.id}
                                  className="rounded-md border border-canvas-border bg-canvas-soft p-2 flex flex-col gap-2 min-h-0"
                                >
                                  <div className="flex items-center justify-between text-[10px] text-ink-dim shrink-0">
                                    <span className="font-semibold text-ink">
                                      #{slotIdx + 1} · {col.labels[rowIdx]}
                                    </span>
                                    <select
                                      value={slot.theme || "dark"}
                                      onChange={(e) =>
                                        void handleSaveSlotMeta(slot.id, {
                                          theme: e.target.value as "dark" | "light",
                                        })
                                      }
                                      aria-label={`Slot ${slotIdx + 1} background`}
                                      className="rounded border border-canvas-border bg-canvas-card px-1 py-0.5 text-[10px] text-ink-soft"
                                    >
                                      <option value="dark">Dark</option>
                                      <option value="light">Light</option>
                                    </select>
                                  </div>

                                  <div
                                    className={`relative flex-1 min-h-[100px] w-full overflow-hidden rounded border border-canvas-border flex items-center justify-center ${
                                      slot.theme === "light" ? "bg-[#F5F5F3]" : "bg-[#0B0B0C]"
                                    }`}
                                  >
                                    {slot.url ? (
                                      <img
                                        src={slot.url}
                                        alt={slot.alt}
                                        className="absolute inset-0 h-full w-full object-cover"
                                      />
                                    ) : (
                                      <span
                                        className={`text-xs font-display font-bold ${
                                          slot.theme === "light"
                                            ? "text-black/40"
                                            : "text-white/30"
                                        }`}
                                      >
                                        {slot.label || `Slot ${slotIdx + 1}`}
                                      </span>
                                    )}
                                  </div>

                                  <input
                                    type="text"
                                    placeholder="Caption / Title"
                                    value={slot.caption || ""}
                                    onChange={(e) =>
                                      void handleSaveSlotMeta(slot.id, {
                                        caption: e.target.value,
                                        alt: e.target.value || `Slot ${slotIdx + 1}`,
                                      })
                                    }
                                    className="w-full rounded border border-canvas-border bg-canvas-card px-2 py-1 text-[11px] text-ink placeholder:text-ink-dim focus:border-amber-warm focus:outline-none shrink-0"
                                  />

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1 rounded bg-white px-2 py-1.5 text-[11px] font-semibold text-black hover:bg-ink transition-colors">
                                      <Upload className="h-3 w-3" />
                                      {uploadingSlotId === slot.id
                                        ? "Uploading..."
                                        : slot.url
                                        ? "Replace"
                                        : "Upload"}
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) void handleUploadSlotImage(slot.id, file);
                                          e.target.value = "";
                                        }}
                                      />
                                    </label>

                                    {slot.url && (
                                      <button
                                        type="button"
                                        onClick={() => void handleRemoveSlotImage(slot.id)}
                                        aria-label={`Remove image from slot ${slotIdx + 1}`}
                                        className="rounded border border-canvas-border p-1.5 text-ink-dim hover:text-red-400 hover:border-red-900/60 transition-colors"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ) : (
                        <span className="text-xs text-ink-dim">MS</span>
                      )}
                    </div>

                    <label className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-xs text-ink hover:border-white/40 transition-colors">
                      <Upload className="h-3.5 w-3.5" />
                      Upload Portrait
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handlePortraitUpload(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-4 pt-2 border-t border-canvas-border">
                    <div className="h-16 w-16 border border-white/40 bg-canvas-soft overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={profile.heroImageUrl || "/images/hero-folder-hand.png"}
                        alt="Hero folder cover"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-xs text-ink hover:border-white/40 transition-colors">
                      <Upload className="h-3.5 w-3.5" />
                      Replace Hero Image
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleHeroImageUpload(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-ink-dim mb-1">Display Name</label>
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) => void handleProfileSave({ name: e.target.value })}
                        className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink focus:border-amber-warm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-ink-dim mb-1">Roles Line</label>
                      <input
                        type="text"
                        value={profile.roles}
                        onChange={(e) => void handleProfileSave({ roles: e.target.value })}
                        className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink focus:border-amber-warm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-ink-dim mb-1">Email</label>
                      <input
                        type="email"
                        value={profile.email}
                        onChange={(e) => void handleProfileSave({ email: e.target.value })}
                        className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink focus:border-amber-warm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-ink-dim mb-1">WhatsApp</label>
                      <input
                        type="text"
                        value={profile.whatsapp}
                        onChange={(e) => void handleProfileSave({ whatsapp: e.target.value })}
                        className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink focus:border-amber-warm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-ink-dim mb-1">Instagram</label>
                      <input
                        type="text"
                        value={profile.instagram}
                        onChange={(e) => void handleProfileSave({ instagram: e.target.value })}
                        className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink focus:border-amber-warm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-ink-dim mb-1">LinkedIn URL</label>
                      <input
                        type="text"
                        value={profile.linkedin || ""}
                        onChange={(e) => void handleProfileSave({ linkedin: e.target.value })}
                        className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink focus:border-amber-warm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-ink-dim mb-1">Behance</label>
                      <input
                        type="text"
                        value={profile.behance}
                        onChange={(e) => void handleProfileSave({ behance: e.target.value })}
                        className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink focus:border-amber-warm focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </aside>

            {/* Right: Active Board Editor */}
            <main className="lg:col-span-8 space-y-6">
              {activeBoard && (
                <>
                  <div className="rounded-lg border border-canvas-border bg-canvas-card/90 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-lg font-display font-semibold text-white">
                        Editing: {activeBoard.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => void handleDeleteBoard(activeBoard.id)}
                        className="inline-flex items-center gap-1.5 rounded border border-red-900/60 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-950/50 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Board
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="block text-ink-dim mb-1">Board Title</label>
                        <input
                          type="text"
                          value={activeBoard.title}
                          onChange={(e) =>
                            void handleSaveBoardMeta({ title: e.target.value })
                          }
                          className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-ink-dim mb-1">Caption Label</label>
                        <input
                          type="text"
                          value={activeBoard.metaLabel}
                          onChange={(e) =>
                            void handleSaveBoardMeta({ metaLabel: e.target.value })
                          }
                          className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-ink-dim mb-1">Caption Value</label>
                        <input
                          type="text"
                          value={activeBoard.metaValue}
                          onChange={(e) =>
                            void handleSaveBoardMeta({ metaValue: e.target.value })
                          }
                          className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-ink-dim mb-1">Frame Border</label>
                        <select
                          value={activeBoard.frameColor}
                          onChange={(e) =>
                            void handleSaveBoardMeta({
                              frameColor: e.target.value as "white" | "black",
                            })
                          }
                          className="w-full rounded border border-canvas-border bg-canvas-soft px-3 py-2 text-ink"
                        >
                          <option value="white">White Frame</option>
                          <option value="black">Black Frame</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Separate Image Slot Uploaders */}
                  <div className="rounded-lg border border-canvas-border bg-canvas-card/90 p-5">
                    <div className="mb-4">
                      <h3 className="text-xs uppercase tracking-[0.16em] text-ink-soft font-semibold">
                        Individual Image Slots (
                        {activeBoard.layout === "brand-identity"
                          ? 8
                          : activeBoard.layout === "brand-flyer"
                          ? 10
                          : activeBoard.slots.length}
                        )
                      </h3>
                      <p className="text-xs text-ink-dim mt-1">
                        {activeBoard.layout === "brand-identity"
                          ? "Slots match the exact Brand Identity collage proportions — upload each box separately."
                          : activeBoard.layout === "brand-flyer"
                          ? "Slots match the exact 5-column Brand Flyer collage proportions — upload each box separately."
                          : "Each image uploads independently to the backend database."}
                      </p>
                    </div>

                    {activeBoard.layout === "brand-identity" ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.45fr_1fr_1fr_1.45fr] gap-3">
                        {[
                          { indices: [0, 1], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top Left · Wide", "Bottom Left · Large"] },
                          { indices: [2, 3], rows: "grid-rows-[1.3fr_1fr]", labels: ["Top Mid-L · Tall", "Bottom Mid-L · Portrait"] },
                          { indices: [4, 5], rows: "grid-rows-[1.3fr_1fr]", labels: ["Top Mid-R · Tall", "Bottom Mid-R · Portrait"] },
                          { indices: [6, 7], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top Right · Wide", "Bottom Right · Large"] },
                        ].map((col, colIdx) => (
                          <div key={colIdx} className={`grid ${col.rows} gap-3`}>
                            {col.indices.map((slotIdx, rowIdx) => {
                              const slot = activeBoard.slots[slotIdx];
                              if (!slot) return null;
                              return (
                                <div
                                  key={slot.id}
                                  className="rounded-md border border-canvas-border bg-canvas-soft p-2.5 flex flex-col gap-2 min-h-0"
                                >
                                  <div className="flex items-center justify-between text-[10px] text-ink-dim shrink-0">
                                    <span className="font-semibold text-ink">
                                      #{slotIdx + 1} · {col.labels[rowIdx]}
                                    </span>
                                    <select
                                      value={slot.theme || "dark"}
                                      onChange={(e) =>
                                        void handleSaveSlotMeta(slot.id, {
                                          theme: e.target.value as "dark" | "light",
                                        })
                                      }
                                      aria-label={`Slot ${slotIdx + 1} background`}
                                      className="rounded border border-canvas-border bg-canvas-card px-1 py-0.5 text-[10px] text-ink-soft"
                                    >
                                      <option value="dark">Dark</option>
                                      <option value="light">Light</option>
                                    </select>
                                  </div>

                                  <div
                                    className={`relative flex-1 min-h-[110px] w-full overflow-hidden rounded border border-canvas-border flex items-center justify-center ${
                                      slot.theme === "light" ? "bg-[#F5F5F3]" : "bg-[#0B0B0C]"
                                    }`}
                                  >
                                    {slot.url ? (
                                      <img
                                        src={slot.url}
                                        alt={slot.alt}
                                        className="absolute inset-0 h-full w-full object-cover"
                                      />
                                    ) : activeBoard.layout === "brand-flyer" ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2.5">
                        {[
                          { indices: [0, 1], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top L · Square", "Bot L · Tall"] },
                          { indices: [2, 3], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C1 · Tall", "Bot C1 · Box"] },
                          { indices: [4, 5], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C2 · Tall", "Bot C2 · Box"] },
                          { indices: [6, 7], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C3 · Tall", "Bot C3 · Box"] },
                          { indices: [8, 9], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top R · Square", "Bot R · Tall"] },
                        ].map((col, colIdx) => (
                          <div key={colIdx} className={`grid ${col.rows} gap-2.5`}>
                            {col.indices.map((slotIdx, rowIdx) => {
                              const slot = activeBoard.slots[slotIdx];
                              if (!slot) return null;
                              return (
                                <div
                                  key={slot.id}
                                  className="rounded-md border border-canvas-border bg-canvas-soft p-2 flex flex-col gap-2 min-h-0"
                                >
                                  <div className="flex items-center justify-between text-[10px] text-ink-dim shrink-0">
                                    <span className="font-semibold text-ink">
                                      #{slotIdx + 1} · {col.labels[rowIdx]}
                                    </span>
                                    <select
                                      value={slot.theme || "dark"}
                                      onChange={(e) =>
                                        void handleSaveSlotMeta(slot.id, {
                                          theme: e.target.value as "dark" | "light",
                                        })
                                      }
                                      aria-label={`Slot ${slotIdx + 1} background`}
                                      className="rounded border border-canvas-border bg-canvas-card px-1 py-0.5 text-[10px] text-ink-soft"
                                    >
                                      <option value="dark">Dark</option>
                                      <option value="light">Light</option>
                                    </select>
                                  </div>

                                  <div
                                    className={`relative flex-1 min-h-[100px] w-full overflow-hidden rounded border border-canvas-border flex items-center justify-center ${
                                      slot.theme === "light" ? "bg-[#F5F5F3]" : "bg-[#0B0B0C]"
                                    }`}
                                  >
                                    {slot.url ? (
                                      <img
                                        src={slot.url}
                                        alt={slot.alt}
                                        className="absolute inset-0 h-full w-full object-cover"
                                      />
                                    ) : (
                                      <span
                                        className={`text-xs font-display font-bold ${
                                          slot.theme === "light"
                                            ? "text-black/40"
                                            : "text-white/30"
                                        }`}
                                      >
                                        {slot.label || `Slot ${slotIdx + 1}`}
                                      </span>
                                    )}
                                  </div>

                                  <input
                                    type="text"
                                    placeholder="Caption / Title"
                                    value={slot.caption || ""}
                                    onChange={(e) =>
                                      void handleSaveSlotMeta(slot.id, {
                                        caption: e.target.value,
                                        alt: e.target.value || `Slot ${slotIdx + 1}`,
                                      })
                                    }
                                    className="w-full rounded border border-canvas-border bg-canvas-card px-2 py-1 text-[11px] text-ink placeholder:text-ink-dim focus:border-amber-warm focus:outline-none shrink-0"
                                  />

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1 rounded bg-white px-2 py-1.5 text-[11px] font-semibold text-black hover:bg-ink transition-colors">
                                      <Upload className="h-3 w-3" />
                                      {uploadingSlotId === slot.id
                                        ? "Uploading..."
                                        : slot.url
                                        ? "Replace"
                                        : "Upload"}
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) void handleUploadSlotImage(slot.id, file);
                                          e.target.value = "";
                                        }}
                                      />
                                    </label>

                                    {slot.url && (
                                      <button
                                        type="button"
                                        onClick={() => void handleRemoveSlotImage(slot.id)}
                                        aria-label={`Remove image from slot ${slotIdx + 1}`}
                                        className="rounded border border-canvas-border p-1.5 text-ink-dim hover:text-red-400 hover:border-red-900/60 transition-colors"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ) : (
                                      <span
                                        className={`text-xs font-display font-bold ${
                                          slot.theme === "light"
                                            ? "text-black/40"
                                            : "text-white/30"
                                        }`}
                                      >
                                        {slot.label || `Slot ${slotIdx + 1}`}
                                      </span>
                                    )}
                                  </div>

                                  <input
                                    type="text"
                                    placeholder="Caption / Title"
                                    value={slot.caption || ""}
                                    onChange={(e) =>
                                      void handleSaveSlotMeta(slot.id, {
                                        caption: e.target.value,
                                        alt: e.target.value || `Slot ${slotIdx + 1}`,
                                      })
                                    }
                                    className="w-full rounded border border-canvas-border bg-canvas-card px-2 py-1 text-[11px] text-ink placeholder:text-ink-dim focus:border-amber-warm focus:outline-none shrink-0"
                                  />

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1 rounded bg-white px-2 py-1.5 text-[11px] font-semibold text-black hover:bg-ink transition-colors">
                                      <Upload className="h-3 w-3" />
                                      {uploadingSlotId === slot.id
                                        ? "Uploading..."
                                        : slot.url
                                        ? "Replace"
                                        : "Upload"}
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) void handleUploadSlotImage(slot.id, file);
                                          e.target.value = "";
                                        }}
                                      />
                                    </label>

                                    {slot.url && (
                                      <button
                                        type="button"
                                        onClick={() => void handleRemoveSlotImage(slot.id)}
                                        aria-label={`Remove image from slot ${slotIdx + 1}`}
                                        className="rounded border border-canvas-border p-1.5 text-ink-dim hover:text-red-400 hover:border-red-900/60 transition-colors"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ) : activeBoard.layout === "brand-flyer" ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2.5">
                        {[
                          { indices: [0, 1], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top L · Square", "Bot L · Tall"] },
                          { indices: [2, 3], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C1 · Tall", "Bot C1 · Box"] },
                          { indices: [4, 5], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C2 · Tall", "Bot C2 · Box"] },
                          { indices: [6, 7], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C3 · Tall", "Bot C3 · Box"] },
                          { indices: [8, 9], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top R · Square", "Bot R · Tall"] },
                        ].map((col, colIdx) => (
                          <div key={colIdx} className={`grid ${col.rows} gap-2.5`}>
                            {col.indices.map((slotIdx, rowIdx) => {
                              const slot = activeBoard.slots[slotIdx];
                              if (!slot) return null;
                              return (
                                <div
                                  key={slot.id}
                                  className="rounded-md border border-canvas-border bg-canvas-soft p-2 flex flex-col gap-2 min-h-0"
                                >
                                  <div className="flex items-center justify-between text-[10px] text-ink-dim shrink-0">
                                    <span className="font-semibold text-ink">
                                      #{slotIdx + 1} · {col.labels[rowIdx]}
                                    </span>
                                    <select
                                      value={slot.theme || "dark"}
                                      onChange={(e) =>
                                        void handleSaveSlotMeta(slot.id, {
                                          theme: e.target.value as "dark" | "light",
                                        })
                                      }
                                      aria-label={`Slot ${slotIdx + 1} background`}
                                      className="rounded border border-canvas-border bg-canvas-card px-1 py-0.5 text-[10px] text-ink-soft"
                                    >
                                      <option value="dark">Dark</option>
                                      <option value="light">Light</option>
                                    </select>
                                  </div>

                                  <div
                                    className={`relative flex-1 min-h-[100px] w-full overflow-hidden rounded border border-canvas-border flex items-center justify-center ${
                                      slot.theme === "light" ? "bg-[#F5F5F3]" : "bg-[#0B0B0C]"
                                    }`}
                                  >
                                    {slot.url ? (
                                      <img
                                        src={slot.url}
                                        alt={slot.alt}
                                        className="absolute inset-0 h-full w-full object-cover"
                                      />
                                    ) : (
                                      <span
                                        className={`text-xs font-display font-bold ${
                                          slot.theme === "light"
                                            ? "text-black/40"
                                            : "text-white/30"
                                        }`}
                                      >
                                        {slot.label || `Slot ${slotIdx + 1}`}
                                      </span>
                                    )}
                                  </div>

                                  <input
                                    type="text"
                                    placeholder="Caption / Title"
                                    value={slot.caption || ""}
                                    onChange={(e) =>
                                      void handleSaveSlotMeta(slot.id, {
                                        caption: e.target.value,
                                        alt: e.target.value || `Slot ${slotIdx + 1}`,
                                      })
                                    }
                                    className="w-full rounded border border-canvas-border bg-canvas-card px-2 py-1 text-[11px] text-ink placeholder:text-ink-dim focus:border-amber-warm focus:outline-none shrink-0"
                                  />

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1 rounded bg-white px-2 py-1.5 text-[11px] font-semibold text-black hover:bg-ink transition-colors">
                                      <Upload className="h-3 w-3" />
                                      {uploadingSlotId === slot.id
                                        ? "Uploading..."
                                        : slot.url
                                        ? "Replace"
                                        : "Upload"}
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) void handleUploadSlotImage(slot.id, file);
                                          e.target.value = "";
                                        }}
                                      />
                                    </label>

                                    {slot.url && (
                                      <button
                                        type="button"
                                        onClick={() => void handleRemoveSlotImage(slot.id)}
                                        aria-label={`Remove image from slot ${slotIdx + 1}`}
                                        className="rounded border border-canvas-border p-1.5 text-ink-dim hover:text-red-400 hover:border-red-900/60 transition-colors"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {activeBoard.slots.map((slot, index) => (
                        <div
                          key={slot.id}
                          className="rounded-md border border-canvas-border bg-canvas-soft p-3 flex flex-col gap-3"
                        >
                          <div className="flex items-center justify-between text-[11px] text-ink-dim">
                            <span className="font-semibold text-ink">
                              Slot #{index + 1}
                            </span>
                            <select
                              value={slot.theme || "dark"}
                              onChange={(e) =>
                                void handleSaveSlotMeta(slot.id, {
                                  theme: e.target.value as "dark" | "light",
                                })
                              }
                              aria-label={`Slot ${index + 1} background`}
                              className="rounded border border-canvas-border bg-canvas-card px-1.5 py-0.5 text-[10px] text-ink-soft"
                            >
                              <option value="dark">Dark</option>
                              <option value="light">Light</option>
                            </select>
                          </div>

                          <div
                            className={`relative aspect-square w-full overflow-hidden rounded border border-canvas-border flex items-center justify-center ${
                              slot.theme === "light" ? "bg-[#F5F5F3]" : "bg-[#0B0B0C]"
                            }`}
                          >
                            {slot.url ? (
                              <img
                                src={slot.url}
                                alt={slot.alt}
                                className="h-full w-full object-cover"
                              />
                            ) : activeBoard.layout === "brand-flyer" ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2.5">
                        {[
                          { indices: [0, 1], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top L · Square", "Bot L · Tall"] },
                          { indices: [2, 3], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C1 · Tall", "Bot C1 · Box"] },
                          { indices: [4, 5], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C2 · Tall", "Bot C2 · Box"] },
                          { indices: [6, 7], rows: "grid-rows-[1.18fr_1fr]", labels: ["Top C3 · Tall", "Bot C3 · Box"] },
                          { indices: [8, 9], rows: "grid-rows-[1fr_1.55fr]", labels: ["Top R · Square", "Bot R · Tall"] },
                        ].map((col, colIdx) => (
                          <div key={colIdx} className={`grid ${col.rows} gap-2.5`}>
                            {col.indices.map((slotIdx, rowIdx) => {
                              const slot = activeBoard.slots[slotIdx];
                              if (!slot) return null;
                              return (
                                <div
                                  key={slot.id}
                                  className="rounded-md border border-canvas-border bg-canvas-soft p-2 flex flex-col gap-2 min-h-0"
                                >
                                  <div className="flex items-center justify-between text-[10px] text-ink-dim shrink-0">
                                    <span className="font-semibold text-ink">
                                      #{slotIdx + 1} · {col.labels[rowIdx]}
                                    </span>
                                    <select
                                      value={slot.theme || "dark"}
                                      onChange={(e) =>
                                        void handleSaveSlotMeta(slot.id, {
                                          theme: e.target.value as "dark" | "light",
                                        })
                                      }
                                      aria-label={`Slot ${slotIdx + 1} background`}
                                      className="rounded border border-canvas-border bg-canvas-card px-1 py-0.5 text-[10px] text-ink-soft"
                                    >
                                      <option value="dark">Dark</option>
                                      <option value="light">Light</option>
                                    </select>
                                  </div>

                                  <div
                                    className={`relative flex-1 min-h-[100px] w-full overflow-hidden rounded border border-canvas-border flex items-center justify-center ${
                                      slot.theme === "light" ? "bg-[#F5F5F3]" : "bg-[#0B0B0C]"
                                    }`}
                                  >
                                    {slot.url ? (
                                      <img
                                        src={slot.url}
                                        alt={slot.alt}
                                        className="absolute inset-0 h-full w-full object-cover"
                                      />
                                    ) : (
                                      <span
                                        className={`text-xs font-display font-bold ${
                                          slot.theme === "light"
                                            ? "text-black/40"
                                            : "text-white/30"
                                        }`}
                                      >
                                        {slot.label || `Slot ${slotIdx + 1}`}
                                      </span>
                                    )}
                                  </div>

                                  <input
                                    type="text"
                                    placeholder="Caption / Title"
                                    value={slot.caption || ""}
                                    onChange={(e) =>
                                      void handleSaveSlotMeta(slot.id, {
                                        caption: e.target.value,
                                        alt: e.target.value || `Slot ${slotIdx + 1}`,
                                      })
                                    }
                                    className="w-full rounded border border-canvas-border bg-canvas-card px-2 py-1 text-[11px] text-ink placeholder:text-ink-dim focus:border-amber-warm focus:outline-none shrink-0"
                                  />

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1 rounded bg-white px-2 py-1.5 text-[11px] font-semibold text-black hover:bg-ink transition-colors">
                                      <Upload className="h-3 w-3" />
                                      {uploadingSlotId === slot.id
                                        ? "Uploading..."
                                        : slot.url
                                        ? "Replace"
                                        : "Upload"}
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) void handleUploadSlotImage(slot.id, file);
                                          e.target.value = "";
                                        }}
                                      />
                                    </label>

                                    {slot.url && (
                                      <button
                                        type="button"
                                        onClick={() => void handleRemoveSlotImage(slot.id)}
                                        aria-label={`Remove image from slot ${slotIdx + 1}`}
                                        className="rounded border border-canvas-border p-1.5 text-ink-dim hover:text-red-400 hover:border-red-900/60 transition-colors"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ) : (
                              <span
                                className={`text-xs font-display font-bold ${
                                  slot.theme === "light"
                                    ? "text-black/40"
                                    : "text-white/30"
                                }`}
                              >
                                {slot.label || `Slot ${index + 1}`}
                              </span>
                            )}
                          </div>

                          <input
                            type="text"
                            placeholder="Caption / Title"
                            value={slot.caption || ""}
                            onChange={(e) =>
                              void handleSaveSlotMeta(slot.id, {
                                caption: e.target.value,
                                alt: e.target.value || `Slot ${index + 1}`,
                              })
                            }
                            className="w-full rounded border border-canvas-border bg-canvas-card px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-dim focus:border-amber-warm focus:outline-none"
                          />

                          <div className="flex items-center gap-2">
                            <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 rounded bg-white px-2.5 py-2 text-[11px] font-semibold text-black hover:bg-ink transition-colors">
                              <Upload className="h-3.5 w-3.5" />
                              {uploadingSlotId === slot.id
                                ? "Uploading..."
                                : slot.url
                                ? "Replace"
                                : "Upload Image"}
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) void handleUploadSlotImage(slot.id, file);
                                  e.target.value = "";
                                }}
                              />
                            </label>

                            {slot.url && (
                              <button
                                type="button"
                                onClick={() => void handleRemoveSlotImage(slot.id)}
                                aria-label={`Remove image from slot ${index + 1}`}
                                className="rounded border border-canvas-border p-2 text-ink-dim hover:text-red-400 hover:border-red-900/60 transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                </>
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  );
}
