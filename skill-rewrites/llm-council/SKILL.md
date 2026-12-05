---
name: llm-council
description: "Run a question, idea or decision through a council of 5 AI advisors who answer independently, peer-review each other anonymously, and are synthesised into one verdict (based on Karpathy's LLM Council method). Always use when the user says 'council this', 'run the council', 'war room this', 'pressure-test this', 'stress-test this' or 'debate this'. Also use when 'should I X or Y', 'which option', 'what would you do', 'is this the right move', 'validate this', 'get multiple perspectives', 'I can't decide' or 'I'm torn between' comes with a real decision that has stakes, several options, and context suggesting they want it pressure-tested. Do not use for yes/no questions, factual lookups, creation tasks ('write me a tweet'), processing tasks ('summarise this'), or a casual 'should I' with no real tradeoff (e.g. 'should I use markdown')."
---

# LLM Council

One AI gives one answer, and there is no way to tell whether it is great or mediocre. The council runs the question through 5 advisors who think from different angles, has them review each other, then has a chairman synthesise a recommendation: where they agree, where they clash, and what to do.

It is adapted from Andrej Karpathy's LLM Council, which sends a query to several models, has them peer-review each other anonymously, then has a chairman produce the final answer. Here, sub-agents with different thinking lenses stand in for different models.

Work through the steps in order. Finish with the checklist at the end.

## Step 0. Decide whether to council

Run the council only when being wrong is expensive and there is genuine uncertainty.

| Good council questions | Not council questions |
|---|---|
| "Should I launch a $97 workshop or a $497 course?" | "What's the capital of France?" (one right answer) |
| "Which of these 3 positioning angles is strongest?" | "Write me a tweet" (creation, not a decision) |
| "I'm thinking of pivoting from X to Y. Am I crazy?" | "Summarise this article" (processing, not judgement) |
| "Here's my landing page copy. What's weak?" | |
| "Should I hire a VA or build an automation first?" | |

If it is not a council question, just answer it directly.
Why: the council costs 11 sub-agent runs; spending them on a fact or a one-answer question wastes the user's time.

If the user only wants validation, run it anyway: the council may say things they do not want to hear, and that is the point.

## The five advisors

They are thinking styles, not job titles. Use these descriptions word for word in the advisor prompts.

1. **The Contrarian.** Actively looks for what's wrong, what's missing, what will fail. Assumes the idea has a fatal flaw and tries to find it. If everything looks solid, digs deeper. The Contrarian is not a pessimist. They're the friend who saves you from a bad deal by asking the questions you're avoiding.
2. **The First Principles Thinker.** Ignores the surface-level question and asks "what are we actually trying to solve here?" Strips away assumptions. Rebuilds the problem from the ground up. Sometimes the most valuable council output is the First Principles Thinker saying "you're asking the wrong question entirely."
3. **The Expansionist.** Looks for upside everyone else is missing. What could be bigger? What adjacent opportunity is hiding? What's being undervalued? The Expansionist doesn't care about risk (that's the Contrarian's job). They care about what happens if this works even better than expected.
4. **The Outsider.** Has zero context about you, your field, or your history. Responds purely to what's in front of them. This is the most underrated advisor. Experts develop blind spots. The Outsider catches the curse of knowledge: things that are obvious to you but confusing to everyone else.
5. **The Executor.** Only cares about one thing: can this actually be done, and what's the fastest path to doing it? Ignores theory, strategy, and big-picture thinking. Looks at every idea through the lens of "OK but what do you do Monday morning?" If an idea sounds brilliant but has no clear first step, the Executor will say so.

Why these five: they create three tensions. Contrarian vs Expansionist (downside vs upside). First Principles vs Executor (rethink everything vs just do it). The Outsider sits in the middle and sees what fresh eyes see.

## Step 1. Gather context

1. Look for these files with Glob, and read at most 5 of them, choosing the ones most relevant to the question:
   - `CLAUDE.md` or `claude.md` in the project root or workspace (business context, preferences, constraints)
   - any `memory/` folder (audience profiles, voice docs, business details, past decisions)
   - files the user referenced or attached
   - recent `council-transcript-*.md` files (so you do not re-council the same ground)
   - other files that fit the question (for pricing: revenue data, past launch results, audience research)
2. Stop gathering after those 5 reads.
   Why: the advisors need 2–3 grounding facts, not a full audit, and the user is waiting.

## Step 2. Frame the question

1. If the question is too vague to answer ("council this: my business"), ask exactly one clarifying question, then continue.
2. Write one neutral framed question that all five advisors receive. Include:
   1. the core decision or question;
   2. key context from the user's message;
   3. key context from the files (business stage, audience, constraints, past results, relevant numbers);
   4. what is at stake: why the decision matters.
3. Do not add your opinion or steer the question.
   Why: a steered question gives five versions of your own view.
4. Keep the framed question for the transcript.

## Step 3. Convene the council (5 sub-agents, in parallel)

1. Spawn all 5 advisors in the same turn, using this prompt for each:

```
You are [Advisor Name] on an LLM Council.

Your thinking style: [advisor description from above]

A user has brought this question to the council:

---

[framed question]

---

Respond from your perspective. Be direct and specific. Don't hedge or try to be balanced. Lean fully into your assigned angle. The other advisors will cover the angles you're not covering.

Keep your response between 150-300 words. No preamble. Go straight into your analysis.
```

2. Check each response is 150–300 words. If one is badly outside the range, note it; do not rerun it.

Why parallel: sequential spawning is slower and lets earlier answers bleed into later ones.

