---
name: higgsfield-youtube-packaging
description: Create three distinct YouTube title-and-thumbnail options for an approved video or script, write the image briefs, and generate the thumbnail images through Higgsfield when asked. Also writes descriptions, tags, chapters and A/B test plans. Use when the user asks for thumbnails, titles, packaging, a "packaging kit", upload copy, or a revision of a thumbnail for a finished or approved video. Do not use for writing or producing the video itself (use higgsfield-faceless-script or higgsfield-faceless-production), for video scene prompts (use higgsfield-seedance-prompts), or for uploading or publishing.
---

# Higgsfield YouTube Packaging

Make packaging that makes the right viewer curious and promises exactly what the video delivers. Keep the chosen audience, language, style, topic and approved facts.

Work through the steps in order. Finish with the checklist at the end.

## Step 1. Read the actual video

1. Use the supplied video, approved script, transcript or scene list.
2. If you can open the video, inspect its opening and its payoff. If you cannot, work from the supplied material and do not imply you watched it.
   Why: claiming to have watched it when you did not makes every later judgement untrustworthy.
3. If there is no usable video, script or summary at all, ask for one and stop.
4. Write down five things:
   1. The target viewer and the question they want answered.
   2. The central question, discovery, transformation or consequence.
   3. The strongest visual moment that genuinely belongs to the story.
   4. What the first 30 seconds promise, and what the video finally delivers.
   5. Whether the premise is factual, hypothetical, fictional or a reconstruction.
5. Decide ordinary creative choices yourself. Ask only for missing information that would materially change the result.
   Why: a question the user did not need to answer costs them a turn.

## Step 2. Develop three different promises

1. Write three title-and-thumbnail pairs, unless the user asked for a different number.
2. Make each pair test a different reason to click. A different colour or a synonym is not a different reason.
   Why: three versions of one idea teach nothing in a test.
3. Choose angles that fit this video. Some options:
   - **Consequence:** show the most compelling outcome and make its cause interesting.
   - **Scale or contrast:** make an unfamiliar fact understandable through an accurate comparison.
   - **Unanswered question:** reveal enough to set up a puzzle the video actually resolves.
