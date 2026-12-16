---
title: An enterprise agentic reference architecture and MCP registry
summary: A reusable pattern for tool-augmented multi-agent systems with MCP, A2A and LangGraph, plus the registry, inference platform and guardrails to run it in production.
role: Senior AI Engineer
company: Comcast
period: Apr 2025 – May 2026
tags: [mcp, a2a, langgraph, guardrails, inference]
metrics:
  - { value: '5–6', label: 'business organizations supported' }
  - { value: 'MCP + A2A', label: 'standardized in one reference pattern' }
order: 4
featured: false
---

## The problem

Once several teams start building agents, each one invents its own way to wire up tools, talk to other agents, authenticate and observe what happened. That doesn't scale. Engineers need one standard way to build tool-augmented multi-agent systems, and the platform under it has to be reliable.

## What I built

- **A reference architecture** that brings together MCP, A2A, LangGraph and tool-calling into one reusable pattern for multi-agent systems. I led workshops to onboard engineers onto it.
- **An MCP registry** with dynamic tool discovery, versioning, capability advertisement and health monitoring across services.
- **An LLM serving and inference platform** covering GPU-backed model serving, load balancing, machine-to-machine authentication, traceability and observability. It also integrates Azure OpenAI for managed inference.
- **A custom agent harness** in Python for dynamic planning, context optimization, tool selection and multi-step reasoning, which improved production latency and reasoning quality for operational workflows.

## Keeping it safe

Agents that call tools are an attack surface. I implemented guardrails, prompt-injection defenses and red-team evaluation loops as part of the platform rather than as an afterthought. (That's also why the first game on this site is [Spot the Injection](/play/spot-the-injection/).)

## Working with the business

I worked as an internal technical consultant across **5–6 business organizations**. That meant running discovery, translating requirements into AI solutions, integrating with enterprise systems, and presenting the architecture to both technical and non-technical stakeholders.
