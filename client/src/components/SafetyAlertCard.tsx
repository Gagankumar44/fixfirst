import { AlertTriangle, ShieldCheck } from "lucide-react";
import type { FixFirstSafetyAlert } from "../../../shared/types";

interface SafetyAlertCardProps {
  alert: FixFirstSafetyAlert;
}

export function SafetyAlertCard({ alert }: SafetyAlertCardProps) {
  const isCritical = alert.severity === "critical";

  return (
    <section
      role="alert"
      aria-label="Safety guidance"
      className={`mt-3 rounded-xl border p-4 ${
        isCritical
          ? "border-red-300 bg-red-50/90 text-red-950"
          : "border-amber-300 bg-amber-50/90 text-amber-950"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className={`mt-0.5 h-5 w-5 shrink-0 ${
            isCritical ? "text-red-700" : "text-amber-700"
          }`}
        />
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
            {alert.hazard_type}
          </p>
          <h3 className="text-sm font-semibold">{alert.title}</h3>
        </div>
      </div>

      <div className="mt-3 space-y-2 text-[13.5px] leading-relaxed">
        <p className="text-xs font-semibold">Immediate safety steps:</p>
        <ol className="list-decimal space-y-1.5 pl-5">
          {alert.immediate_actions.map((action, idx) => (
            <li key={idx}>{action}</li>
          ))}
        </ol>
      </div>

      <div
        className={`mt-3 flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed ${
          isCritical
            ? "border-red-200 bg-white/80 text-red-900"
            : "border-amber-200 bg-white/80 text-amber-900"
        }`}
      >
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <span className="font-semibold">Professional help: </span>
          {alert.professional_referral}
        </div>
      </div>
    </section>
  );
}
