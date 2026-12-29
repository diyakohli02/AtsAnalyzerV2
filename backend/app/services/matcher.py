import re
from dataclasses import dataclass

# Curated canonical skill catalog covering software, data, cloud, and product roles
SKILL_CATALOG: list[str] = [
    "python", "typescript", "javascript", "java", "c++", "c#", "go", "rust", "ruby", "php",
    "react", "next.js", "vue", "angular", "svelte", "html", "css", "tailwind css", "sass",
    "node.js", "express", "fastapi", "django", "flask", "spring boot", "graphql", "rest api",
    "mongodb", "postgresql", "mysql", "redis", "elasticsearch", "sqlite", "dynamodb",
    "aws", "azure", "gcp", "docker", "kubernetes", "terraform", "ci/cd", "github actions",
    "git", "linux", "nginx", "microservices", "serverless",
    "machine learning", "deep learning", "nlp", "pytorch", "tensorflow", "scikit-learn",
    "pandas", "numpy", "sql", "data analysis", "etl", "spark", "airflow",
    "pytest", "jest", "cypress", "playwright", "unit testing", "tdd",
    "agile", "scrum", "jira", "figma", "system design", "oop", "jwt", "oauth",
]

SKILL_ALIASES: dict[str, str] = {
    "ts": "typescript",
    "js": "javascript",
    "reactjs": "react",
    "react.js": "react",
    "nextjs": "next.js",
    "nodejs": "node.js",
    "tailwind": "tailwind css",
    "tailwindcss": "tailwind css",
    "postgres": "postgresql",
    "mongo": "mongodb",
    "k8s": "kubernetes",
    "restful": "rest api",
    "rest": "rest api",
    "ml": "machine learning",
    "dl": "deep learning",
    "cicd": "ci/cd",
}


@dataclass
class MatchResult:
    match_score: float
    matched_skills: list[str]
    missing_skills: list[str]
    suggestions: list[str]


def _normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()


def _extract_skills(text: str) -> set[str]:
    normalized = _normalize_text(text)
    found: set[str] = set()

    for skill in SKILL_CATALOG:
        pattern = r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])"
        if re.search(pattern, normalized):
            found.add(skill)

    for alias, canonical in SKILL_ALIASES.items():
        pattern = r"(?<![a-z0-9])" + re.escape(alias) + r"(?![a-z0-9])"
        if re.search(pattern, normalized):
            found.add(canonical)

    return found


def _keyword_overlap_score(resume_text: str, jd_text: str) -> float:
    stop_words = {
        "the", "and", "for", "with", "that", "this", "from", "will", "your", "have",
        "are", "you", "our", "work", "team", "role", "experience", "years", "skills",
        "ability", "strong", "including", "using", "build", "develop", "working",
    }
    jd_words = {
        w for w in re.findall(r"[a-z0-9\+\.#]{3,}", jd_text.lower()) if w not in stop_words
    }
    if not jd_words:
        return 0.0
    resume_words = set(re.findall(r"[a-z0-9\+\.#]{3,}", resume_text.lower()))
    overlap = len(jd_words & resume_words)
    return (overlap / len(jd_words)) * 100.0


def analyze_resume_against_jd(resume_text: str, job_description: str) -> MatchResult:
    """Compare resume text against a job description and return score, skills, and suggestions."""
    jd_skills = _extract_skills(job_description)
    resume_skills = _extract_skills(resume_text)

    matched = sorted(jd_skills & resume_skills)
    missing = sorted(jd_skills - resume_skills)

    if jd_skills:
        skill_score = (len(matched) / len(jd_skills)) * 100.0
        keyword_score = _keyword_overlap_score(resume_text, job_description)
        final_score = round(0.75 * skill_score + 0.25 * keyword_score, 1)
    else:
        final_score = round(_keyword_overlap_score(resume_text, job_description), 1)

    final_score = max(0.0, min(100.0, final_score))

    suggestions: list[str] = []
    if missing:
        top_missing = ", ".join(s.title() for s in missing[:5])
        suggestions.append(
            f"Add concrete project or work experience demonstrating: {top_missing}."
        )
    if final_score < 60:
        suggestions.append(
            "Tailor your resume summary and bullet points to mirror key terminology from the job description."
        )
    if not re.search(r"\b\d+%|\b\d+\+|\$\d+", resume_text):
        suggestions.append(
            "Quantify your impact with measurable metrics (e.g., latency reduced by 30%, 99.9% uptime)."
        )
    if len(resume_text) < 600:
        suggestions.append(
            "Your resume text appears brief; consider expanding technical accomplishments and architecture details."
        )
    if not suggestions:
        suggestions.append(
            "Strong alignment! Consider ordering your most relevant matched skills near the top of your resume."
        )

    return MatchResult(
        match_score=final_score,
        matched_skills=[s.title() for s in matched],
        missing_skills=[s.title() for s in missing],
        suggestions=suggestions,
    )
