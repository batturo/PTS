---
name: ugc-influencer-video
description: The house method for writing AI-influencer video prompts (Seedance 2.5 / Higgsfield) for character-driven fake-UGC content - talking clips with voice lock, off-camera interview clips, silent text-over b-roll, continue-from-last-frame prompts, voice prompts, and avatar or location stills. Use whenever the user asks for a video prompt for a character or influencer ("дай промпт на видео", "промпт для ролика", "text-over", "b-roll", "интервью-клип", "продолжи видео"), mentions a character sheet + location + voice reference workflow, RELIGHT or UGC style, or asks to script or prompt content for a fictional social-media persona, even without naming a tool. Do not use for character sheet images (use charsheet-soul) or for generic cinematic scene prompts with no influencer persona (use higgsfield-seedance-prompts).
---

# UGC Influencer Video Prompts

The goal is a prompt for a video that reads as REAL social-media content: a fictional influencer filmed on a phone, never a commercial. The method was refined across three characters (Sienna, 22, relationships; Amos, 101, health; Vivienne, 82, wealth) and about 40 production prompts.

Work through the steps in order. Finish with the checklist at the end.

## Step 1. Choose the format

Pick exactly one row.

| Situation | Format |
|---|---|
| The character speaks to camera and films themselves | **A. Talking clip** (voice lock) |
| The character answers an off-camera interviewer | **B. Interview clip** |
| No dialogue; the script goes on top as an overlay added in post | **C. Silent text-over b-roll** |
| Part 2 or later of a long script, with Part 1 attached as reference | **D. Continuation** |

## Step 2. Fit the duration

1. Count the words of the script.
2. Estimate speaking time: about 165 words a minute at normal pace, 200 or more when brisk.
3. Add the final beat after the speech.
4. If the total is 30 seconds or less: continue.
5. If it is close to 30 seconds: shrink the post-audio beat to 1–2 seconds and write "audio paced to ≤28s".
6. If it is over 30 seconds, do one of these:
   - split it into two setups joined by ONE hard cut, with voice and ambience written as continuous across the cut; or
   - write Part 2 as a Format D continuation prompt.
7. Never use more than one cut in one generation.

Why: the generator stops at 30 seconds, and a second cut breaks continuity.

## Step 3. Assemble the prompt

Write the sections in exactly this order. Leave out a section only where the format notes in Step 4 say so.

```
TOP PRIORITY (read first): numbered list of the 4-6 rules this specific video lives or dies by
=== REFERENCE KEY (attach in this order) ===  @image1 character / @image2 location / @audio1 voice (or @video1 for continuation)
CRITICAL — RELIGHT
IMAGE QUALITY
Style
Camera movement (or CAMERA & EDIT STRUCTURE when there is a cut)
ACTING TASK (talking/interview) or Performance (b-roll)
Physics
Composition
Consistency
Editing
Technical
ON-SCREEN TEXT: none. (Added in post by the team.)
Audio
Mood & tempo
SHOT BREAKDOWN (timed beats)
```

Every section is there to prevent a known failure (see the table in Step 7). Fill each one using the rules below.

### TOP PRIORITY
List the 4–6 rules that decide whether this particular video works. Always include "speaks ONLY English throughout, never Chinese or any other language" for talking and interview clips.
Why: the model reads the top first, and language drift is a common failure.

### REFERENCE KEY
- `@image1` = the character sheet. Copy the identity anchors (face shape, hair, eyes, jewellery) word for word, identical in every prompt for that character. Describe the outfit fresh for each video. Always end with: "identity reference ONLY (face, hair, outfit), NEVER its lighting".
  Why: identical anchor wording is what keeps the face from drifting between videos.
- `@image2` = the location still. Write: "Scene reference only, generic, no brands, no readable text." Reuse the same still for every video set in the same place.
  Why: one still per place keeps the character's world consistent.
- `@audio1` = the pre-generated voice-over. Write: "this audio file is the ONLY spoken content; use it exactly as recorded", plus one line describing the delivery register so the face can match it.

### CRITICAL — RELIGHT (always include)
1. Write that the reference's lighting is discarded and the subject is relit from scratch for this scene.
2. Name the key light and its direction.
3. Name the fill.
4. Name at least one COLOUR BOUNCE from a named surface.
5. Write true contact shadows grounding the subject.
6. End with: "must look physically present and photographed in the location — never a cut-out pasted from a white background; never brighter than the environment."
7. If the light must not change during the take (for example dawn), add: "LIGHT STABILITY: the lighting state is constant — not a time-lapse."

