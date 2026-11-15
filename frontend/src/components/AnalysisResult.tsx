import { AlertTriangle, BookOpenCheck, CircleHelp, Stethoscope } from "lucide-react";
import type { HealthInformation, NextStepCategory } from "../types";

interface AnalysisResultProps {
  result: HealthInformation;
}

const stepPresentation: Record<
  NextStepCategory,
  { label: string; className: string; icon: typeof CircleHelp }
> = {
  self_care: {
    label: "General information",
    className: "border-blue-200 bg-blue-50 text-blue-950",
    icon: BookOpenCheck,
  },
  clinician: {
    label: "Discuss with a clinician",
    className: "border-amber-200 bg-amber-50 text-amber-950",
    icon: Stethoscope,
  },
  urgent_care: {
    label: "Seek prompt medical advice",
    className: "border-red-200 bg-red-50 text-red-950",
    icon: AlertTriangle,
  },
};

export function AnalysisResult({ result }: AnalysisResultProps) {
  return (
    <article className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-blue-50 p-2 text-blue-700">
            <CircleHelp aria-hidden="true" size={22} />
          </div>
          <div>
            <h2 className="text-xl font-semibold">General information</h2>
            <p className="mt-2 leading-7 text-slate-700">{result.summary}</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h3 className="font-semibold">Possible explanations to discuss</h3>
        <p className="mt-1 text-sm text-slate-600">
          These are general possibilities, not diagnoses or a ranked assessment.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
          {result.possible_explanations.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h3 className="font-semibold">Consider these next steps</h3>
        <ul className="mt-4 space-y-3">
          {result.next_steps.map((item, index) => {
            const presentation = stepPresentation[item.category];
            const Icon = presentation.icon;
            return (
              <li
                key={`${index}-${item.step}`}
                className={`flex items-start gap-3 rounded-xl border p-3 text-sm leading-6 ${presentation.className}`}
              >
                <Icon className="mt-1 shrink-0" aria-hidden="true" size={17} />
                <span>
                  <strong className="mr-1">{presentation.label}:</strong>
                  {item.step}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h3 className="font-semibold">Questions for a healthcare professional</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
          {result.questions_for_clinician.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ul>
      </section>

      <div
        role="note"
        className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
      >
        <strong>Important:</strong> {result.disclaimer} This AI-generated
        information can be incomplete or wrong. It cannot diagnose, rule out a
        condition, or replace advice from a qualified healthcare professional.
        If you think this may be an emergency, contact local emergency services.
      </div>
    </article>
  );
}
