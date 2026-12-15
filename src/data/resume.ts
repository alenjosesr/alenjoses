// Single source of facts for the site. Copied from Alen's resume (Dec 2026).
// Never add a phone number here: this file renders to public HTML and the PDF.

export type Role = {
  title: string;
  company: 'IBM' | 'Red Hat' | 'Comcast';
  location: string;
  start: string; // YYYY-MM
  end: string | null;
  note?: string;
  bullets: { label: string; text: string }[];
};

export type Resume = {
  name: string;
  headline: string;
  location: string;
  email: string;
  linkedin: string;
  github: string;
  summary: string;
  skills: { group: string; items: string[] }[];
  roles: Role[];
  openSource: string[];
  education: { degree: string; school: string; period: string }[];
  languages: string[];
  /** Pre-AI hardware and IoT projects, from LinkedIn. Newest first. */
  earlierBuilds: { title: string; period: string; context: string; note?: string }[];
};

export const careerStart = '2021-05';

export const resume: Resume = {
  name: 'Alen Joses R',
  headline: 'Senior AI/ML Software Engineer | Agentic AI Platforms, LLM Orchestration & Enterprise AI',
  location: 'Bengaluru, India',
  email: 'alenjosesr@gmail.com',
  linkedin: 'https://www.linkedin.com/in/alenjoses-aiml-engineer/',
  github: 'https://github.com/alenjosesr',
  summary:
    'Senior AI/ML software engineer building production-grade agentic AI platforms, LLM orchestration systems, RAG pipelines, and enterprise AI services. Hands-on experience shipping Python-based AI applications from prototype to production, including MCP/tool-calling workflows, multi-agent evaluation, guardrails, model-serving/inference infrastructure, and enterprise API integrations. Strong production ownership across architecture, stakeholder discovery, deployment, observability, live-user support, and failure troubleshooting; experienced adapting open-source AI frameworks and platform components to enterprise requirements.',
  skills: [
    { group: 'Agentic AI & Orchestration', items: ['LangGraph', 'Deep Agents', 'Multi-Agent Systems', 'Model Context Protocol (MCP)', 'A2A Protocol', 'Tool-Calling', 'Custom Agent Harnesses', 'Agent Memory', 'Control Loops'] },
    { group: 'LLMs, RAG & Inference', items: ['GPT', 'Claude', 'Llama', 'LlamaIndex', 'Azure OpenAI', 'RAG', 'Vector Search', 'Prompt Engineering', 'GPU-backed Model Serving', 'Load Balancing', 'Model Proxies'] },
    { group: 'Evaluation, Safety & Reliability', items: ['Agent/Skill Evals', 'Deterministic & LLM-Judge Evals', 'Trajectory Evaluation', 'Guardrails', 'Red Teaming', 'Prompt-Injection Defenses', 'Observability', 'Failure Handling'] },
    { group: 'Programming & Platform Engineering', items: ['Python', 'FastAPI', 'Node.js', 'REST APIs', 'Microservices', 'Async I/O', 'Kubernetes/OpenShift', 'Docker', 'CI/CD', 'GitHub Actions', 'Linux', 'Vault'] },
    { group: 'Data & Distributed Systems', items: ['PostgreSQL/pgvector', 'MongoDB', 'Oracle', 'ETL Pipelines', 'Service Registries', 'Distributed Tool Discovery', 'Vector Databases'] },
    { group: 'Enterprise Delivery & Security', items: ['Stakeholder Discovery', 'Solution Architecture', 'Production Support', 'AuthN/AuthZ', 'Machine-to-Machine Authentication', 'API Security', 'Technical Workshops'] },
  ],
  roles: [
    {
      title: 'Senior Software Engineer, AI',
      company: 'IBM',
      location: 'Bengaluru, India',
      start: '2026-10',
      end: null,
      note: 'The entire AI Factory team transitioned organizationally from Red Hat to IBM on Oct 1, 2026; continuing delivery and support for the Red Hat AI Factory platform.',
      bullets: [
        { label: 'Crafting reliable production agents', text: 'Integrated headless agent execution into AI Factory, so enterprise applications and automation flows can run agent workflows directly, without a UI. Backed it with runtime guardrails, rollback support, and end-to-end acceptance tests so agents hold up in production.' },
        { label: 'Multi-package restoration & lifecycle', text: 'Implemented multi-package restoration and rollback support across versioned agent artifacts, strengthening recovery, compatibility, and lifecycle management across platform packages.' },
        { label: 'Agent platform integration', text: 'Aligned Agent Engine, registry, MCP servers, reusable skills, subagents, and deployment flows; contributed architecture patterns for dependency blocking and unified artifact versioning across components.' },
        { label: 'Evaluation, guardrails & security', text: 'Continued building orchestration/skill evaluation, runtime input-output guardrails, and security scanning to validate tool-use correctness, reasoning trajectories, and policy compliance before production rollout.' },
        { label: 'Production engineering', text: 'Developed end-to-end acceptance tests and production troubleshooting workflows for agent/MCP integrations, partnering across platform teams to isolate failures and ship reliable fixes.' },
      ],
    },
    {
      title: 'Senior AI Engineer',
      company: 'Red Hat',
      location: 'Bengaluru, India',
      start: '2026-06',
      end: '2026-09',
      note: 'Data and AI Team (AI Factory)',
      bullets: [
        { label: 'Enterprise agent platform', text: 'Built platform capabilities for a no-code Agentic AI system spanning LangGraph/deep-agent workflows, MCP servers, reusable skills, subagents, registries, and production deployment.' },
        { label: 'Agent orchestration evaluation', text: 'Built an evaluation harness for multi-agent and MCP-based workflows, assessing tool-use correctness, reasoning trajectories, and orchestration quality prior to production deployment.' },
        { label: 'Skill lifecycle & security', text: 'Designed skill/subagent versioning for safe rollout and rollback; evaluated security-scanning approaches for MCP-specific vulnerabilities and skill publication.' },
        { label: 'Open-source evaluation integration', text: 'Researched NVIDIA Skill Spector and integrated the approach into the evaluator framework to strengthen repeatable skill quality assessment.' },
        { label: 'Loop Engineering', text: 'Authored a framework for safe, observable, repeatable agent control loops with evaluation, tool governance, traceability, and human-in-the-loop controls; adopted as a team engineering focus.' },
      ],
    },
    {
      title: 'Senior AI Engineer',
      company: 'Comcast',
      location: 'Chennai, India',
      start: '2025-04',
      end: '2026-05',
      bullets: [
        { label: 'Enterprise agentic reference architecture', text: 'Architected a reusable pattern integrating MCP, A2A, LangGraph, and tool-calling for tool-augmented multi-agent systems; led workshops to onboard engineers onto the standard.' },
        { label: 'LLM serving & inference platform', text: 'Engineered production inference workflows spanning GPU-backed model serving, load balancing, machine-to-machine authentication, traceability, and observability; also integrated Azure OpenAI for managed LLM inference.' },
        { label: 'Custom agent harness', text: 'Built a purpose-built Python harness for dynamic planning, context optimization, tool selection, and multi-step reasoning, improving production latency and reasoning quality for operational workflows.' },
        { label: 'Embedded enterprise delivery', text: 'Worked as an internal technical consultant across 5–6 business organizations, conducting discovery, translating requirements into AI solutions, integrating with enterprise systems, and presenting architecture to technical and non-technical stakeholders.' },
        { label: 'MCP registry & production reliability', text: 'Engineered dynamic tool discovery, versioning, capability advertisement, and health monitoring across services; implemented guardrails, prompt-injection defenses, and red-team evaluation loops.' },
      ],
    },
    {
      title: 'AI Engineer II',
      company: 'Comcast',
      location: 'Chennai, India',
      start: '2023-04',
      end: '2025-03',
      bullets: [
        { label: 'Autonomous triage (ART)', text: 'Designed and deployed a GenAI triage agent that analyzed production tickets, reasoned over contextual data, and proposed remediation, resolving 200+ customer-impacting incidents through AI-assisted automation.' },
        { label: 'AI insights platform', text: 'Built an agentic analytics workflow over network incidents and telemetry, reducing analyst investigation time from roughly two weeks to under a minute.' },
        { label: 'RAG pipelines', text: 'Implemented grounded retrieval over structured and semi-structured operational data using vector storage, contextual retrieval, and evaluation loops for hallucination-resistant responses.' },
        { label: 'In-house orchestration library', text: 'Developed a lightweight Python alternative to LangChain for structured tool invocation, context injection, agent memory, and multi-step reasoning.' },
      ],
    },
    {
      title: 'Software Development Engineer 1 / DevOps Engineer',
      company: 'Comcast',
      location: 'Chennai, India',
      start: '2021-05',
      end: '2023-03',
      bullets: [
        { label: 'Production platform engineering', text: 'Managed 50+ ETL pipelines, reduced failures by 20%, and built scalable Python services and automation integrated with production operational workflows.' },
      ],
    },
  ],
  openSource: [
    'LlamaIndex: contributed configurable authentication headers for secured Ollama integration (PR #18012).',
    'Contributed Anthropic proxy support for corporate model endpoints in Red Hat AI tooling.',
  ],
  education: [
    { degree: 'M.Tech, Data Science and Engineering', school: 'BITS Pilani (WILP)', period: 'Oct 2022 – Oct 2024' },
    { degree: 'B.E., Electronics and Instrumentation Engineering', school: 'Saveetha Engineering College', period: 'Jan 2017 – Dec 2021' },
  ],
  languages: ['English (Proficient)', 'Tamil (Native)', 'Telugu (Beginner)'],
  earlierBuilds: [
    { title: 'Gesture recognition with AI/ML and IoT', period: '2022', context: 'Comcast' },
    { title: 'Kitchen automation', period: '2022', context: 'Comcast' },
    { title: 'Indoor GPS tracker', period: '2021', context: 'Comcast' },
    { title: 'Versatile Land Rover', period: '2020–2021', context: 'Saveetha Engineering College', note: 'A rover inspired by NASA’s Curiosity and Perseverance, with about 20 sensors logging environmental data to the cloud, built to cross uneven ground for surveillance, disaster response and mining.' },
    { title: 'Smart car parking system', period: '2019', context: 'Saveetha Engineering College', note: 'Fully automated vehicle parking.' },
    { title: 'Bio-medical waste management', period: '2019', context: 'Saveetha Engineering College', note: 'Microwave-radiation treatment for bio-medical waste.' },
  ],
};