Why: character sheets are flat white-studio images, and skipping this produces the pasted-sticker look; without the stability line, models compress a sunrise into 10 seconds.

### IMAGE QUALITY
Pick ONE look per character and use it in every video for that character.
Why: switching looks makes the same person read as two different accounts.
- **Clean modern flagship** (luxury or young characters): clean, bright, sharp; no noise, haze or vignette; real skin, no smoothing, no cinematic grade, no film grain.
- **Retro ~2016 old phone** (folksy or nostalgic characters): 720p–1080p softness, narrow dynamic range with blown windows or sky, warm-yellow white balance, faint shadow noise, slight compression, slow auto-exposure, but NEVER film-grain or vignette or aged FILTERS. The degradation is honest, not stylised.
Both looks always include: pore-level skin realism, "no waxiness, no plastic, no AI-smooth face".

### Camera
Choose one living setup and write its imperfections into the prompt. Never write "fixed tripod".
Why: tripod language kills authenticity and makes it look produced.
- **Propped**: leaned against books, a vase, a teapot or a jar; opens with one soft settle-wobble as it finds its lean, then locked with a slight casual tilt, subtle sensor breathing, one autofocus breath.
- **Handheld selfie**: own extended arm, walking bob, mild front-camera wide distortion; angle changes come from the character raising or lowering the phone, never from cuts.
- **Placement open**: recording already running while they set the phone down; face close and distorted, world swings, settle-wobble, frame locks. Optionally never retrieved (ends mid-moment, still rolling).
- **Handheld by companion or assistant**: standing micro-sway, one small human reframe, one step-adjust.
- **Mounted in a vehicle**: locked framing but carrying the ride's real vibration and sway; travelling light across the face.
No spins or turns away from camera unless the user asks. Every angle change comes from the character's own hands or body.

### ACTING TASK (for anything with a face)
Direct an invested task, never a result. Do not write emotion adjectives ("look sad", "raise eyebrow") as instructions.
Why: the audience feels the emotion because nobody plays it; directed results look like puppetry.
Use this block:
```
ACTING TASK — [NAME] (fully invested; the work reads through the eyes / stillness / brow line):
SCENE DIRECTION (unspoken): one line — what this take is FOR.
MOTIVE (fuel): why THIS person pushes it — rooted in their backstory.
GOAL: their personal fight in this take.
OBSTACLE: what presses against the line; what one crack costs.
TACTIC: what they DO to the viewer/partner, with eye-work as action (checking the lens after each point: did it land?).
Moment to moment: one beat per dialogue phrase — "«words»" — action verb + what the eyes check. Mark where the register breaks (the break IS the delivery).
(Safety: gaze always engaged in the task — never frozen or glassy; natural blink cadence.)
```
Physical business (finger counts, handling a prop, a ring adjusted mid-sentence) is welcome as the channel of the task, keyed to exact words.

### Props and other people
- Any prop that moves must exist from frame one (glasses on the head, phone in hands, coin in fingers), with a PROP RULE: "does not appear, disappear or change design; moves only in the scripted beat(s)."
  Why: otherwise it materialises from thin air.
- Ration signature gestures: one signature move per character (Vivienne's over-the-rims look, Amos's slow closing nod), used at key beats only.
  Why: used everywhere, it stops being a trademark.
- Other people stay at the edges of frame, soft-blurred, faces NEVER visible.
  Why: it protects consistency and keeps focus on the character.
- Phone and TV screens in shot are always illegible or generic.
  Why: readable screens produce garbled AI text.

### No-IP (hard rule)
No real brands, logos, badges, liveries, tail numbers, number plates, readable signage, place names or copyrighted music. Cars are "generic [style] design, no badges"; bags have "no brand charms". If a supplied script speaks a brand name, that is the client's editorial call, but the visuals stay generic. Styling is modest and fully clothed throughout.
Why: branded or revealing content gets the video taken down or the account restricted.

### Audio
- **Talking and interview:** lip-sync exactly to @audio1; "lips completely still when the audio is silent, no added words, no other voices"; quote the dialogue word for word; interviewers are off-mic, a different timbre, never in frame; the voice runs seamlessly across any cut.
- **B-roll:** "NO dialogue anywhere — ambient SFX only", plus 3–5 specific diegetic sounds ducked under everything.
- **All formats:** music none; on-screen text none (added in post).

