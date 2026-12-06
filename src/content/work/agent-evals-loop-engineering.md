---
title: Agent evaluation and Loop Engineering at AI Factory
summary: An evaluation harness for multi-agent and MCP workflows, and a framework for safe, observable agent control loops, built for Red Hat's AI Factory platform.
role: Senior AI Engineer → Senior Software Engineer, AI
company: Red Hat / IBM
period: Jun 2026 – Present
tags: [evals, mcp, guardrails, agent platforms]
metrics:
  - { value: 'Trajectories', label: 'evaluated, not just final answers' }
  - { value: 'Team-wide', label: 'adoption of Loop Engineering' }
order: 4
featured: false
---

## The problem

AI Factory is a no-code agentic AI platform. It spans LangGraph and deep-agent workflows, MCP servers, reusable skills, subagents, registries and production deployment. When users can assemble agents themselves, the platform has to answer a hard question before anything ships: is this agent actually doing the right thing, for the right reasons?

## Evaluating agents properly

I built an **evaluation harness for multi-agent and MCP-based workflows**. It checks more than the final output:

- **tool-use correctness**: did the agent call the right tools with the right arguments?
- **reasoning trajectories**: was the path to the answer sound?
- **orchestration quality**: did the agents coordinate sensibly?

I researched NVIDIA Skill Spector and brought its approach into the evaluator framework to make skill quality assessment repeatable. Since the move to IBM, I've continued this work with runtime input-output guardrails and security scanning, so tool use, trajectories and policy compliance are validated before production rollout.

## Loop Engineering

Agents run in loops: plan, act, observe, repeat. I wrote **Loop Engineering**, a framework for agent control loops that are safe, observable and repeatable. It covers evaluation, tool governance, traceability and human-in-the-loop controls, and the team adopted it as an engineering focus.

## Lifecycle and integration

- Designed skill and subagent versioning for safe rollout and rollback.
- Implemented multi-package restoration and rollback across versioned agent artifacts.
- Integrated headless agent execution, so downstream applications can invoke agent workflows without a UI.
- Built end-to-end acceptance tests and troubleshooting workflows for agent/MCP integrations.
