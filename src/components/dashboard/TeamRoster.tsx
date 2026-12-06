"use client";

import React, { useState } from "react";
import { useStoreOwnerData } from "@/lib/useStoreOwnerData";
import { useDashboardModal } from "@/components/dashboard/DashboardModalContext";
import { useDash } from "@/lib/useDash";
import { Panel } from "./ui/Panel";
import { EmptyState } from "./ui/EmptyState";
import {
  inputCls,
  btnPrimary,
  btnGhost,
  btnIconDanger,
  divider,
  eyebrow,
  focusRing,
} from "./ui/styles";

export const MAX_TEAM_MEMBERS_WITHOUT_OWNER = 6;

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: string;
  permissions: string[];
  pin?: string;
  posNodeScope?: "all" | "dedicated";
  posNodeId?: string;
  shiftStart?: string;
  shiftEnd?: string;
}

interface TeamRosterProps {
  defaultExpanded?: boolean;
  onSelectMember?: (member: TeamMember) => void;
}

interface AddTeamMemberFormProps {
  posNodes: Array<{ id: string; name?: string; label?: string }>;
  onCancel: () => void;
  onSubmit: (payload: Record<string, any>) => Promise<void>;
}

const AddTeamMemberForm: React.FC<AddTeamMemberFormProps> = ({
  posNodes,
  onCancel,
  onSubmit,
}) => {
  const { tr } = useDash();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState("");
  const [role, setRole] = useState<string>("Manager");

  // Cashier-specific state
  const [posNodeScope, setPosNodeScope] = useState<"all" | "dedicated">("all");
  const [posNodeId, setPosNodeId] = useState<string>(posNodes[0]?.id || "");
  const [shiftStart, setShiftStart] = useState("09:00");
  const [shiftEnd, setShiftEnd] = useState("17:00");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCashier = role === "Cashier";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password || !pin.trim()) {
      setError(
        tr(
          "Please fill in name, email, password, and PIN.",
          "يرجى إدخال الاسم والبريد الإلكتروني وكلمة المرور والرمز السري (PIN)."
        )
      );
      return;
    }
    if (password.length < 6) {
      setError(
        tr(
          "Password must be at least 6 characters.",
          "يجب أن تتكون كلمة المرور من 6 أحرف على الأقل."
        )
      );
      return;
    }
    if (isCashier && posNodeScope === "dedicated" && !posNodeId.trim()) {
      setError(
        tr(
          "Please select or enter a dedicated POS node.",
          "يرجى اختيار أو إدخال نقطة بيع (POS) مخصصة."
        )
      );
      return;
    }

    const permissions =
      role === "Cashier"
        ? ["POS Register"]
        : role === "Media Buyer"
          ? ["Campaigns", "Analytics"]
          : role === "Marketing"
            ? ["Campaigns", "Discounts", "Analytics"]
            : role === "Data Entry"
              ? ["Products", "Categories"]
              : role === "Support"
                ? ["Orders", "Customers"]
                : role === "Viewer"
                  ? ["Reports"]
                  : ["Orders", "Products"];
    try {
      setBusy(true);
      setError(null);
      await onSubmit({
        name: name.trim(),
        email: email.trim(),
        password,
        pin: pin.trim(),
        role,
        permissions,
        ...(isCashier
          ? {
            posNodeScope,
            posNodeId: posNodeScope === "all" ? "ALL" : posNodeId.trim(),
            shiftStart,
            shiftEnd,
          }
          : {}),
      });
      onCancel();
    } catch (err: any) {
      setError(
        err?.message ||
        tr("Failed to add team member.", "تعذّر إضافة عضو الفريق.")
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden h-full">
      <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain px-4 sm:px-5 py-4 space-y-4 custom-scrollbar">
        {error && (
          <div
            role="alert"
            className="p-3 rounded-[10px] flex items-center gap-2 text-xs bg-[var(--color-status-red-bg)] border border-[var(--color-status-red-border)] text-[var(--color-status-red)]"
          >
            <i className="bi bi-exclamation-circle shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
              {tr("Full Name", "الاسم بالكامل")}{" "}
              <span className="text-[var(--color-status-red)]">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sara Khaled"
              className={`${inputCls} !rounded-[10px]`}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
              {tr("Email Address", "البريد الإلكتروني")}{" "}
              <span className="text-[var(--color-status-red)]">*</span>
            </label>
            <input
              type="email"
              dir="ltr"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@matager.com"
              className={`${inputCls} !rounded-[10px] text-start`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
                {tr("Password", "كلمة المرور")}{" "}
                <span className="text-[var(--color-status-red)]">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  dir="ltr"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputCls} !rounded-[10px] pe-9 text-start`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword
                      ? tr("Hide password", "إخفاء كلمة المرور")
                      : tr("Show password", "إظهار كلمة المرور")
                  }
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer p-1"
                >
                  <i
                    className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"
                      } text-xs`}
                  />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
                {tr("PIN Code", "الرمز السري (PIN)")}{" "}
                <span className="text-[var(--color-status-red)]">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                required
                maxLength={8}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder="1234"
                className={`${inputCls} !rounded-[10px] font-mono tracking-widest text-start`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
              {tr("Role", "الدور الوظيفي")}{" "}
              <span className="text-[var(--color-status-red)]">*</span>
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={`${inputCls} !rounded-[10px]`}
            >
              <option value="Manager">{tr("Store Manager", "مدير متجر")}</option>
              <option value="Cashier">{tr("Cashier", "كاشير / مبيعات")}</option>
              <option value="Media Buyer">
                {tr("Media Buyer", "مسوّق إعلانات (Media Buyer)")}
              </option>
              <option value="Marketing">{tr("Marketing", "التسويق")}</option>
              <option value="Data Entry">{tr("Data Entry", "مدخل بيانات")}</option>
              <option value="Support">{tr("Support", "خدمة عملاء")}</option>
              <option value="Viewer">{tr("Viewer", "مراقب تقارير")}</option>
            </select>
          </div>
        </div>

        {/* ─── CASHIER EXTRA CONFIGURATION ─── */}
        {isCashier && (
          <div className="p-3.5 rounded-[10px] bg-[var(--color-surface-elevated)] border border-[var(--color-border-subtle)] space-y-3.5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <span className={eyebrow}>
                {tr("Cashier POS & Shift Settings", "إعدادات نقطة البيع والوردية")}
              </span>
              <i
                className="bi bi-pc-display text-xs text-[var(--color-primary-light)]"
                aria-hidden="true"
              />
            </div>

            {/* POS Node Scope */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle">
                {tr("POS Cashier Node Access", "صلاحية نقطة البيع (POS)")}
              </label>
              <div className="p-1 rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-border-subtle)] grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setPosNodeScope("all")}
                  className={`py-1.5 px-2.5 rounded-[8px] text-[11px] font-bold transition-all cursor-pointer ${posNodeScope === "all"
                    ? "bg-[var(--color-primary-light)] text-white shadow-xs"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-elevated)]"
                    }`}
                >
                  {tr("All POS Nodes", "جميع نقاط البيع")}
                </button>
                <button
                  type="button"
                  onClick={() => setPosNodeScope("dedicated")}
                  className={`py-1.5 px-2.5 rounded-[8px] text-[11px] font-bold transition-all cursor-pointer ${posNodeScope === "dedicated"
                    ? "bg-[var(--color-primary-light)] text-white shadow-xs"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-elevated)]"
                    }`}
                >
                  {tr("Dedicated POS Node", "نقطة بيع مخصصة")}
                </button>
              </div>
            </div>

            {/* Dedicated POS Node Selector */}
            {posNodeScope === "dedicated" && (
              <div>
                <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
                  {tr("Select POS Cashier Node", "اختر نقطة البيع المخصصة")}{" "}
                  <span className="text-[var(--color-status-red)]">*</span>
                </label>
                {posNodes.length > 0 ? (
                  <select
                    value={posNodeId}
                    onChange={(e) => setPosNodeId(e.target.value)}
                    className={`${inputCls} !rounded-[10px]`}
                  >
                    {posNodes.map((node) => (
                      <option key={node.id} value={node.id}>
                        {node.name || node.label || node.id}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={posNodeId}
                    onChange={(e) => setPosNodeId(e.target.value)}
                    placeholder={tr(
                      "e.g. POS-MAIN-01",
                      "مثال: POS-MAIN-01"
                    )}
                    className={`${inputCls} !rounded-[10px]`}
                  />
                )}
              </div>
            )}

            {/* Shift Hours */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
                  {tr("Starting Hour", "ساعة البدء")}
                </label>
                <input
                  type="time"
                  dir="ltr"
                  value={shiftStart}
                  onChange={(e) => setShiftStart(e.target.value)}
                  className={`${inputCls} !rounded-[10px]`}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--color-text-primary)] font-subtitle mb-1">
                  {tr("Ending Hour", "ساعة الانتهاء")}
                </label>
                <input
                  type="time"
                  dir="ltr"
                  value={shiftEnd}
                  onChange={(e) => setShiftEnd(e.target.value)}
                  className={`${inputCls} !rounded-[10px]`}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── FOOTER ─── */}
      <div className="px-4 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[var(--color-border-subtle)] bg-[var(--color-surface)] flex items-center justify-end gap-2 shrink-0 sticky bottom-0 z-10">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className={`${btnGhost} !rounded-[10px] flex-1 sm:flex-none !px-4`}
        >
          {tr("Cancel", "إلغاء")}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={busy}
          className={`${btnPrimary} !rounded-[10px] flex-1 sm:flex-none !px-5`}
        >
          {busy ? (
            <i className="bi bi-arrow-repeat animate-spin" />
          ) : (
            <i className="bi bi-plus-circle" />
          )}
          <span>{tr("Add Member", "إضافة العضو")}</span>
        </button>
      </div>
    </div>
  );
};

export const TeamRoster: React.FC<TeamRosterProps> = ({
  defaultExpanded = false,
  onSelectMember,
}) => {
  const { t, tr } = useDash();
  const storeData = useStoreOwnerData();
  const {
    teamMembers: live,
    storeConfig,
    addTeamMember,
    removeTeamMember,
  } = storeData;
  const posNodes =
    (storeData as any).posNodes || (storeData as any).terminals || [];

  const { openCrudModal, closeCrudModal } = useDashboardModal();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const ownerName = storeConfig?.store_name || "Store Owner";
  const ownerInitials = ownerName
    .split(" ")
    .map((w: string) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const members = live.slice(0, MAX_TEAM_MEMBERS_WITHOUT_OWNER);
  const seatsLeft = MAX_TEAM_MEMBERS_WITHOUT_OWNER - members.length;
  const atLimit = seatsLeft <= 4;

  const openAdd = () => {
    if (atLimit) return;
    openCrudModal({
      mode: "create",
      entity: "team_member",
      title: tr("Add New Team Member", "إضافة عضو فريق جديد"),
      description: tr(
        "Set credentials, role, and POS shift access.",
        "حدّد بيانات الدخول والدور وصلاحيات نقطة البيع."
      ),
      hideFooter: true,
      children: (
        <AddTeamMemberForm
          posNodes={posNodes}
          onCancel={closeCrudModal}
          onSubmit={async (payload) => {
            await addTeamMember(payload);
          }}
        />
      ),
    });
  };

  const openDelete = (m: any) =>
    openCrudModal({
      mode: "delete",
      entity: "team_member",
      title: tr(`Confirm Removing ${m.name}`, `تأكيد إزالة العضو ${m.name}`),
      initialData: { id: m.id, name: `${m.name} (${m.role})` },
      onDelete: async () => {
        await removeTeamMember(m.id);
      },
    });

  const circleAvatarCls =
    "w-5 h-5 rounded-full text-[8px] font-bold flex items-center justify-center ring-2 ring-[var(--color-glass-card-bg)] bg-[var(--color-primary-light)] text-white border border-[var(--color-primary-light)] shadow-sm";

  return (
    <Panel
      title={t.team.title}
      subtitle={tr(
        `Owner (${ownerName}) + ${members.length} member(s)`,
        `المالك (${ownerName}) + ${members.length} أعضاء`
      )}
      icon="bi-people"
      badge={members.length + 1}
      toggleLabel={t.team.showDetails}
      defaultOpen={defaultExpanded}
      meta={
        <span
          className="hidden sm:flex items-center -space-x-1.5 rtl:space-x-reverse ms-1"
          aria-hidden="true"
        >
          <span className={circleAvatarCls}>{ownerInitials}</span>
          {members.slice(0, 4).map((m) => (
            <span key={m.id} className={circleAvatarCls}>
              {m.initials}
            </span>
          ))}
        </span>
      }
      actions={
        <button
          type="button"
          onClick={openAdd}
          disabled={atLimit}
          className={btnPrimary}
          aria-label={t.team.addMember}
        >
          <i className="bi bi-plus-lg" aria-hidden="true" />
          <span className="hidden sm:inline">{t.team.addMember}</span>
        </button>
      }
    >
      <div className="p-3 sm:p-4 space-y-3">
        {members.length === 0 ? (
          <div className={`rounded-[10px] border ${divider}`}>
            <EmptyState
              icon="bi-people"
              title={tr(
                "No additional team members added yet.",
                "لم تتم إضافة أعضاء فريق إضافيين بعد."
              )}
            />
          </div>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {members.map((m: TeamMember) => {
              const selected = selectedId === m.id;
              const cashierMeta =
                m.role === "Cashier"
                  ? [
                    m.posNodeScope === "dedicated" && m.posNodeId
                      ? m.posNodeId
                      : m.posNodeScope === "all"
                        ? tr("All POS", "كل نقاط البيع")
                        : null,
                    m.shiftStart && m.shiftEnd
                      ? `${m.shiftStart}–${m.shiftEnd}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" • ")
                  : "";

              return (
                <li
                  key={m.id}
                  className={`rounded-[10px] border p-2.5 bg-[var(--color-surface)] transition-shadow duration-200 ${selected
                    ? "border-[var(--color-primary-light)] ring-1 ring-[var(--color-primary-light)]/30"
                    : divider
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setSelectedId(selected ? null : m.id);
                        onSelectMember?.(m);
                      }}
                      className={`flex-1 min-w-0 flex items-center gap-2 text-start rounded-lg ${focusRing}`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg border shrink-0 flex items-center justify-center text-[10px] font-bold`}
                      >
                        {m.initials}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-[var(--color-text-primary)] truncate">
                          {m.name}
                        </span>
                        <span
                          dir="ltr"
                          className="block text-[10px] text-[var(--color-text-muted)] truncate text-start"
                        >
                          {m.email}
                        </span>
                      </span>
                    </button>
                    <span className="text-[10px] font-semibold text-[var(--color-text-muted)] shrink-0">
                      {m.role}
                    </span>
                    <button
                      type="button"
                      onClick={() => openDelete(m)}
                      className={btnIconDanger}
                      aria-label={tr("Remove", "إزالة")}
                    >
                      <i className="bi bi-trash3" aria-hidden="true" />
                    </button>
                  </div>
                  <p
                    className={`mt-2 pt-2 border-t ${divider} text-[10px] text-[var(--color-text-secondary)] truncate`}
                  >
                    {[
                      m.permissions?.join(" • ") ||
                      tr("Staff Access", "صلاحيات الموظف"),
                      (m as any).employeeId ? `${(m as any).employeeId}` : null,
                      cashierMeta,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                </li>
              );
            })}
          </ul>
        )}

        <p className="text-[10px] text-[var(--color-text-muted)]">
          {atLimit
            ? tr(
              "Max members reached besides owner.",
              "الحد الأقصى أعضاء بجانب المالك."
            )
            : tr(
              `${members.length} members · ${seatsLeft} seat(s) left`,
              `${members.length} أعضاء • متاح ${seatsLeft} مقاعد`
            )}
        </p>
      </div>
    </Panel>
  );
};