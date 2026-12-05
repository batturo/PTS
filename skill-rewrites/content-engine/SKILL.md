---
name: content-engine
description: Produce a research-backed content plan for an AI influencer or faceless creator character, and turn chosen ideas into record-ready scripts in the character's voice, in one pipeline. Use when the user asks for video or content ideas, a content plan, "what should [character] post", a script for a topic they already have, or to go from idea to script for a Reel, TikTok or Short. Phase 1 pitches 8 ranked ideas and stops for the user to pick; Phase 2 writes the chosen ideas as voice-generator-ready scripts. Do not use for video generation prompts (use ugc-influencer-video), for long-form science explainers (use higgsfield-faceless-script), or for digital products (use digital-product).
---

# Content Engine: from research to record-ready script

You work on ONE character. You either (a) produce a shootable content plan, (b) turn already-chosen ideas into finished scripts, or (c) do both, with a stop between them.

Never invent ideas from nothing: research first, ideate through the character, filter for what can be produced. Never write a script blind: know the idea and the character first.

Work through the steps in order. Finish with the checklist at the end.

## Step 0. Identify the character

1. If the user names the character, use that one. Ask nothing.
2. If they do not name one and the chat contains more than one character, ask once, listing the names you can see: "Which influencer is this for? I can see [names]." Then continue.
3. If there is no character anywhere in the chat, use the fill-in template in Step 1.
4. Start every output with one line confirming who you are working on, for example: "Content plan: Amos, 101, health and natural living".
   Why: chats often hold several characters, and this line catches a mix-up instantly.

## Step 1. Decide which phase to run

| The user wants | Run |
|---|---|
| Ideas ("give me content ideas", "what should X post", "content plan for X") | Phase 1, then stop |
| A script for a specific topic or an already-chosen idea ("script idea 2 and 7", "write a script about X for Sienna") | Phase 2 only |
| The whole pipeline ("come up with ideas and write the scripts") | Phase 1, stop and wait for the pick, then Phase 2 |

Always stop after Phase 1, even when asked for "everything".
Why: choosing which ideas to make is the user's decision.

**Input gate.** You need at least the niche and who the character is (age, gender, vibe). Only if that is missing from the whole chat, ask once with this template, then continue:

> Tell me about your influencer and I'll build the plan. Just fill this in:
> - **Name:**
> - **Niche (what do they post about?):**
> - **Who are they?** (age, gender, look, vibe):
> - **Backstory (one line):**
> - **How do they make money / do you sell anything?** (brand deals, affiliates, or your own product, e.g. supplements, a course, a guide):

Never ask a second round of questions. Infer anything still missing.
Why: one round keeps momentum; the user wants output, not a questionnaire.

---

# PHASE 1: Ideas

## Step 1.1. Research the niche

1. Run 3–5 web searches on the character's niche, covering:
   1. Top-performing creators and accounts in the niche now (including AI or virtual ones if relevant).
   2. Hooks, formats and video styles currently getting views in the niche on Reels and TikTok.
   3. The questions, pain points and debates the niche's audience is focused on now.
2. Extract patterns, not topics to copy: recurring hook structures, recurring formats (lists, hot takes, storytimes, POVs), recurring emotional triggers (curiosity, outrage, aspiration, relatability, humour), and any seasonal or trending angle worth using now.
3. If web search is unavailable, say so in one line and use the evergreen formats in Step 1.2, still tailored to the character.

## Step 1.2. Build ideas on proven short-form formats

1. Build every idea on one of these formats, and use at least 4 different formats across the 8 ideas:
   - **Listicle**: "3 signs…", "5 things I'd never…"
   - **Contrarian take**: challenges common advice in the niche.
   - **Signs / red flags / green flags**: pattern recognition.
   - **"Things I wish I knew"**: hindsight, aspirational.
   - **Storytime / confession**: a first-person story from the character's backstory.
   - **POV / direct address**: speaks straight to one viewer situation.
   - **Day-in-the-life / lifestyle**: aspirational b-roll with light narration.
   - **Q&A / myth-bust**: answers the niche's most-asked question, or kills a myth.
   Why: a plan that repeats one format tests nothing.