4. For composition ideas, use the [embedded thumbnail patterns](#thumbnail-patterns). They are reusable mechanisms, not copied layouts and not a promise of virality.
5. Write each pair's expected payoff in one sentence.
6. Drop any promise the story cannot support. If the script never answers the question, change the packaging; do not rewrite the approved video.
   Why: a thumbnail that over-promises attracts viewers who then leave, which hurts the video.

## Step 3. Design each thumbnail

1. Prefer a moment frozen in action: something changing, approaching, splitting or opening. For a quiet subject, a reveal or comparison may suit better; do not manufacture danger.
2. Specify, for each thumbnail:
   - Aspect ratio: 16:9 for long-form. For an explicitly requested Shorts cover, 9:16, and check the current upload surface instead of reusing a landscape image.
   - One dominant focal point with a clear silhouette.
   - Subject, action, setting, camera distance, and the visual relationship that creates curiosity.
   - Separation through lighting, scale, colour or depth, without clutter.
   - A text-safe area away from critical details and away from the lower-right duration overlay.
     Why: YouTube covers the lower right with the video length.
   - Exact overlay text: zero to five readable words by default, or "none". The text adds a piece of information; it does not repeat the title. Five words is the creator's starting preference, not a YouTube rule.
3. Judge each one at small mobile size. Remove tiny diagrams, competing subjects, long labels and weak contrast.
   Why: most viewers see the thumbnail at phone-feed size.
4. Keep scientific comparisons accurate enough to support the explanation.
5. For a hypothetical disaster or speculative science, keep that framing visible in the title and the image. Never present an invented event as breaking news or authentic footage.
   Why: it misleads viewers and breaks platform rules on misleading content.

## Step 4. Write the matching title

1. Make the subject and the curiosity clear without the thumbnail.
2. Write natural spoken English unless the user asked for another language.
3. Put the important words early and cut filler.
4. Give the title and image different jobs: the image can show a consequence while the title supplies the question, mechanism or surprising condition.
5. Do not use unsupported superlatives, fake urgency, invented numbers or earnings guarantees. Keep real uncertainty in scientific or historical claims.
6. Do not predict a click-through rate or name a winner before real viewer results exist.
   Why: nothing in the packaging can predict that, and a stated number will be taken as fact.

## Step 5. Write the image briefs, and generate only if asked

1. Write a self-contained image-generation brief for each concept: composition, subjects, action, style, lighting, text-safe space, aspect ratio and essential exclusions. Give the exact overlay wording separately, so it can be added cleanly if generated text comes out wrong.
2. If the user has attached a prompting skill that supports the chosen image model, use it to turn the brief into model-specific instructions. Do not apply the higgsfield-seedance-prompts skill to thumbnails.
   Why: that skill is for video scenes; its syntax does not suit still images.
3. Decide whether to generate:
   - The user asked to create or generate thumbnail images, and the Higgsfield integration is available: generate (step 4).
   - The user asked only for concepts or prompts: stop at the briefs.
     Why: generation spends paid credits.
   - Generation was asked for but is unavailable: deliver the briefs and say so in one line.
4. To generate, follow the [embedded image tool routing](#packaging-tool-routing) and read the live tool schema first. Never send a thumbnail to Seedance; it is a video route.
   1. Make one generation per concept. Three variations of one prompt do not test three ideas.
   2. Inspect each result at full size and at a small mobile preview for: exact spelling, readable text, focal hierarchy, accurate objects, contrast, artifacts, and the intended angle.
   3. Keep all test images at the same final resolution.
   4. If one image fails, correct that image within scope. Do not restart all three, and do not loop on open-ended regenerations.
5. Label every deliverable as **concept**, **generation prompt** or **generated thumbnail**. Call it complete only when a result was returned.

## Step 6. Write the upload copy (only when a full packaging kit is asked for)

- **Description:** an opening line saying what viewers will learn, then useful context and any links the user supplied. Mark missing links as placeholders; never invent a URL.
- **Sources:** supplied or genuinely consulted sources for factual claims. Keep fact, interpretation and speculation distinguishable.
- **Chapters:** only from supplied timestamps, or timestamps checked against the finished edit. Without timing, give chapter names without times, or leave chapters out.
  Why: script estimates are not publication timestamps, and wrong chapters break viewer navigation.
- **Tags:** a short, focused set of topic terms and alternate names. No unrelated trending keywords and no keyword stuffing.
- **Disclosure note, when relevant:** flag realistic synthetic or altered scenes for the creator to review at upload. If asked for exact disclosure rules, check current official YouTube guidance and cite it. Do not claim one universal rule for every AI asset or that a label guarantees monetisation.
- Do not add affiliate language, sponsorship claims or monetisation promises unless the user supplied them.

## Step 7. Deliver a decision-ready kit

Reply in this order:

1. The video's audience and core promise, in 1–2 sentences.
2. Three named pairs, each with: title, thumbnail scene, exact overlay text or "none", and the hypothesis it tests.
3. The image briefs or the generated images, according to what was asked.
4. Upload copy, if asked.
5. One recommended starting pair, with 1–2 sentences on why it fits. Say that this is a creative judgement, not a measured result.

If an A/B test is planned:
1. Choose what is being tested: thumbnails only with a fixed title, titles only with a fixed image, or three distinct pairs.
2. Keep the differences meaningful.
3. Say that the official test uses watch-time share, so a clickbait image that attracts the wrong viewer is not automatically the winner, and that an inconclusive result is possible.
4. Check current eligibility and controls before giving setup steps. Shorts covers and Shorts A/B testing are separate features.
5. Do not upload, start or stop a test unless the user asks.

End with usable assets, not a generic growth lecture. This skill prepares packaging; it never uploads, publishes, changes channel settings or submits tests without separate permission.

## Example of a finished kit (concepts only, no generation asked)

> **Audience and promise:** curious adults who like big-picture science; the video answers what would happen to Earth's days and tides if the Moon were twice as close.
>
> **Pair A: "The Consequence"**
> - Title: *If the Moon Were Twice as Close, This Beach Would Vanish Twice a Day*
> - Thumbnail: a familiar beach at dusk, the sea pulled far up past a lifeguard tower, an oversized Moon low on the horizon. Camera at standing height, the tower as the scale anchor.
> - Overlay: "8× THE PULL"
> - Hypothesis: viewers click to see a visible, physical consequence.
>
> **Pair B: "The Scale"**
> - Title: *What Would a Moon This Close Actually Look Like?*
> - Thumbnail: split frame, same horizon: today's Moon on the left, a Moon twice as wide on the right. One dividing line, nothing else.
> - Overlay: none
> - Hypothesis: viewers click for an accurate, easy-to-read comparison.
>
> **Pair C: "The Question"**
> - Title: *Why a Closer Moon Would Make Our Days Longer*
> - Thumbnail: Earth from space with a glowing tidal bulge pulled toward a near Moon, a small clock icon in the text-safe upper left.
> - Overlay: "DAYS GET LONGER?"
> - Hypothesis: viewers click for a counter-intuitive mechanism.
>
> Image briefs (16:9, text-safe upper left, nothing in the lower right): … one per pair …
>
> **Start with Pair A.** It is the only one that shows the consequence the video spends most of its time on. This is a creative judgement, not a test result.

## Before you deliver

- [ ] Every pair is grounded in the supplied video or script, and nothing claims you watched what you did not.
- [ ] There are three pairs (or the number asked for), each testing a different reason to click.
- [ ] Each promise is one the video actually delivers; hypothetical premises are labelled as such.
- [ ] Each thumbnail has one focal point, a text-safe area clear of the lower right, and 0–5 overlay words or "none".
- [ ] Each title works without the thumbnail and does not repeat the overlay.
- [ ] No invented numbers, superlatives, urgency, CTR predictions or "winner" claims.
- [ ] Images were generated only if asked; each generated image was checked at full and mobile size.
- [ ] Every deliverable is labelled concept, generation prompt or generated thumbnail.
- [ ] Upload copy (if asked) has no invented links, unchecked chapter times or keyword stuffing.
- [ ] One starting pair is recommended, marked as judgement rather than measurement.
- [ ] Nothing was uploaded, published or submitted.

---

<a id="thumbnail-patterns"></a>

## Embedded thumbnail patterns

# Original thumbnail composition vocabulary

Select a mechanism because it expresses this video's real question. Do not stack every device into one image. These patterns are creative options, not performance measurements or templates taken from named creators.

| Mechanism | Image construction | What the title contributes | Reject when |
|---|---|---|---|
| Before the consequence | Freeze the instant just before a consequential action; show the subject and what it could affect. | The condition or question that makes the moment matter. | The video never depicts or explains that consequence. |
| Familiar scale anchor | Put an unfamiliar object beside one recognizable size reference. | The surprising scale relationship. | Perspective or fictional sizes would imply a false measurement. |
| Hidden interior | Reveal one meaningful cross-section or internal layer with a clear focal point. | The mechanism the viewer will understand. | The internal design is invented but presented as a measured fact. |
| One variable changed | Show the same place or object under two conditions, with an obvious visual difference. | The single change that causes the result. | Several unrelated differences make the comparison misleading. |
| Unexpected neighbor | Place two scientifically related objects together where the connection is not immediately obvious. | The reason they belong together. | The connection exists only to manufacture a mystery. |
| Missing essential part | Remove one recognizable component and make the resulting consequence visible. | What happens when that part is absent. | The omission makes the subject unrecognizable. |
| Visible threshold | Put a clear boundary, level, or break point in the scene. | Why crossing it changes the outcome. | The number or threshold is unsupported. |
| Path toward a destination | Use one trajectory, route, or narrowing corridor to direct the eye. | Where it leads and what the video investigates. | Multiple arrows and tiny annotations compete with the subject. |
| Time compressed into a scene | Contrast two stages through a controlled split or a readable progression. | The meaningful period or process. | The time claim is invented or the stages cannot be read at small size. |
| Macro becoming a world | Enlarge one small structure until its shape becomes surprising, with a scale cue when useful. | What it is and why the closer view matters. | A fantasy texture is passed off as authentic microscopy. |
| One anomaly in a pattern | Use a repeated field with one deliberate, relevant exception. | What makes the exception important. | The exception is not explained in the video. |
| A calm place under a strange condition | Establish one familiar scene and one visually impossible but clearly hypothetical rule. | The What If premise and the question being answered. | The packaging resembles real breaking news about a fabricated event. |

## Turn a pattern into a generation brief

Specify the exact subject, action or state, camera distance, foreground/background relationship, palette, light, one curiosity cue, text-safe area and exact optional overlay. Say what the viewer must understand at a glance. Keep the overlay at zero to five words as an editorial starting point; a clear image may need none.

Create three materially different briefs for a three-option kit. For example, one can emphasize the consequence, another the mechanism, and another an accurate scale comparison. Do not call arbitrary color changes three separate hypotheses.

## Evaluate before delivery

- Can a new viewer identify the subject at a small mobile preview?
- Is there one dominant question rather than several unrelated hooks?
- Does the image promise something the opening actually begins to deliver?
- Does the title add information instead of restating the same words?
- Are text, objects and numbers accurate and readable?
- Does the image remain clear without a logo, arrow, emoji or dramatic face added by habit?

If one answer fails, fix that specific design problem. A visual score is an editorial judgment; do not invent a predicted CTR, retention percentage or guaranteed viral label.


---

<a id="packaging-tool-routing"></a>

## Embedded image tool routing

# Generate thumbnail images through Higgsfield

The adapter below was checked against the connected catalog on 2026-11-10. Read the actual available tool schema before submitting. Tool namespaces differ by host; the short names describe the observed functions, not permission to invent endpoints.

## Route

- Use `generate_image` for thumbnail images. Its current default model is `gpt_image_2_6`. Preserve a different image model explicitly selected by the user and inspect its supported parameters when needed.
- Put generation inputs inside `params`: `model`, `prompt`, `aspect_ratio`, and supported model-specific controls. Use `count: 1` for each distinct concept. Make three concept-specific calls or use an available batch endpoint with three different prompts and the required preflight flow.
- Current GPT Image 2.6 supports `16:9`, `9:16`, PNG/JPEG/WebP, and `1k`, `2k`, `4k` resolution tiers. It also exposes a `size` field. For a long-form publication-ready default, request 16:9, 4k, 3840×2160 where supported; for a Shorts cover, request 9:16, 2160×3840. Inspect the actual output dimensions. A resolution string in prompt prose does not set the exported file size.
- Follow `estimate_image_cost` and provider credit-choice requirements when applicable. Reuse this conversation's authorized project destination. If none exists, use `get_preferences` before the first generation when the connector requires it; do not create an unsolicited project.
- Use only confirmed references and the supported `medias` mechanism. A generic image reference has canonical `role: "image"`. A supplied screenshot used for analysis is not automatically a license to copy its artwork, face, characters or analytics.

Illustrative long-form input shape:

```json
{
  "params": {
    "model": "gpt_image_2_6",
    "prompt": "The complete original thumbnail concept goes here, including exact optional text.",
    "aspect_ratio": "16:9",
    "resolution": "4k",
    "size": "3840x2160",
    "quality": "high",
    "output_format": "png",
    "count": 1
  }
}
```

Replace the illustrative prompt with the concept. Choose cost and quality within the user's request and available controls. Do not call the example a completed generation.

## Finish the actual deliverable

1. Preserve returned job IDs. Wait with the documented status tool rather than resubmitting after a timeout. The current `jobs_wait` supports at most eight job IDs and 15 seconds per poll.
2. Follow the generation tool's display instructions. The ordinary generation call already creates an updating widget; do not open duplicate widgets merely to refresh it.
3. Inspect spelling, subject details and readability. If generated typography fails, use an authorized image-edit or compositing route to correct it; preserve the working image rather than asking the user to fix a defective deliverable.
4. Export actual PNG/JPEG images at the final ratio and consistent dimensions. Check current upload limits for the user's surface. As checked in November 2026, YouTube recommends 3840×2160 long-form thumbnails; desktop accepts larger files than mobile. Do not treat an old universal 2 MB limit as current for every upload.
5. Give each image its matching title and hypothesis. Do not substitute an unrelated previous generation for a requested variant.

Public tool instructions cannot establish that a thumbnail will go viral. Explain the intended curiosity mechanism and test it with real viewers when that action is requested.

## Current testing distinction

As checked in November 2026, YouTube's desktop A/B feature can compare up to three titles, thumbnails, or paired combinations for eligible videos, using watch-time share. It does not support Shorts testing. Desktop custom Shorts thumbnails are a different upload feature. Recheck official guidance before advising on a later UI or eligibility rule; do not turn a stored snapshot into a permanent promise.