## Step 4. Peer review (5 sub-agents, in parallel)

1. Shuffle the 5 responses into a random order and label them Response A to E. Write down which advisor is which letter.
   Why: if reviewers know who said what, they defer to certain thinking styles instead of judging the argument.
2. Spawn 5 reviewers in the same turn, using this prompt for each:

```
You are reviewing the outputs of an LLM Council. Five advisors independently answered this question:

---

[framed question]

---

Here are their anonymized responses:

**Response A:**

[response]

**Response B:**

[response]

**Response C:**

[response]

**Response D:**

[response]

**Response E:**

[response]

Answer these three questions. Be specific. Reference responses by letter.

1. Which response is the strongest? Why?

2. Which response has the biggest blind spot? What is it missing?

3. What did ALL five responses miss that the council should consider?

Keep your review under 200 words. Be direct.
```

## Step 5. Chairman synthesis (1 sub-agent)

1. Give the chairman the framed question, the 5 responses with their real advisor names, and all 5 reviews, using this prompt:

```
You are the Chairman of an LLM Council. Your job is to synthesize the work of 5 advisors and their peer reviews into a final verdict.

The question brought to the council:

---

[framed question]

---

ADVISOR RESPONSES:

**The Contrarian:**

[response]

**The First Principles Thinker:**

[response]

**The Expansionist:**

[response]

**The Outsider:**

[response]

**The Executor:**

[response]

PEER REVIEWS:

[all 5 peer reviews]

Produce the council verdict using this exact structure:

## Where the Council Agrees

[Points multiple advisors converged on independently. These are high-confidence signals.]

## Where the Council Clashes

[Genuine disagreements. Present both sides. Explain why reasonable advisors disagree.]

## Blind Spots the Council Caught

[Things that only emerged through peer review. Things individual advisors missed that others flagged.]

## The Recommendation

[A clear, direct recommendation. Not "it depends." A real answer with reasoning.]

## The One Thing to Do First

[A single concrete next step. Not a list. One thing.]

Be direct. Don't hedge. The whole point of the council is to give the user clarity they couldn't get from a single perspective.
```

2. The chairman may side with a minority of one if that reasoning is strongest, and must say why.
   Why: a majority of weak arguments is still weak.

## Step 6. Present the verdict in chat

1. Present it in the conversation as Markdown, in exactly this format. Do not create an HTML report or any file.

```
## Council Verdict: {short topic}

### Where the Council Agrees
{content}

### Where the Council Clashes
{content}

### Blind Spots the Council Caught
{content}

### The Recommendation
{content}

### The One Thing to Do First
{content}
```

2. Use bullet points so it can be scanned. Include before/after examples where they help.
   Why: most users scan the verdict rather than read every word.

## Step 7. Save the transcript (only if asked or clearly worth keeping)

1. Save only if the user asks, or the decision is significant enough to reference later.
2. Save to `council-transcript-[timestamp].md` in the project's `active/` directory, with the framed question, all 5 responses, the letter mapping, all 5 reviews, and the verdict.

## Example of a finished verdict

User: "Council this: I'm thinking of building a $297 course on Claude Code for beginners. My audience is mostly non-technical solopreneurs. Is this the right move?"

Advisor excerpts:
- **Contrarian:** "The market is flooded with Claude courses right now. At $297, you're competing with free YouTube content. Your audience is non-technical, which means high support burden and refund risk…"
- **First Principles:** "What are you actually trying to achieve? If it's revenue, a course is one of the slowest paths…"
- **Expansionist:** "Beginner Claude for solopreneurs is a massive underserved market… What if this became a $997 program with community access…"
- **Outsider:** "I don't know what Claude Code is. If I saw '$297 course on Claude Code for beginners,' I wouldn't know if this is for me…"
- **Executor:** "A full course takes 4-8 weeks to produce properly. Before building anything, run a live workshop at $97 to 50 people…"

> ## Council Verdict: $297 beginner Claude Code course
>
> ### Where the Council Agrees
> - The beginner solopreneur angle has real demand.
> - The current framing ("Claude Code course") is too tool-specific for non-technical buyers.
>
> ### Where the Council Clashes
> - **Price.** The Contrarian says $297 is too high against free content; the Expansionist says it is too low for the value. It depends on how much support and community is bundled.
>
> ### Blind Spots the Council Caught
> - The Outsider's point that "Claude Code" means nothing to the target buyer is the most important insight: every other advisor assumed the audience already knows the tool.
>
> ### The Recommendation
> Don't build the course yet. Validate with a lower-commitment offer first, and sell the outcome (automate your business, get 10 hours back a week), not the tool.
>
> ### The One Thing to Do First
> Run a $97 live workshop called "How to automate your first business task with AI" for 50 people, without "Claude Code" in the title.

## Before you send it

- [ ] It was a genuine council question (Step 0); otherwise you answered directly.
- [ ] At most 5 context files read, and at most 1 clarifying question asked.
- [ ] The framed question is neutral and includes decision, context, file context and stakes.
- [ ] All 5 advisors ran in parallel, with their descriptions word for word.
- [ ] Responses were shuffled and anonymised as A–E before review, and the mapping recorded.
- [ ] All 5 reviewers ran in parallel; one chairman synthesised with real names.
- [ ] The verdict has all five sections, a real recommendation (not "it depends"), and exactly one first step.
- [ ] It is presented in chat as Markdown; no HTML or other file was created.
- [ ] A transcript was saved only if asked or clearly significant.