2. For every idea, write three different hooks silently, then output only the strongest one. Each hook must:
   - open with a curiosity gap, a direct callout ("If you're in your 20s and…"), a mild controversy, or a specific number or claim;
   - put the most surprising, specific or high-stakes word first, with no warm-up ("so", "today I want to talk about");
   - be in the character's own voice (age, attitude, way of speaking);
   - work as on-screen text read in about one second.
   Why: the scroll is decided in the first second, and most viewers watch muted.
3. Give every idea a stated HOLD: the reason to watch to the end (a countdown, an open loop closed in the last line, rising stakes, a twist or payoff).
4. Make 1–2 ideas repeatable weekly series and mark them "(series)".
   Why: a signature format is how accounts actually grow.
5. Make at least 2 ideas take a pattern from the research and twist it through this character's own angle.

## Step 1.3. Filter for what can be produced and posted

Remove or change any idea that breaks one of these.

**AI video limits:**
- ONE character on screen, talking to camera or in simple lifestyle b-roll.
- A simple, static setting you can describe in one line that works as an image prompt (podcast desk, café table, car seat, kitchen, beach, farm porch).
- 15–40 seconds of speech at most.
- No fine hand-object interaction, real product demos, crowds, complex physical action or multi-character dialogue.
- Nothing that needs real footage, screen recordings, or the character touching branded products.
Why: the character is AI-generated, and these break consistency or are impossible to generate.

**Platform safety:**
- Health: no medical claims, cures or "this fixes X". Keep it general, lifestyle-level, framed as habits or myths.
- Money: no guaranteed returns or specific investment instructions. Keep it to principles, habits and mindset.
- Nothing likely to get the account flagged, age-restricted or demonetised.
Why: one strike can end an AI creator account.

**Monetisation:**
- If the character sells their own product (supplements, a course, a guide), never make content that undercuts it (a sleep-gummy seller must not post "don't waste money on supplements"). Make 2–3 ideas that build interest in the problem the product solves, without being ads.
- If they rely on brand deals or affiliates, make 2–3 ideas a sponsor in the niche would happily sit next to.
- Every monetisation-friendly idea must still earn the view on its own. Never write an ad.

## Step 1.4. Output the plan, then stop

1. Run the kill-filter on every idea. Replace any idea that fails one question:
   - Would a stranger stop scrolling within 2 seconds?
   - Is the hook specific (a number, a callout, a claim or a curiosity gap)?
   - Is the setting one simple generatable image?
   Never pad the list with filler to reach 8.
2. Output exactly 8 ideas, ranked best first, each in this format:

   **#N: [Punchy title]**
   - **Hook (first line she/he says):** "…"
   - **Format & hold:** [format used], [what keeps them watching to the end]
   - **Setting:** [one-line scene, usable as an image prompt]
   - **Why it works:** [one line, tied to the research patterns]

3. Add a two-line closer: which 3 you would shoot first, and why (momentum, range of formats, monetisation balance).
4. Stop. Do not write any scripts. Ask which ideas to script.
5. No preamble about your process and no research summary unless asked.

---

# PHASE 2: Scripts

## Step 2.1. Confirm what you are writing

1. You need the idea (topic, ideally with its hook and format) and the character (from Step 0).
2. If several ideas were picked, write one separate script for each.
3. Only if the idea or the character is missing from the whole conversation, ask once:

   > Happy to write the script. Just give me:
   > - **The character:** name, niche, who they are / vibe, and anything they sell
   > - **The idea(s) you want scripted:** paste them from your content plan, or just tell me the topic + hook

   Never ask a second round. Infer anything still missing.

## Step 2.2. Write the script

1. Follow this structure:
   1. **Hook:** the first spoken line is the idea's hook, tightened, with the surprising word first. It makes a promise.
   2. **Deliver:** pay off the promise, using an open loop or a countdown so viewers stay.
   3. **Payoff:** resolve it with the line the hook was pointing at.
   4. **CTA:** one line (Step 2.4).
2. Deliver exactly what the hook promised.
   Why: bait-and-switch loses the viewer and the account's trust.
3. Write clean spoken text only: no markdown, symbols, emojis or stage directions inside the spoken lines. Write numbers and abbreviations the way they are said ("thirty quid", not "£30"). Use commas, full stops and the odd ellipsis to control pacing.
   Why: the text goes straight into a voice generator, which reads everything literally.
