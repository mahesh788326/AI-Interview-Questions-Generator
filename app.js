const form = document.querySelector("#generatorForm");
const questionList = document.querySelector("#questionList");
const resultTitle = document.querySelector("#resultTitle");
const summaryStrip = document.querySelector("#summaryStrip");
const copyBtn = document.querySelector("#copyBtn");
const downloadBtn = document.querySelector("#downloadBtn");
const themeToggle = document.querySelector("#themeToggle");

let currentQuestions = [];

const questionBank = {
  technical: [
    "Explain how you would use {skill} to solve a common problem faced by a {role}.",
    "What tradeoffs would you consider before choosing {skill} for a production system?",
    "How do you debug a difficult issue related to {skill}?",
    "Describe the most important fundamentals of {skill} that a {experience} candidate should know.",
    "What performance, security, or maintainability concerns come up when using {skill}?"
  ],
  behavioral: [
    "Tell me about a time you had to learn {skill} quickly for a project.",
    "Describe a situation where you disagreed with a teammate about a technical decision.",
    "How do you communicate progress when a task is blocked or unclear?",
    "Give an example of receiving feedback and changing your approach.",
    "Tell me about a project where your work had measurable impact."
  ],
  scenario: [
    "A production issue appears after a release involving {skill}. What steps do you take first?",
    "Your team has two days to deliver a feature for a {role} project. How do you prioritize?",
    "A stakeholder asks for a solution that increases technical debt. How do you respond?",
    "You inherit a poorly documented codebase using {skill}. What is your first week plan?",
    "A candidate solution works locally but fails in staging. How would you investigate?"
  ],
  coding: [
    "Write a small function or component that demonstrates a practical use of {skill}.",
    "Design a data structure for tracking interview questions by role, type, and difficulty.",
    "Implement validation for a form that collects role, skills, and question count.",
    "Given a list of questions, write logic to group them by type and difficulty.",
    "Create a simple scoring function that ranks questions by relevance to {role}."
  ]
};

const rubrics = {
  easy: "Look for clear fundamentals, direct examples, and concise communication.",
  medium: "Look for tradeoff awareness, structured reasoning, and practical experience.",
  hard: "Look for depth, edge cases, system thinking, and evidence from real projects."
};

const roundFocus = {
  screening: "communication, motivation, and baseline role fit",
  technical: "hands-on skill depth and problem solving",
  managerial: "ownership, collaboration, and decision making",
  final: "judgment, values alignment, and seniority signal"
};

function parseSkills(value) {
  return value
    .split(/,|\n/)
    .map((skill) => skill.trim())
    .filter(Boolean);
}

function getSelectedTypes() {
  return [...form.querySelectorAll("input[name='types']:checked")].map((input) => input.value);
}

function titleCase(value) {
  return value.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

function fillTemplate(template, context) {
  return template
    .replaceAll("{skill}", context.skill)
    .replaceAll("{role}", context.role)
    .replaceAll("{experience}", context.experienceLabel);
}

function buildQuestion(index, type, context) {
  const templates = questionBank[type];
  const template = templates[index % templates.length];
  const skill = context.skills[index % context.skills.length] || context.role;
  const text = fillTemplate(template, { ...context, skill });

  return {
    id: index + 1,
    type,
    difficulty: context.difficulty,
    skill,
    text,
    hints: `${rubrics[context.difficulty]} Focus this ${context.roundLabel.toLowerCase()} question on ${roundFocus[context.round]}.`
  };
}

function generateQuestions(data) {
  const questions = [];
  let index = 0;

  while (questions.length < data.count) {
    for (const type of data.types) {
      if (questions.length >= data.count) break;
      questions.push(buildQuestion(index, type, data));
      index += 1;
    }
  }

  return questions;
}

function renderSummary(data) {
  summaryStrip.innerHTML = [
    data.experienceLabel,
    data.difficultyLabel,
    data.roundLabel,
    `${data.count} questions`
  ]
    .map((item) => `<span class="pill">${item}</span>`)
    .join("");
}

function renderQuestions(questions) {
  if (!questions.length) {
    questionList.innerHTML = '<p class="empty-note">Choose at least one question type to generate a set.</p>';
    return;
  }

  questionList.innerHTML = questions
    .map(
      (question) => `
        <li class="question-card">
          <div class="question-meta">
            <span class="tag">${question.type}</span>
            <span class="tag">${question.difficulty}</span>
            <span class="tag">${question.skill}</span>
          </div>
          <p class="question-text">${question.text}</p>
          <p class="answer-hints">${question.hints}</p>
        </li>
      `
    )
    .join("");
}

function getFormData() {
  const data = new FormData(form);
  const role = data.get("role").trim();
  const experience = data.get("experience");
  const difficulty = data.get("difficulty");
  const round = data.get("interviewRound");

  return {
    role,
    skills: parseSkills(data.get("skills")),
    experience,
    difficulty,
    round,
    types: getSelectedTypes(),
    count: Number(data.get("questionCount")),
    experienceLabel: titleCase(experience.replace("mid", "mid level").replace("entry", "entry level").replace("senior", "senior level")),
    difficultyLabel: titleCase(difficulty),
    roundLabel: titleCase(round.replace("final", "final round"))
  };
}

function refresh() {
  const data = getFormData();
  currentQuestions = data.types.length ? generateQuestions(data) : [];
  resultTitle.textContent = `${data.role} Interview`;
  renderSummary(data);
  renderQuestions(currentQuestions);
}

function asPlainText() {
  const title = resultTitle.textContent;
  const questions = currentQuestions
    .map((question) => `${question.id}. [${question.type}] ${question.text}\n   Rubric: ${question.hints}`)
    .join("\n\n");

  return `${title}\n\n${questions}`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  refresh();
});

copyBtn.addEventListener("click", async () => {
  if (!currentQuestions.length) return;
  await navigator.clipboard.writeText(asPlainText());
  copyBtn.textContent = "Copied";
  setTimeout(() => {
    copyBtn.textContent = "Copy";
  }, 1300);
});

downloadBtn.addEventListener("click", () => {
  if (!currentQuestions.length) return;
  const blob = new Blob([asPlainText()], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "interview-questions.txt";
  link.click();
  URL.revokeObjectURL(url);
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
});

refresh();