### SHOT BREAKDOWN
Write timed beats (`0.0–4.0s — …`) keyed to the dialogue phrases or micro-actions. Include one named centrepiece beat (THE PAUSE, THE FLIP, THE SIGNATURE) and a post-audio final beat. For b-roll, make the last pose close to the first so it loops.

## Step 4. Apply the format's own changes

- **Format C, text-over b-roll:**
  1. Add a TEXT-SAFE FRAME line: upper third visually calm, subject in the lower two-thirds.
     Why: the client lays the script over the top third in post.
  2. Give the character one micro-action with a small arc: not a pose, not chaos.
  3. Make it 8–12 seconds and loop-friendly.
  4. Across a series, change the outfit in EVERY video and the hairstyle only occasionally, as an event.
- **Format D, continuation:**
  1. Open with: "CONTINUE THE VIDEO from the last frame of the attached reference clip — seamlessly, with no visual reset of any kind."
  2. State that ALL visuals (person, room, outfit, light, framing, camera position) come from the last frame.
  3. Do not describe framing, closeness, lighting or location at all.
     Why: the reference clip already carries that information, and a description competes with it.
  4. Keep only these sections: TOP PRIORITY, REFERENCE KEY (@video1 + @audio1), the resume line ("picks up mid-gesture exactly where the last frame leaves them"), ACTING TASK, minimal Physics ("everything continues as in the reference"), Editing, Audio, SHOT BREAKDOWN.

## Step 5. Write companion prompts when asked

- **Voice prompt:** one bracket block, `[voice: age+gender, accent with anti-drift qualifiers ("not posh"/"not frail"), timbre, pacing, signature quirks ("a drawled darling"), energy]`, followed by a seed line taken from the character's actual scripts, containing their signature pauses. The chosen seed take becomes @audio1 for everything; only the recording-space note changes per format (room, handheld, close-mic).
- **Avatar still:** 1:1, face fills the frame, the character's trademark expression (open smile / warm eyes without a smile / smirk behind sunglasses). Same relight logic as above.
- **Location still:** empty scene, no people, "lived-in not staged", with the light already planned for the future video's key light.
- **iPhone-style photo:** "authentic candid iPhone photo, casual imperfect framing, mild HDR, true-to-life colors, subtle sensor grain, no retouching, looks like a real photo from her camera roll."

## Step 6. Reply in the house format

1. Write a short intro (2–4 sentences) in the language the user wrote in, explaining the creative choices and why.
2. Give ONE complete English prompt per video, each in its own code block. For a batch, put a one-line header in the user's language above each block.
   Why: the generator works best in English, and the user copies each block straight in.
3. End with up to 3 short follow-up options in the user's language.
4. Deliver in chat. Build a .docx master only when the user asks ("собери в документ").

## Step 7. Check against the known failures

| Symptom | Fix |
|---|---|
| Pasted-sticker character | RELIGHT block missing or weak: name key direction + colour bounce + contact shadows |
| Props appear magically | Prop exists from frame one + PROP RULE |
| Sunrise or sunset time-lapse | LIGHT STABILITY line |
| Too polished, ad-like | Alive camera: settle-wobble, casual tilt, autofocus breath; never "tripod" |
| Dead glassy eyes | ACTING TASK with eye-work as action + safety blink line |
| Face drifts | "face and identity match @image1 100% for the entire take" + identical anchor wording |
| Overacting or puppet | "never staged, never stiff, never puppet-like"; task over choreography |
| Speech in the wrong language | "speaks ONLY English throughout, never Chinese or any other language" in TOP PRIORITY and Audio |
| Does not fit 30s | Brisk pacing note, 1.05x audio speed-up, or split with one hard cut or a continuation |

## Example of a finished reply

The user wrote in English: "Talking clip for Vivienne, 82, on why she never buys new cars. Audio attached, about 19 seconds."