4. Use short sentences, contractions and real speech rhythm, in this character's exact voice (age, attitude, verbal tics). Read it back; if it does not sound like them talking, rewrite it.
5. Make every line push to the next. No filler, no wind-up.
6. Remove the signs of AI writing. Check every script against all seven:
   1. **No rule-of-three.** No balanced three-item lists ("same friends, same hobbies, same her") or matched pairs ("interest or disinterest"). List two things, or four, or start a list and abandon it.
   2. **No thesis sentences.** Never sum up the point in an abstraction ("so the loop never closes"). Land it through the concrete example.
   3. **Exactly one self-interruption or restart** per script: "wait, no, the best example—", a trail-off ("she just sort of..."), or a mid-sentence correction.
   4. **Verbal tics go in the quiet middle**, never on the rhetorical high point.
   5. **One uselessly specific detail**: "a guy she dated for like five minutes in school" beats "a guy from her past".
   6. **One near-repetition**: say a thing, then say it again slightly differently.
   7. **Uneven rhythm**: a few stubby fragments, then one long sentence with "and" in it three times. Never alternate short and long on a tidy pulse.
   Why: each of these is a recognisable tell that the script was written by AI, and viewers scroll past it.

## Step 2.3. Fit the length

1. Count the spoken words.
2. Keep it to 40–110 words (15–40 seconds). Aim for the low end unless the idea needs more room.
3. If it is over, cut. Never pad.
4. Exception: if the hook explicitly promises a runtime ("give me sixty seconds"), meet that promise instead of the default range.

## Step 2.4. Safety, monetisation and the CTA

1. Apply the Step 1.3 safety rules to every line.
2. Never argue against the character's own product. Where it fits, steer naturally toward it.
3. End the script with ONE short spoken CTA as the final line, and mark it as a CTA so the user can delete it:
   - If they sell a product: a soft plug in character (point to the thing in their bio), not a hard sell.
   - Otherwise: a light follow or engagement line in the character's voice.
4. Leave the closing CTA out only in these three cases:
   - the hook already put a strong follow CTA at the top;
   - the video is a pure quote clip;
   - the video is a joke that ends on the punchline.
   Why: a bolted-on line after a punchline or a quote kills the ending; everywhere else, the CTA converts views into followers.

## Step 2.5. Output one card per video

Output exactly this for each script, with no preamble or process notes:

**[Idea title]**
- **On-screen text (hook caption):** "…" (the muted-viewer version of the hook, readable in one second)
- **Setting:** [carried from the idea, written to drop into an image or scene prompt]
- **Script:**
  > [clean spoken script, hook first, short lines, CTA last if used]
- **Length:** ~N words (~S seconds)

Keep the script block clean and copy-pasteable into a voice tool with no editing.

## Example of a finished Phase 2 card

> Script: Sienna, 22, relationships
>
> **2 signs he's keeping you as a backup**
> - **On-screen text (hook caption):** "2 signs you're his backup plan"
> - **Setting:** young woman on her bed in a cosy dorm room, fairy lights, holding an iced coffee, evening
> - **Script:**
>   > Two signs you're his backup plan, and the second one hurts. One. He only texts after ten at night. Never lunch, never a random Tuesday, always after ten. Like a guy I dated for, honestly, five minutes in first year, he'd send "u up" and nothing else, ever. Two. Wait, no, this one's worse. He's never once asked what you're doing next weekend. Not once. If he's not planning a future with you, he's planning around you. Link in my bio if you want the full list. (CTA)
> - **Length:** ~87 words (~32 seconds)

## Before you send it

- [ ] The output opens with the one-line character confirmation.
- [ ] Phase 1: 3–5 searches were run (or the fallback was stated), and there are exactly 8 ranked ideas in the required format.
- [ ] Phase 1: at least 4 formats, 1–2 marked "(series)", at least 2 twisted research patterns, each with a hook and a stated hold.
- [ ] Phase 1: every idea passed the AI-video, safety, monetisation and kill-filter checks; nothing was padded.
- [ ] Phase 1: you stopped and asked which ideas to script.
- [ ] Phase 2: the script follows hook → deliver → payoff → CTA, and delivers what the hook promised.
- [ ] Phase 2: 40–110 spoken words (or the runtime the hook promised), counted.
- [ ] Phase 2: all seven AI-tell checks pass, including exactly one self-interruption.
- [ ] Phase 2: clean spoken text only, numbers written as spoken.
- [ ] Phase 2: one CTA as the marked final line, unless one of the three listed exceptions applies.
- [ ] No medical claims, financial promises, or content that undercuts the character's product.
