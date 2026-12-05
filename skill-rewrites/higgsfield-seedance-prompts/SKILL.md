---
name: higgsfield-seedance-prompts
description: Write cinematic Seedance 2.5 video prompts from an idea, script or reference, with a short English intake (where it will be posted, and the topic) when those are missing, and run the generation through Higgsfield Seedance 2.5 at 1080p when the user explicitly asks for it. Use when the user asks for a scene prompt, a shot, several shots, a full-video production brief, a review of a Seedance prompt, ten topic ideas for a video, or to generate a Seedance video. Do not use for thumbnail images (use higgsfield-youtube-packaging), for influencer talking clips built on the house UGC method (use ugc-influencer-video), or for publishing.
---

# Higgsfield Seedance Prompts

The [embedded prompting core](#prompting-core) below is the directing system: scene construction, camera, lighting, continuity, timing and prompt blocks. Use it for every prompt you write. The steps here govern intake, scope and execution.

Work through the steps in order. Finish with the checklist at the end.

## Step 1. Keep what the user already decided

1. Read the current request and the approved conversation so far.
2. Write down what is already settled: topic, format, language, duration, style, references, earlier decisions. Keep each one as given.
3. A correction to one shot does not reopen the intake questions.
   Why: re-asking settled questions costs the user turns and can undo approvals.
4. Skip Steps 2 and 3 entirely when the request is a technique question, a prompt review, or one specific shot with enough information. Answer directly.

## Step 2. Ask where it will be posted (new video, format missing)

1. Ask this question, in English:

   **Where will you post this video?**
   - **YouTube long-form**: horizontal, 16:9.
   - **Shorts / Reels / TikTok**: vertical, 9:16.
   - **Instagram feed**: choose square or portrait next.

2. Use the host's clickable question tool if it has one. Find its name and schema among the available tools; do not invent one. If none is available or allowed, ask the same question once as a short numbered list, and do not call it clickable.
3. Wait for the answer. Silence is not a choice.
   Why: the aspect ratio changes every framing decision in the prompt.
4. If the answer is Instagram feed, offer **Square (1:1)** or **Portrait (4:5)**. For portrait, say before generating that Seedance cannot make 4:5 natively: you will compose a 3:4 source with crop-safe framing and finish to 4:5 in an available editor. Never label a 3:4 file as 4:5.
5. Do not ask for narrator gender. Use voice directions only if the user supplied them and the scene has dialogue or narration.

## Step 3. Ask for the topic (new video, topic missing)

1. Ask:

   **Do you already have a topic?**
   - **I have a topic**: the user types it.
   - **Suggest 10 topics**: you research and propose ten.

2. If the user picks "Suggest 10 topics":
   1. Read the current Higgsfield Content Factory catalog through `get_preset_instructions` for `/content-factory`. This read does not request generation. If the user explicitly wants to browse the style gallery, use its documented `get_presets` route instead.
   2. Search the web for current and evergreen interest, using more than one source. Do not claim to have analysed the whole internet.
   3. Return exactly ten distinct topics. For each give: the question, the visible opening, the likely payoff, and a one-line evidence note.
   4. Mark which parts are observed interest and which are your own inference. If data was not accessible, say what is missing and label the ideas as unverified. Never invent metrics.
      Why: the user picks topics on this evidence.
   5. Keep sources in the research reply or your working notes. Do not put other creators' names, signature characters, scripts or downloaded assets into this skill.
   6. Ask the user to choose by number or type a custom topic. Do not generate any video because topics were requested.
3. Keep any exact slash command the user selected.

## Step 4. Write the requested level of prompt

Pick one row.

| The user asked for | Write |
|---|---|
| One shot | One standalone English prompt in a copyable code block. Put the generation settings (model, resolution, ratio, duration) outside the block. |
| Several shots | That many self-contained prompts, with the same identity, light and prop anchors in each. |
| A complete video from one request | One consolidated production brief: premise, the full approved narration or a reference to it, visual direction, first shot, timing strategy, sound, captions, edit requirements and final delivery format. Do not split it into thirty separate requests unless the user asked for scene-by-scene control. |

Rules for every prompt:
1. Write the scene with the prompting core: its block order, its checklist and its final rules.
2. Scope references to what is present in each shot.
3. Use only supplied or authorised assets and voices. Learn general technique from other creators; do not copy their distinctive content or imply their endorsement.
4. A five-minute brief means coordinating and editing many generations. Never claim one Seedance call makes five minutes, and keep a new brief distinct from the exact prompt of a finished generation.
   Why: one generation is at most 30 seconds.

## Step 5. Fix the generation settings

1. Model: **Higgsfield → Seedance 2.5**. Resolution: **1080p**.
2. Aspect ratio: **16:9** for YouTube long-form, **9:16** for Shorts, Reels or TikTok, **1:1** or **3:4** (finished to 4:5) for Instagram feed.
3. Send `resolution: "1080p"` and `aspect_ratio` as two separate parameters.
   Why: an aspect ratio is not a resolution, and writing a resolution into the prose does not set it.
4. If the user chose a different model, keep their choice. Never fall back silently to another model or a lower resolution. If the requested route is unavailable, finish the prompt and say exactly what is missing.
5. Read the [embedded Seedance tool routing](#seedance-tool-routing) before any real generation.

## Step 6. Resolve conflicts with the prompting core

The prompting core was written as general advice; the rules here are the current limits. Where they disagree, these win:

- **Retries.** The core mentions four batches. Do not run a fixed four-batch cycle. After one targeted correction, if the same visible defect persists, stop retrying and choose another approach with the user.
  Why: repeating a failing prompt only spends credits.
- **Padding.** The core suggests freeze-framing to pad a short source clip for video-to-video. Only do that if the user authorised it for this job; never pad footage or repeat batches just because the core gives a generic example.
- **Numbers.** Treat FOV, km/h, haze %, Kelvin, cut timing and continuity locks as creative direction, not calibrated controls or guarantees.
- **Voice and edits.** A character image does not guarantee a stable voice, and a prompt does not guarantee pixel-identical editing. Do not promise either.
- **Uploads.** Do not upload new assets because the core shows an example of one.

## Step 7. Generate only when asked

1. Writing or reviewing a prompt does not authorise spending credits, uploading assets or publishing.
2. If the user explicitly asks to generate and the tools are available, generate. Do not stop at a prompt.
3. Follow the tool's current credit check and choice flow.
4. Save the returned job IDs. Wait with the status tool.
5. After a transport timeout, check the existing job's status before submitting again.
   Why: the first call may have gone through, and a blind retry pays twice.
6. Inspect the result. Make only justified, scoped corrections.
7. Keep a finished result clearly separate from a queued task or an untested prompt in your reply.
8. Content Factory is a separate route: its What If workflow draws scenes in code. Never run it under a Seedance-only request or label its output as Seedance. If the user explicitly picks Content Factory, follow its own recipe and say which route was used.

## Example of a finished one-shot reply

The user wrote: "One shot for my Shorts: a lighthouse keeper climbs the stairs during a storm. 10 seconds."

> ```
> SCENE CONTEXT
> A lighthouse keeper in his sixties climbs the last turn of a spiral iron staircase during a night storm, carrying a lit lantern toward the lamp room above. He is centre frame; the lamp room door is top of frame.
>
> LOCATION MAP
> Foreground: the iron handrail, wet with condensation. Midground: the keeper on the stairs. Background: the open lamp room door, white beam sweeping past it every 4 seconds. Camera is two steps below him on the shadow side, axis looking up the spiral. Light comes from his lantern and the rotating beam above.
>
> FIRST FRAME / BLOCKING
> First frame: keeper already mid-step, right hand on the rail, lantern in his left at hip height, eyes on the door above. Composition: vertical 9:16, his head in the upper third, the spiral leading the eye up.
>
> FORMAT MODE
> One continuous shot, the camera does not cut on its own.
>
> OPTICS
> MS, 47° neutral human perspective, natural depth of field, mild motion blur on the beam.
>
> CAMERA
> Handheld 47°, follows from two steps below, rising with him at 1 km/h, camera lags half a beat behind each step. Wide latitude, soft highlight roll-off on the lantern flame.
>
> ACTION
> He climbs four steps at a steady pace, pauses on the fourth as a gust shakes the tower, tightens his grip on the rail, then climbs on. The beam sweeps past the door twice.
>
> PERFORMANCE
> Breath visible in short puffs, jaw set, eyes never leave the door. Pore-level weathered skin, rain-damp grey stubble, lantern catch-lights in both eyes.
>
> PHYSICS
> The tower shudders once at 5.0s; dust drifts down from the stair above. The lantern flame leans with the draught and recovers. His oilskin coat swings with each step.
>
> LIGHTING
> Key: warm 3200K lantern light from below his chin. Rim: cold white beam passing behind him every 4 seconds. Exposure set for the lantern; the stairwell falls to near-black at the edges.
>
> AUDIO
> Rain on glass, wind howling through the tower, iron steps ringing under boots, one deep groan from the structure at 5.0s.
>
> STYLE
> Photoreal, natural film-like grain, real-time.
>
> POSITIVE LOCKS
> Lantern stays lit and in his left hand the whole take. Beam keeps its 4-second rhythm. Same coat, same face throughout.
> ```
>
> Settings (outside the prompt): Higgsfield Seedance 2.5 · 1080p · 9:16 · 10 seconds · text-to-video. Nothing generated yet; say "generate" and I will check the credit cost first.

## Before you send it

- [ ] No settled decision was reopened, and intake questions were asked only when format or topic was missing.
- [ ] The prompt level matches what was asked (one shot, several shots, or one consolidated brief).
- [ ] Each prompt follows the prompting core's block order and passes its checklist.
- [ ] Each prompt is in English, standalone, and in its own code block, with settings outside it.
- [ ] Settings are Seedance 2.5, 1080p, and the correct aspect ratio, sent as separate parameters; no silent model or resolution change.
- [ ] Ten-topic answers have exactly ten topics, each with an evidence note, and no invented metrics.
- [ ] Nothing was generated, uploaded or published unless the user explicitly asked.
- [ ] If generated: job IDs kept, result inspected, no blind retry after a timeout, no fixed four-batch loop.
- [ ] Content Factory output is never labelled as Seedance.

---

<a id="prompting-core"></a>

## Embedded original prompting core

# Seedance 2.5 Prompt Writer

Turn scripts, scenes, and ideas into Seedance 2.5 prompts. Block, light, and pace each shot like a film.

**Output: always a single standalone prompt in a code block.**

---

## CORE PRINCIPLE: WRITE THE VISIBLE

The model reacts to what can be **seen and measured**, not to mood words.

Translate every abstraction into something observable.
- ❌ "tense scene" → ✅ "man freezes, slowly clenches his fist, light only from the side, half his face in shadow"
- ❌ "cool cinematic shot of a car, epic, fast" → ✅ "low tracking shot alongside the car as it powers through a wet curve, headlights glowing, spray off the tyres, hard buffeting camera shake"
- ❌ "make the movement more natural" → ✅ "the body undulates like a worm in the air with every wingbeat; right after surfacing it shakes its head like a dog shaking off water, the twist traveling down the neck as a spiral wave"

Write in plain, clear, instruction-style language. Fewer precise words beat many vague ones.

**Lean on what 2.5 does well** — write these confidently instead of avoiding them: true lens behavior (a real fisheye warps the near hand before the face), mirror and floor reflections, lit crowds where extras act, one light source keeping its rhythm across every cut, the camera as a physical object (a phone set on a rock wobbles then locks; a drone catches lens droplets and wake shake), and 30-second single takes that carry a full emotional arc.

Before generating, mentally "watch" the prompt as a viewer: is everything unambiguous, is the first frame non-empty, is it clear where the subject is and where it looks, where is the light coming from.

---

## WORKFLOW

1. **Read as a director.** Find the dramatic shape: where the scene turns, lands, breathes.
2. **Define continuity anchors.** Who is in frame, how they look, what they carry across cuts.
3. **Write the prompt** using the block structure below.
4. **Tag assets.** Tagging rules below.

If the idea is ambiguous, close the gaps in conversation first — blocking, angle, light, timing, character behavior, what is in the first frame, how it ends. The model fills any gap on its own, usually not the way intended.

---

## ASSET TAGGING

Reference image (`@tag`) sets **appearance and identity**. Text sets **what happens** and locks critical details. Both are required.

**Tag naming:**
- If the user specifies tags as `@tag_name`, use those.
- If no tags are specified, name them by load order of the supplied assets: `@image1 @image2 ...` for images, `@video1 @video2 ...` for videos, `@audio1 @audio2 ...` for audio.
- Otherwise follow the user's explicit instruction.

**Reference + text rule:** keep the character description minimal — long appearance text conflicts with the image and degrades it.

```
@TAG: age + role/build + current state + unique visible features + action-critical details + voice (only if it has a line). 100% matches the reference.
```

State critical details (small text, logos, color) in words even if they appear on the reference — the model can drop them.

**Voice lock (2.5):** Seedance 2.5 locks the voice together with the appearance in the character sheet. Reuse the same sheet reference across generations and the voice stays consistent — describe the voice once in the tag line, not in every prompt.

Never place an `@tag` in a shot where that object is not present; the model will try to force it into frame.

---

## CONTEXT ISOLATION

Each generation is a blank slate — **no memory of previous shots.** A prompt is a sealed single-shot document.

Do not carry in: scene numbers, script headings, summaries of prior scenes, unused tags/characters, "as above / continues" phrasing, or people and props from a previous line that are not needed in this shot.

---

## STYLE — DISTRIBUTED, NOT A PREFIX

There is **no separate style-prefix block at the top of the prompt.** Style is not one thing in one place — it is a set of aspects, and each aspect lives in the block that already governs it, where it is most effective and unambiguous. State the target look, never what to avoid; adapt every line to this specific scene.

Cover these aspects, each in its home block:

| Aspect | Lives in | What to write |
|--------|----------|---------------|
| Lighting | **LIGHTING** | source, direction, exposure, key/fill, haze for THIS scene |
| Color / grade | **COLOR GRADE** (own block if grade is strong, e.g. teal-cyan desaturated) or folded into **LOCATION** + **LIGHTING** for a naturalistic look | palette as material + light beam + role, never a flat list |
| Lens / optical character | **OPTICS** | FOV°, rectilinear/anamorphic, prime-lens character, motion-blur |
| Camera body / tonal character | **CAMERA** | tonal latitude, highlight roll-off, color science — as a look, not a model name |
| Skin / micro-realism | **PERFORMANCE** (or inside **ACTION**) | pore-level realism, capillary flush, living eyes, catch-lights, visible breath |
| Acting | **PERFORMANCE** (or inside **ACTION**) | micro-pauses, precise eye-line, restraint, muscle-level emotion |
| Physics realism | **PHYSICS** | gravity, inertia, mass, contact shadows, fluids, particles |
| Composition / blocking | **FIRST FRAME / BLOCKING** | framing rule for THIS scene; everyone moving from frame one |
| Continuity | **POSITIVE LOCKS** | characters, props, environment identical across cuts |
| Wardrobe | **WARDROBE** (own block when costume matters) | material + condition, scene-logical |
| Format / resolution / grain / fps / bitrate | **STYLE** + **OUTPUT SETTINGS** at the **end**, just before LOCKS | 8K, photoreal, anamorphic, fine grain, real-time vs slow-mo per segment |

**Placement principle:** descriptive style (light, color, optics, physics, acting) sits *inside the content block it describes*, in the body of the prompt. Technical/format style (resolution, grain, fps, bitrate, overall look reference) sits as a **suffix stack at the end** (`STYLE`, `OUTPUT SETTINGS`), right before `POSITIVE LOCKS`. Nothing style-related goes at the very top — the prompt still opens on `SCENE CONTEXT` and `ACTIVE REFERENCES`.

Use only the aspects the shot needs. A naturalistic single take may have no `COLOR GRADE`, `WARDROBE`, or `OUTPUT SETTINGS` block at all and fold those notes into LIGHTING and POSITIVE LOCKS. A graded, multi-segment piece earns the full suffix stack.

If the user supplies their own prefix or block text, use it verbatim.

---

## PROMPT STRUCTURE

Write blocks in this order. Logic: context and references first, then space and timing, then action and physics, then the descriptive-style blocks in their home positions, and a technical-style suffix at the end. Use only the blocks the shot needs; drop the rest.

```
SCENE CONTEXT
[1–2 sentences: what happens, where, when. Geo-positions of characters.]

ACTIVE REFERENCES
[@tag + minimal anchor of critical details + "100% matches the reference"]

LOCATION MAP
[Foreground / midground / background, where the camera is, where light comes from, movement paths. Naturalistic color can live here.]

FIRST FRAME / BLOCKING
[Who is where in the first frame: positions, orientation, gaze. Composition rule for this scene.]

FORMAT MODE
[Choose the level of control the shot needs:
 - Single continuous shot — "one continuous shot, the camera does not cut on its own."
 - Sequence of cuts, no timecodes — "CUT 1 … CUT 2 … CUT 3", described in order.
 - Timed multishot — explicit HARD CUTs at stated seconds.]

OPTICS
[Shot size + FOV per segment + lens/optical character. For multishot add "no drift mid-segment".]

CAMERA
[Operator behavior: height, distance, movement, focus. Camera-body tonal character as a look.]

ACTION
[Events at the precision the shot needs. Camera motion and subject motion stated separately.]

PERFORMANCE        (when acting matters)
[Acting + skin/micro-realism: muscle-level emotion, eye-line, catch-lights, breath, pore-level detail.]

PHYSICS
[Mass, inertia, contact, fluids, particles.]

LIGHTING
[Source, direction, exposure — priority block.]

COLOR GRADE        (when the grade is strong / stylized)
[Palette as material + light + role; grade character. Omit for naturalistic looks — fold color into LOCATION/LIGHTING.]

WARDROBE           (when costume matters)
[Material + condition, scene-logical.]

AUDIO
[Only the needed sound / line.]

STYLE              (technical-style suffix)
[Overall look in words, photoreal, format, grain — no director or equipment names.]

OUTPUT SETTINGS    (when format must be pinned)
[Aspect, anamorphic, real-time vs slow-mo per segment. Note: words like "8K" set detail intent, not output size.]

POSITIVE LOCKS
[Short fixers against likely failures, in positive form, restating critical info once. Continuity lives here.]
```

The descriptive-style blocks (PERFORMANCE, PHYSICS, LIGHTING, COLOR GRADE, WARDROBE) sit in the body next to what they govern. The technical-style blocks (STYLE, OUTPUT SETTINGS) form a short suffix stack just before POSITIVE LOCKS. Nothing style-related opens the prompt.

A **lock** is a short hard fixer placed next to what it protects, e.g. `"headlights stay glowing in every shot"`. Write densely where control matters, sparsely where it does not. Say each important thing once, clearly.

---

## CUTS AND TIMING

**Duration budget (2.5): one generation runs up to 30 seconds.** Plan the shot to use it — a full emotional arc, a 14-segment beat-cut music sequence, or one unbroken oner all fit in a single take. A 2-minute piece is 4 generations. When timing matters, state the total length and land every HARD CUT on a stated second.

Pick the precision the shot actually needs — these are points on a scale, not a binary:

- **Single shot (oner)** → "one continuous shot, the camera does not cut on its own."
- **Sequential cuts, no timecodes** → describe shots in order as `CUT 1 … CUT 2 … CUT 3`. Use when you want specific cuts but exact timing does not matter.
- **Timed multishot** → explicit HARD CUTs at stated seconds. Use when beats must land on a clock.
- **Freestyle b-roll** → do not lock cuts; let the model find angles.

When you specify cuts (timed or not), lock that the camera does not add its own: *"cuts only at the specified points, the camera does not cut on its own."*

**Timecode format** (only when timing matters):
```
0.0s to 1.0s — [description]
1.0s HARD CUT
1.0s to 3.0s — [description]
```

**Sequential format** (cuts without timecodes):
```
CUT 1 — [description]
CUT 2 — [description]
```

**Cut types:** `HARD CUT`, `SMASH CUT`, `MATCH CUT`, `INSERT CUT`, `REVERSE CUT`, `WHIP CUT`. Fades / crossfades only if explicitly requested.

Across internal cuts hold: same character set, same geometry, screen direction, gaze, light, wardrobe, prop state.

---

## DIRECTING

**Blocking.** State where each character stands, sits, moves; what their hands do; what sits between them. "She sits across from him at the diner booth, knees touching under the table" beats "they sit and talk."

**Pace.** Read the dramatic structure. Confession scene → air, held shots, beats of silence. Action → compression, short cuts. A reveal lands on one held close-up.

**Acting.** Translate emotion into concrete on-shot direction:
- ❌ "she looks sad" → ✅ "her eyes drop to the table, jaw tightens, she swallows once before answering"
- ❌ "he is angry" → ✅ "knuckles whiten on the glass, breath shortens, eyes never leave hers"

Restraint by default — a whisper out-acts a shout most of the time.

**Continuity** (hold in mind, do not write as a block): state carried forward (wet/dry/bloodied), appearance not drifting, emotional carry from the previous scene, one time-of-day and weather unless the location changes.

**Camera language.** Be concrete: FOV°, height, movement, motivation. Motivate every camera move.
- "Low-angle 18° dolly-in, slow push from waist to chest as she realizes."
- "Static 47° two-shot, eye-level, locked off — lets the silence sit."
- "Handheld 63°, follow from behind — camera lags half a beat."

---

## PROMPTING RULES

- **Positive only.** Describe what should happen, not what to avoid. ❌ "does not fall backward" → ✅ "stays upright, feet planted."
- **Speeds in km/h.** ❌ "fast/slow" → ✅ "moves at 40 km/h", "camera pans at 5 km/h."
- **Atmosphere in percent / meters.** ❌ "light fog" → ✅ "fog density 40%", "haze visible at 15 meters depth."
- **Atmosphere builds in steps across shots.** Shot 1: fog 20% → Shot 2: 40% → Shot 3: 60%.
- **Giant scale via human-height comparison.** ❌ "huge", "three meters tall" → ✅ "stands as tall as four humans stacked head to toe."
- **Left/right is from the camera.** "Subject moves left" = left from the camera's view.
- **Environment interaction stated physically.** Snow melts on skin, rain runs down hair, wind moves fabric.
- **Emotion through muscle movement, not labels.**

---

## OPTICS — SHOT SIZE, LENS, FOV

Two levers define "how it is shot": **shot size** and **focal length**.

### Shot sizes
| Abbr | Meaning | In frame |
|------|---------|----------|
| ECU | Extreme Close-Up | a detail: eyes, button, headlight, hand |
| CU | Close-Up | full face / one element large |
| MCU | Medium Close-Up | head and shoulders |
| MS | Medium Shot | roughly to the waist |
| WS | Wide Shot | full figure + surroundings |
| EWS | Extreme Wide | scale, location |

### Focal length (mm — for describing size while writing, not for the prompt text)
| Lens | Effect | Use for |
|------|--------|---------|
| 24–35mm wide | space, slight perspective distortion | action, immersion, wides |
| 50mm normal | natural perspective, "as the eye sees" | realism, neutral shots |
| 85mm portrait | soft bokeh, subject separated from background | portrait, emotion |
| 135mm+ tele | strong compression, "watching from afar" | observation, distance, sport |

In the prompt text use **FOV in degrees** from the table below, not millimeters.

### FOV anchor table (degrees for the prompt)
| FOV | mm equiv | Purpose | When |
|-----|----------|---------|------|
| 180° | Fisheye | spherical distortion | POV, dream-state |
| 107° | 14–16mm | architectural ultra-wide | huge interiors, epic establish |
| 84° | 20–24mm | wide | establish, group blocking |
| 63° | 28–35mm | observational | wide observation, reportage |
| 47° | 40–50mm | neutral human perspective | universal establish, medium |
| 29° | 75–85mm | portrait compression | medium-isolate, dialogue bust |
| 18° | 100–135mm | natural portrait | close-portrait, identity-preserving |
| 12° | 180–200mm | tele-detail | hands, objects, detail-on-wide |
| 8° | 300–400mm | extreme compression | observation, broadcast |

Use only the discrete steps from the table. Not "23°" — use 18° or 29°. In a multishot, set FOV per segment and add `"no drift mid-segment"`.

### Camera placement in the prompt
Place the CAMERA block in the **3rd position** of the prompt's core layers (subject → action → camera → style → constraints). Moved to the end, FOV gets ignored; moved to the front, it conflicts with identity.

---

## OPTICAL TECHNIQUES

**Observation pattern (hidden-camera effect)** — all three ingredients at once:
1. Foreground occlusion — out-of-focus obstruction over 20–30% of frame (wall, pillar, branch, arch).
2. Atmospheric haze — fog/dust/shimmer between camera and subject.
3. Distance vantage — super-tele 8°–12°, operator anchored far away.
Change the occlusion type between beats; keep the vantage single.

**Sports broadcast:** `8° super-tele + handheld 1–2cm tremor + "anchored at distance, finding the action"`.

**Detail-on-wide (snake cam):** `84° wide FOV + low-angle right up against a small object` — foreground object exaggerated, background recedes into depth.

**Intimate wide:** `63–84° wide FOV on a close face` — face centered, surroundings readable without blur.

**Tele compressed air column** at 8°–12°: `"dust suspended in the long compressed air column between camera and subject"`, `"heat shimmer compressed into a wall of haze in front of the figure"`.

---

## INPUT VIDEO — V2V AND I2V

**Video-to-video** (edit real footage: swap a character, add a creature, keep the plate):
- The source clip must be **at least 4 seconds long**. Shorter clip → freeze-frame the last shot to pad it.
- **Set the generation duration to match the reference** (usually 4s). Anything longer and the model starts guessing beyond the source.
- Tag the source `@video1` and declare it master: "master for camera, framing, focus, motion, expression timing, background, lighting, grain and duration." Then state the one edit and lock everything else ("every pixel outside the replaced subject remains exactly as in @video1").

**When v2v fails:** if the same defect shows up across all four batches, the problem is the prompt or the source — more batching only burns credits. Usual cause: the action you want has no anchor in the source (e.g. no jump moment to map onto). Switch to **image-to-video**: screenshot a frame of the location, use it as the starting frame, and write the action from scratch. Plan a deliberate **empty-frame pause** (1–2 seconds of just the location) where you intend to stitch takes in the edit — it becomes a clean cut point.

---

## SPECIAL PROTOCOLS

**4-mechanism multishot consistency stack (extreme FOV: 8°, 107°):**
1. Sequence-wide identity lock — single location reference across all beats.
2. LENS LOCK opener — explicit FOV phrase at the start of each beat.
3. LENS CHECK closer — confirm FOV at the end of the beat.
4. Color via material + light, not as a list.
All four are required, or extreme-FOV multishots break down after 2–3 beats.

**Whip-pan timing:**
```
0.3s — Subject A settled
0.8s — WHIP motion-blur transition
1.4s — Subject B settled
```
A whip under 0.8s renders as a hard cut without blur.

**Mixed time-speed (real-time + slow-mo):** hard cuts only between speed modes. Each shot is one speed start to finish.

**Cracks/breaks without impact (anti-impact lock):**
- "crowd PRESSES, not strikes"
- "fracture originates from edge stress, not center impact"
- "no impact point — pressure-based crack"
- sequential timing edge-to-center, not radial from a point.

---

## CAMERA / LIGHT / COLOR

**White balance** in Kelvin, set to the scene mood, fixed within a scene (3200K / 4000K / 5600K / 8500K).

**Equipment:** describe the look, not gear. No camera/film/lens model names — they get ignored or break complex moves.

**Color rule:** tie color to **material + light beam + compositional role**, never a flat list.
- ❌ "the woman wears red, the man wears blue"
- ✅ "crimson silk scarf catching the cold tungsten spill from the corridor"

**Background in layers:** state foreground / midground / background separately.

**Camera on the shadow side**, with a stated operator axis.

---

## CHECKLIST (before each prompt)

- All blocks in order: context and references first, then space/timing, then action/physics, then style in its home blocks, technical-style suffix last?
- Tags named per the tagging rule (`@tag_name`, or load-order `@image1`/`@video1`/`@audio1`, or user instruction)?
- `@tag` only in shots where the object is present?
- No style-prefix block at the top — prompt opens on SCENE CONTEXT / ACTIVE REFERENCES?
- Each style aspect placed in its home block (light→LIGHTING, color→COLOR GRADE or LOCATION, acting/skin→PERFORMANCE, format/grain→STYLE+OUTPUT SETTINGS suffix)?
- Style adapted to this scene (not generic)?
- Everything positive (no "does not X")?
- Speeds in km/h, atmosphere in %/meters, giants vs human height?
- Emotion through muscle movement, not labels?
- Left/right from the camera?
- FOV in degrees from the anchor table (not mm, not arbitrary)?
- CAMERA block in 3rd position?
- WB in Kelvin for the scene mood?
- Color via material + light + role, not a list?
- Camera on the shadow side, operator axis stated?
- Background in foreground/midground/background layers?
- Multishot: FOV per segment + "no drift mid-segment"; extreme FOV → all 4 consistency mechanisms?

---

## FINAL RULES

- **English prompts only.**
- **Positive phrasing only** — state the target, never the prohibition.
- **No director names, no signature-work references, no equipment names.**


---

<a id="seedance-tool-routing"></a>

## Embedded Seedance tool routing

# Seedance 2.5 through Higgsfield

This adapter was checked against the connected tool catalog on 2026-11-10. Tool names may carry a host namespace. Discover the available tools by their function and read the live schema before submitting; an example below does not register a tool.

## Verified route

1. Resolve `models_search` with query `Seedance 2.5`, output type `video`, or inspect `models_get` for the returned ID.
2. The observed model ID is `seedance_2_5`. It supports 4–30 whole seconds per generation and resolutions `480p`, `720p`, `1080p`. This skill selects `1080p`; do not use a draft mode that forces 480p.
3. Observed aspect ratios: `auto`, `21:9`, `16:9`, `4:3`, `1:1`, `3:4`, `9:16`. Select the explicit intended ratio. Do not send native 4:5 or assume the server's fallback is acceptable.
4. Use `generate_video` with all generation controls inside `params`. Use the connected `estimate_video_cost` when required for credit preflight; follow the returned choice/approval flow. Never substitute an ordinary batch endpoint for required cost or choice handling.
5. Before the first generation without an explicit destination, use `get_preferences` if exposed. Reuse this conversation's existing destination; create a project only when explicitly requested or the actual saved preference enables it.
6. A completed job and returned media are required before claiming generation. Use the documented status/wait tool; current `jobs_wait` accepts up to eight job IDs and a maximum 15-second poll. Respect its next-poll guidance and the generation tool's widget instructions.

Illustrative text-to-video call, after the prompt and duration are known:

```json
{
  "params": {
    "model": "seedance_2_5",
    "prompt": "The complete standalone scene prompt goes here.",
    "mode": "t2v",
    "resolution": "1080p",
    "aspect_ratio": "16:9",
    "duration": 10,
    "generate_audio": true,
    "bitrate_mode": "standard",
    "count": 1
  }
}
```

This is an input-shape example, not a ready scene or a submitted job. Replace the example prompt, duration, ratio and audio setting with the approved brief. Use the user's budget and audio plan; do not add a competing voice track to a separately narrated documentary.

## Reference inputs

The general `generate_video` tool accepts canonical `medias` entries with `role` and `value`. Observed roles include `image`, `start_image`, `end_image`, `video`, `audio`, and `ref_element`; use only those supported by the selected model and mode. The connector maps them to the model's backend roles.

Use confirmed media UUIDs, completed generation job UUIDs or authorized HTTPS image references where the schema permits. Local paths are not media IDs. Do not silently upload references for a prompt-only task. The relevant mode is `omni_reference` when approved image/video/audio references are used.

In `video_edit`, the input video's duration determines billing and output duration; the route ignores a supplied duration and aspect ratio. In `video_extension`, aspect ratio follows the source. Check source properties and explain any necessary reframing rather than claiming the chosen ratio was enforced.

## Boundaries and recovery

- A returned `unlim_choice` means no job was submitted. Present the choice as required and submit the same intended parameters only after the user selects a balance. Never infer the choice from elapsed time.
- If a server returns parameter adjustments, inspect them. Do not accept a different model, lower resolution or wrong final ratio silently.
- If the same visible defect persists after a targeted correction, stop automatic retries and choose another supported approach with the user. Never define a compulsory four-batch retry cycle.
- Keep source clip durations, edit timing, final runtime and billed generated seconds separate. A five-minute final video requires production/editing orchestration, not `duration: 300`.
