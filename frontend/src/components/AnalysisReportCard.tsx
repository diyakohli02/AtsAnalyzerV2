import { AlertCircle, CheckCircle2, Lightbulb } from "lucide-react";
import type { AnalysisReport } from "../types";

export function AnalysisReportCard({ report }: { report: AnalysisReport }) {
  const scoreColor =
    report.match_score >= 75
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : report.match_score >= 50
        ? "text-amber-700 bg-amber-50 border-amber-200"
        : "text-rose-700 bg-rose-50 border-rose-200";

  return (
    <div className="bg-white/90 backdrop-blur border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Analysis Report
          </p>
          <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{report.job_title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">Resume: {report.resume_filename}</p>
        </div>

        <div className={`px-4 py-2 rounded-xl border text-center ${scoreColor}`}>
          <div className="text-2xl font-bold leading-none">{report.match_score}%</div>
          <div className="text-[11px] font-medium mt-1">Match Score</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-3">
            <CheckCircle2 className="w-4 h-4" />
            Matched Skills ({report.matched_skills.length})
          </div>
          {report.matched_skills.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {report.matched_skills.map((skill) => (
                <span
                  key={skill}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No direct skill matches detected.</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 mb-3">
            <AlertCircle className="w-4 h-4" />
            Missing Skills ({report.missing_skills.length})
          </div>
          {report.missing_skills.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {report.missing_skills.map((skill) => (
                <span
                  key={skill}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No missing skills detected from the JD.</p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 mb-2.5">
          <Lightbulb className="w-4 h-4" />
          Actionable Suggestions
        </div>
        <ul className="space-y-1.5">
          {report.suggestions.map((item, idx) => (
            <li key={idx} className="text-xs text-slate-700 leading-relaxed flex gap-2">
              <span className="text-indigo-500 font-semibold">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