> Format A, propped on a teapot at her breakfast table: the camera feels like she set it up herself. I kept her signature over-the-rims look for the single line that lands the point, and nowhere else.
>
> ```
> TOP PRIORITY (read first):
> 1. Speaks ONLY English throughout, never Chinese or any other language; lips follow @audio1 exactly.
> 2. Face and identity match @image1 100% for the entire take.
> 3. Relit from scratch for the room; never a cut-out pasted from a white background.
> 4. Reading glasses exist on her nose from frame one and move only at 11.0s.
> 5. One over-the-rims look only, at 11.0s.
>
> === REFERENCE KEY (attach in this order) ===
> @image1 — Vivienne: 82-year-old European woman, silver bob to the jaw, pale grey eyes, fine deep laugh lines, single pearl stud in each ear. Identity reference ONLY (face, hair, outfit), NEVER its lighting. Today: cream cashmere cardigan over a navy silk blouse.
> @image2 — breakfast room. Scene reference only, generic, no brands, no readable text.
> @audio1 — this audio file is the ONLY spoken content; use it exactly as recorded. Delivery: dry, amused, unhurried, a woman who has won this argument before.
>
> CRITICAL — RELIGHT: discard the reference's lighting entirely and relight her from scratch. Key: soft morning window light from camera left at shoulder height. Fill: low bounce from the white tablecloth. Colour bounce: warm amber from the oak sideboard on her right cheek. True contact shadows under her hands and teacup. Must look physically present and photographed in the location — never a cut-out pasted from a white background; never brighter than the environment.
>
> IMAGE QUALITY: clean modern flagship phone; bright, sharp, no noise, haze or vignette; pore-level skin realism, no waxiness, no plastic, no AI-smooth face; no cinematic grade, no film grain.
>
> Style: authentic phone video posted by the woman herself; never an advert.
>
> Camera movement: phone propped against a china teapot. One soft settle-wobble as it finds its lean, then locked with a slight casual tilt, subtle sensor breathing, one autofocus breath at 6.0s.
>
> ACTING TASK — VIVIENNE (fully invested; the work reads through the eyes and stillness):
> SCENE DIRECTION (unspoken): to make one younger viewer feel foolish about a car loan, kindly.
> MOTIVE (fuel): she paid cash for everything after watching her father lose the house to credit.
> GOAL: to get the viewer to admit she is right before she finishes the sentence.
> OBSTACLE: she sounds like a scold if she pushes one inch too hard.
> TACTIC: she lays out the numbers like a card hand, checking the lens after each one: did it land?
> Moment to moment:
> "«Darling, a new car loses a fifth»" — sets the teacup down, eyes to lens: does she know this?
> "«the minute you drive it home»" — small open hand toward the window: picture it.
> "«I buy them three years old»" — lowers her chin; the register drops here, this is the point.
> "«and let someone else pay for the smell»" — over-the-rims look, the faintest smile; holds.
> (Safety: gaze always engaged in the task — never frozen or glassy; natural blink cadence.)
>
> Physics: teacup has weight; cardigan sleeve slides naturally when she gestures.
> Composition: chest-up, slightly below eye level, window edge in frame left.
> Consistency: same outfit, glasses and pearls for the whole take. PROP RULE: the glasses do not appear, disappear or change design; they move only at 11.0s.
> Editing: one continuous take, no cuts.
> Technical: 9:16, 19 seconds, real-time.
> ON-SCREEN TEXT: none. (Added in post by the team.)
> Audio: lip-sync exactly to @audio1; lips completely still when the audio is silent, no added words, no other voices. Room tone of a quiet kitchen. Music: none.
> Mood & tempo: dry, warm, unhurried.
>
> SHOT BREAKDOWN:
> 0.0–1.2s — settle-wobble as the phone finds its lean; she is already looking at the lens.
> 1.2–5.5s — "Darling, a new car loses a fifth": teacup down, eyes on the lens.
> 5.5–9.0s — "the minute you drive it home": open hand toward the window.
> 9.0–11.0s — "I buy them three years old": chin lowers.
> 11.0–16.5s — THE SIGNATURE: "and let someone else pay for the smell": over-the-rims look, faint smile.
> 16.5–19.0s — post-audio beat: she lifts the teacup and sips, eyes still on the lens.
> ```
>
> Options: 1) the same clip in the retro-phone look; 2) a text-over b-roll version of this line; 3) Part 2 as a continuation.

## Before you send it

- [ ] Exactly one format was chosen, and its Step 4 changes are applied.
- [ ] Speech plus final beat fits in 30 seconds, with at most one cut.
- [ ] Sections appear in the Step 3 order.
- [ ] Identity anchors are copied word for word from the character's earlier prompts.
- [ ] The RELIGHT block names key, fill, a colour bounce from a named surface, and contact shadows.
- [ ] The character's single image-quality look is used.
- [ ] The camera is a living setup; the word "tripod" does not appear.
- [ ] The ACTING TASK directs a task, with no emotion adjectives as instructions.
- [ ] Every moving prop exists from frame one and has a PROP RULE.
- [ ] No brands, readable text, real place names or copyrighted music in the visuals.
- [ ] Audio rules match the format; on-screen text is "none".
- [ ] Commentary is in the user's language; every prompt is in English, one per code block.
