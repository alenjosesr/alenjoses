---
title: ART, an autonomous triage agent for production tickets
summary: A GenAI agent that read production tickets, reasoned over context, and proposed fixes. It resolved 200+ customer-impacting incidents.
role: AI Engineer II
company: Comcast
period: Apr 2023 – Mar 2025
tags: [agents, genai, incident response, rag]
metrics:
  - { value: '200+', label: 'customer-impacting incidents resolved' }
order: 1
featured: true
---

## The problem

Production tickets arrive with partial information. Before anyone can fix anything, an engineer has to work out what the ticket is really about, pull in the surrounding context, and decide on a remediation. That triage step is repetitive, slow when queues are long, and exactly where customer impact keeps growing while people search for context.

## What I built

ART (autonomous triage) is a GenAI triage agent. For each production ticket, it:

- reads and interprets the ticket,
- reasons over the contextual data around it, and
- proposes a remediation for an engineer to act on.

The goal was not to replace the on-call engineer. It was to hand them a reasoned starting point instead of a blank page.

## How it works

ART is built as an agent rather than a single prompt: it gathers context, reasons over it, and produces a proposal an engineer can check before acting.

In the same role I also built the pieces this kind of agent depends on:

- RAG pipelines for grounded retrieval over operational data, with evaluation loops for hallucination-resistant responses, and
- a lightweight in-house orchestration library, a Python alternative to LangChain for structured tool invocation, context injection, agent memory and multi-step reasoning.

## Outcome

ART was deployed to production and resolved **200+ customer-impacting incidents** through AI-assisted automation. The lesson I took into later work: put the model where the reasoning is, ground it in real data, and keep a human able to verify the result.
