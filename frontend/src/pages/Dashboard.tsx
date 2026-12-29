import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Clock, FileText, Sparkles, Trash2, Upload } from "lucide-react";
import { Navbar } from "../components/Navbar";
import { AnalysisReportCard } from "../components/AnalysisReportCard";
import { analysisApi, resumeApi } from "../services/api";
import type { AnalysisReport, Resume } from "../types";

export function Dashboard() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [history, setHistory] = useState<AnalysisReport[]>([]);
  const [activeReport, setActiveReport] = useState<AnalysisReport | null>(null);

  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [resumeList, historyList] = await Promise.all([
          resumeApi.list(),
          analysisApi.history(),
        ]);
        setResumes(resumeList);
        if (resumeList.length > 0) {
          setSelectedResumeId(resumeList[0].id);
        }
        setHistory(historyList);
        if (historyList.length > 0) {
          setActiveReport(historyList[0]);
        }
      } catch {
        setError("Failed to load workspace data.");
      }
    };
    void loadData();
  }, []);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const uploaded = await resumeApi.upload(file);
      setResumes((prev) => [uploaded, ...prev]);
      setSelectedResumeId(uploaded.id);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Failed to upload PDF resume.";
      setError(msg);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDeleteResume = async (id: string) => {
    try {
      await resumeApi.remove(id);
      const updated = resumes.filter((r) => r.id !== id);
      setResumes(updated);
      if (selectedResumeId === id) {
        setSelectedResumeId(updated[0]?.id || "");
      }
    } catch {
      setError("Could not delete resume.");
    }
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedResumeId) {
      setError("Please upload or select a resume first.");
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const report = await analysisApi.match(selectedResumeId, jobTitle, jobDescription);
      setActiveReport(report);
      setHistory((prev) => [report, ...prev]);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Failed to run analysis.";
      setError(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-grid-light">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Resume Upload & JD Matcher */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-white/90 backdrop-blur border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">1. Upload Resume (PDF)</h2>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Uploading..." : "Upload PDF"}
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>

              {resumes.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  No resumes uploaded yet. Upload a PDF to begin.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {resumes.map((resume) => (
                    <div
                      key={resume.id}
                      onClick={() => setSelectedResumeId(resume.id)}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                        selectedResumeId === resume.id
                          ? "border-indigo-500 bg-indigo-50/50"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900 truncate">
                            {resume.filename}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {resume.char_count.toLocaleString()} chars
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteResume(resume.id);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete resume"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white/90 backdrop-blur border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">
                2. Job Description Matcher
              </h2>
              <form onSubmit={handleAnalyze} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Target Job Title
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Full-Stack Engineer"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Job Description
                  </label>
                  <textarea
                    required
                    minLength={20}
                    rows={6}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the job description here..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-y"
                  />
                </div>

                <button
                  type="submit"
                  disabled={analyzing || !selectedResumeId}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  {analyzing ? "Analyzing Match..." : "Run ATS Match"}
                </button>
              </form>
            </section>
          </div>

          {/* Right Column: Active Report & History */}
          <div className="lg:col-span-7 space-y-6">
            {activeReport ? (
              <AnalysisReportCard report={activeReport} />
            ) : (
              <div className="bg-white/90 backdrop-blur border border-slate-200 rounded-2xl p-10 text-center shadow-sm">
                <p className="text-sm font-medium text-slate-700">No analysis selected</p>
                <p className="text-xs text-slate-500 mt-1">
                  Upload a PDF resume and paste a job description to generate your ATS match report.
                </p>
              </div>
            )}

            <section className="bg-white/90 backdrop-blur border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">Analysis History</h2>
              </div>

              {history.length === 0 ? (
                <p className="text-xs text-slate-500">No past scans yet.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveReport(item)}
                      className={`w-full text-left flex items-center justify-between p-3 rounded-xl border transition-colors ${
                        activeReport?.id === item.id
                          ? "border-indigo-500 bg-indigo-50/50"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {item.job_title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.resume_filename} • {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="ml-3 shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800">
                        {item.match_score}%
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
