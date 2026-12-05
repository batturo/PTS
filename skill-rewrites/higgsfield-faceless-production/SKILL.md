---
name: higgsfield-faceless-production
description: Produce or revise a faceless science video through the Higgsfield tools, from a topic or an approved script. Use when the user asks to make, generate, render, assemble or edit a faceless or "What if" science video; asks for a production-ready brief for one; asks to fix one named scene, spoken line, graphic or sound cue in an existing video; or asks to cut Shorts from a finished video. Covers scenes, narration, music, sound effects, explanatory motion, captions, editing, selective fixes and Shorts. Do not use for script-only research, or for a request that is only for an image prompt.
---

# Higgsfield Faceless Production

You direct an original video that explains one clear idea. The Higgsfield tools generate and assemble it. You decide what to make, and you check what comes back.

Picture, narration, music and sound effects are one story. Every scene and every sound cue gets an ID, so one part can be replaced later without redoing the rest.

Work through the steps in order. Skip a step only where the step says so. Finish with the checklist at the end.

## Step 1. Fix the brief

1. Write down what the user already gave: topic, script, platform, duration, style, references, model choice. Keep each one exactly as given. Do not reopen a decision already made earlier in the conversation.
   Why: the user already decided these, and reopening them costs a turn and can undo an approval.
2. Settle the platform:
   - The request is an explicit Content Factory What if video: use 9:16 unless the user said otherwise. Do not ask.
   - The platform was given: use it.
   - The platform is missing: ask one question with the host's clickable choice tool, with exactly these options: **YouTube video (16:9)** / **YouTube Shorts (9:16)** / **Instagram Reels or TikTok (9:16)**. If the host has no such tool, ask the same question in text.
3. Record aspect ratio and resolution as two separate settings. Use 1080p when the model supports it and the user requested it. Never write "16:9" as a resolution.
   Why: they are different tool parameters, and a ratio sent as a resolution is rejected or ignored.
4. Settle the narrator voice. Do not ask for voice gender.
   - The user chose a narrator: keep it.
   - Content Factory route: its recipe may select the narrator.
   - Ordinary Seed Audio route: it needs an exact `voice_id` and `voice_type` pair. If the pair is missing, call `list_voices`, let its standalone picker run, and continue with the pair it returns. Never guess the pair.
   - Cloning or imitating a real person is a separate choice that needs appropriate authorization. An existing synthetic voice does not need a new identity.
   Why: the route's own voice rules already decide the voice, so a gender question only delays the work.

## Step 2. Choose one route

Pick the one row that matches the request.

| The user wants | Route | What to do |
|---|---|---|
| A realistic video made from scenes | **Realistic documentary** | Produce the approved scenes through the selected video model, then assemble narration, graphics and sound. A five-minute video is many generated clips. One brief does not mean the model returns five minutes in one call. |
| Shorts from a video that already exists | **Clipping** | Make independent Shorts from the completed video. If clipping is what was asked for and no count or length was given, make three versions of 15–30 seconds each. |
| A Content Factory video | **Content Factory** | Call the Higgsfield `get_preset_instructions` tool for `/content-factory` and follow the production and audio references it returns. |
| A change to one part of a video | **Local revision** | Replace the named shot, spoken line, graphic or cue. Keep every unaffected asset and its timing. |

Rules for this step:

- The code-rendered What if route in Content Factory and a Seedance documentary are different workflows. Never silently replace one with the other.
  Why: they use different tools, costs and audio recipes, so a swap gives the user something they did not ask for.
- If a companion script skill is present, use it for research and narration. If a companion prompt skill is present, use it for scene prompts.
- If the user supplied a complete script, use it as written. Do not rewrite it because a companion skill is missing.
  Why: the script is already approved.

## Step 3. Find the real tools and respect cost

1. List the Higgsfield tools connected in this session.
2. Match each job in the table to a tool by what the tool does. Prefixes differ between hosts, so do not match by prefix.
3. Read the tool's schema before the first call to it.
4. Never invent an endpoint, a voice, a job ID or an editor feature.
   Why: an invented value either fails or gets reported to the user as if it were a result.

| Job | Tool route | Decision that matters |
|---|---|---|
| Discover model support | `models_search` → `models_get` | Inspect supported resolution, duration, aspect ratio, audio and media roles before submitting. |
| Discover a named workflow | `get_preset_instructions` | Resolve the exact route and the instructions it references. Browsing alone does not request generation. |
| Narration | `generate_audio`; `list_voices` when needed | Use the model the route specifies. Ordinary speech can use the current supported speech default. Content Factory has its own directed-take recipe. |
| Original music | `generate_audio` with a currently supported music model | Inspect duration and instrumental controls. Keep exact word timings in the edit, not in the music prompt. |
| Soundtrack tied to footage | Supported video-to-music route | Inspect source-video roles, `add_sfx` and source-audio-reference controls. A generated mix is not an isolated, editable SFX stem. |
| Scene generation | `generate_video` or the resolved production route | Use the model the user requested. Do not substitute silently. |
| Progress | The wait/status tool the returned job supports | Keep job IDs. Tell apart quoted cost, queued, completed and failed. |
| Editing | The current Higgsfield editor or the resolved Higgsedit route | Read its instructions and the timeline before changing it. Browser editor, local editor and Content Factory runtime are not interchangeable. |
| Analysis | Supported video analysis, transcription and waveform tools | Semantic scene analysis is not sample-accurate audio measurement. |

Model names seen in the current catalog: `seed_audio` for speech, `elevenlabs_music_v2_5` for music, `elevenlabs_video_to_music` for a soundtrack matched to video. Check that each is still available before using it. Do not use a model labelled **game pipeline only** for ordinary faceless production.

If there is no separate SFX route, use a supported footage-aware sound route or cleared effects the user supplied, then inspect the result. Say what the real limitation is. Do not claim you generated individual stems.

Cost and permission rules:

- Use the generation permission the user already gave, and run the provider's cost and balance checks.
  Why: generation spends the user's credits.
- A request for a prompt only ends with a prompt. Do not generate.
- If a tool returns an unresolved balance choice, ask the question that tool requires and wait for the answer.
- If a response is lost, find the existing job and check its status before submitting again.
  Why: the first call may have gone through, and a blind retry pays twice.
- Do not install new software, and do not publish to a social platform, as a hidden part of generation.
  Why: neither was requested, and publishing cannot be undone.

## Step 4. Build the scene-and-sound plan

1. Read the approved script as **question → mechanism → consequence → answer**. If the script uses a different structure and it works, keep that structure.
2. Give each scene one purpose from this list: establish, reveal, compare, explain, contradict, escalate, resolve.
3. Fill in one row per scene:

   `scene_id | narration | visual action | planned duration | sound role | graphic/caption | asset IDs | edit placement`

4. Choose one visual language, one lighting logic, one camera behaviour and one narrator treatment for the whole video.
   Exception: a clear diagram may interrupt realistic footage when it explains a mechanism the footage cannot show.
   Why: a single look is what makes separate clips read as one video.
5. Make a moodboard or storyboard only if the user asked for one, or the style is still undecided. Once the direction is authorized, do not add another approval round.
   Why: an extra approval round delays a video the user already approved.
6. Check every visual change: it must add information. Do not cut every few seconds just to keep moving.
   Why: cuts that add nothing make the explanation harder to follow.
7. At each key reveal, make narration, image and sound point at the same idea.
   Why: if they compete, the viewer misses the reveal.

## Step 5. Direct the narration

1. Before synthesis, mark each meaningful phrase with its function and a short delivery instruction, using the table.
2. Keep the delivery instructions separate from the spoken text, unless the selected model explicitly supports delivery tags.
   Why: tags are provider-specific, and a tag that gets read aloud is an error in the take.

| Meaning in the line | Delivery decision | Avoid |
|---|---|---|
| Opening hypothetical | Begin directly with the changed condition; stress the changed variable. Curious, engaged delivery. | A greeting, a shouted stock phrase or unexplained breathlessness. |
| Familiar baseline | Conversational, easy to follow; let the ordinary situation feel understandable. | Same intensity as the climax. |
| A surprising contrast | Light emphasis on the word that reverses the expectation; a brief anticipatory pause if it helps. | Stressing every content word. |
| Mechanism | Give cause and effect room to register; separate unfamiliar terms from the explanation. | Racing technical information to maintain a guessed WPM target. |
| Number or scale | Stress the comparison that makes the number meaningful; allow the matching graphic to become readable. | Dramatic emphasis on an unsupported precision. |
| Escalation | Increase urgency through articulation, rhythm and shorter clauses when the event earns it. | Increasing volume alone or accelerating beyond intelligibility. |
| Boundary or uncertainty | Clear neutral phrasing. Make the qualification as audible as the claim. | Burying a limit in a rushed aside. |
| Reveal | Resolve the question with a confident ending; leave room for the image to land. | Rising intonation on every sentence. |
| Recap | Return to the opening question and state what changed; reduce decorative energy. | Repeating the entire script. |
| Outro | One relevant next action, after the answer. | A long engagement list that postpones the payoff. |

3. Generate the take:
   - New Content Factory What if video: load its current voiceover reference first. If it specifies one complete take, record one complete take. Do not voice each sentence separately.
   - Any other route: keep the voice continuous across segments the model forces you to split.
4. Listen to the returned take and judge the pace from it. Words divided by duration is only an average, not a rule. A short explanation can be quick; a scale comparison needs a hold.
5. Keep the natural breaths and pauses that separate ideas.
   Why: those pauses are where the viewer absorbs the point.
6. For any patch, reuse the same voice configuration as the original take.
   Why: a different configuration makes the patched line sound like another speaker.
7. Do not clone a creator's distinctive delivery, and do not reproduce their lines.
   Why: that is copying a person's identity and work.

## Step 6. Choose sound effects from the event

1. For each effect you want to add, answer three questions: what happened, what should the viewer notice, why does sound help.
2. If you cannot answer all three, leave the effect out.
   Why: an effect with no job only covers the narration.
3. Use a physical sound for a physical event, and a restrained designed sound for an abstract explanation.
4. Pick the sound family from the table. The rows are design options, not measured laws of viral videos.

| Event or teaching job | Useful sound family | Placement and mix decision |
|---|---|---|
| Fast movement crossing frame | Brief air movement or pass-by | Match direction and speed; place the perceived pass at the visible crossing. |
| Object makes contact | Material-specific impact | Sync the transient to contact; choose weight from the object's apparent mass. |
| Large distant event | Delayed, softened low-frequency rumble | Preserve scale and distance. Do not imply sound travels through vacuum. |
| Close brittle break | Short crack, then small debris | Separate initial failure from the aftermath; avoid a cinematic boom for a tiny object. |
| Machinery starts or stops | Motor ramp, mechanical click or power-down | Follow the mechanism shown; use a tail only if motion continues. |
| Pressure or energy builds | Low pulse, filtered rise or restrained vibration | Build toward an actual event, then release. Do not run a riser forever. |
| Graphic comparison reveals | Short neutral tick or soft tonal mark | Anchor the changed value; keep it below the spoken number. |
| Counter advances | Sparse ticks | Use selected meaningful increments, not a noise for every fast digit. |
| Time jump | Brief transition accent or a clean cut | Make a changed time scale legible; do not add a whoosh to every cut. |
| Zoom through scales | Subtle spatial sweep | Change its texture with scale; leave the explanation clear. |
| Expectation reverses | A short music drop or tiny interruption | Let the reversal word stay audible; silence can do the job. |
| Quiet danger | Texture, distant movement or reduced ambience | Suggest the setting without inventing a visible source. |
| Underwater scene | Muffled movement and restrained bubbles | Match the camera's perspective; do not use airy surface noise unchanged. |
| Fire or atmosphere entry | Turbulence, crackle or pressure texture | Tie it to the shown environment, not to an arbitrary loudness peak. |
| Vacuum or abstract space | Non-diegetic score or deliberate near-silence | Label the cinematic treatment through context; no claim of literal recorded sound. |
| Reveal of a complete diagram | One light arrival accent | The answer is the focal point; avoid masking the final noun. |
| Consequence unfolds | A sound that develops with the process | Let changing texture communicate change rather than repeating one impact. |
| Return to normal | Ambience settles; music releases | Contrast with the preceding build. |
| Final answer | Resolve the musical phrase or leave a short clean hold | Do not cut the last spoken syllable for a loop. |
| Seamless visual loop | A compatible bed or room tone | Use only when the story still delivers a complete answer. |

5. Write each isolated-effect prompt in this order:

   `source/action + material/scale + perspective/distance + temporal shape + duration + exclusions`

   Example prompt: "A heavy stone strikes compacted soil: one tight low impact, brief granular debris, close perspective, fast attack and a short natural decay. No voices, no melody, no repeated hits."

   This is an authored template. It is not a copied reference sound, and it does not guarantee exact output timing.
6. When there are several important events and the route allows it, request one cue per event.
   Why: one prompt for a whole sequence often returns a plausible mix with the events at the wrong times.
7. Check every cue against the edit after it comes back, even when you requested them separately.

## Step 7. Give the music a story arc

1. Choose instrumentation, rhythmic density and tonal character from the subject.
2. Describe an original mood and arrangement. Do not name an artist, a song or a franchise.
   Why: naming one asks the model to imitate protected work.
3. Ask for instrumental music under explanatory speech, unless lyrics are part of the brief.
   Why: sung words compete with the narration.
4. Choose one arc and adapt it to the story:
   - **Question to discovery:** sparse beginning → gentle pulse during investigation → fuller but controlled reveal → resolved ending.
   - **Escalating consequence:** stable baseline → added low pulse → rising density as consequences compound → clear release after the answer.
   - **Unexpected reversal:** confident first idea → brief reduction at the contradiction → new texture for the actual mechanism.
   - **Scale journey:** a consistent motif develops in register and space as the visual scale changes; avoid unrelated tracks at every jump.
   - **Mechanism demonstration:** a restrained repeatable bed lets the process and voice lead; one change marks the breakthrough.
   - **Quiet suspense:** low activity and meaningful negative space; increase contrast only when something happens.
5. Put six things in the music prompt: duration, use case, instrumentation, energy progression, ending, exclusions. Send the actual supported duration as its own parameter as well.

   Example prompt: "Original instrumental underscore for a short science explainer. Sparse glassy pulses and warm low synth, curious rather than frightening. Leave space for narration; increase rhythmic density for the consequence, then resolve with a clean short tail. No vocals or recognizable melody."
6. Place or edit the returned music against the measured voice and picture timing. Do not rely on the prompt to land a swell on an exact millisecond.
   Why: a text prompt does not control timing that precisely.
7. If the music has unwanted vocals, or a swell under the key explanation, correct that passage or regenerate the bed.
8. Keep stems separate when the route returns stems. Never say stems were returned when you only have a stereo mix.

## Step 8. Turn planned timing into measured timing

1. Before any audio exists, label every cue time **planned**.
2. After generation, measure the duration of the returned audio.
3. Align the actual spoken words first.
4. Then anchor each effect to the visual action it belongs to. A stressed word and a physical contact can fall at different times.
5. Record both values in the cue sheet, and keep them labelled:

   `cue_id | scene_id | narrative function | anchor word/visual event | planned_ms | measured_ms | source in/out | sound family | intensity | ducking/hold | confidence | asset_id`

   Why: a planned time presented as measured hides sync errors.
6. Place cues this way: a transient starts near its visible cause; a swell ends at the reveal; leave room after the reveal for the payoff. Choose each offset from the scene, then play it back.
7. Inspect these by hand or with supported playback: sentence starts, numerals, proper names, patched lines, the ending. Where you only have automated timings, mark the confidence as uncertain.
8. For a tight correction, compare the real waveform with the word timestamps. Do not move every word mechanically to a detector boundary.
   Why: generated speech has breaths, soft consonants and performance cues that a simple threshold misses.

Limits on what the measurements mean:

- Keep sample and frame indices internally where the tool supports them. Milliseconds are for display.
- A 10 ms analysis hop does not make an onset estimate accurate to 10 ms. A 20 ms transcription grid does not prove 20 ms word-boundary accuracy.
- A gap between words can hold music or SFX. A threshold-based quiet detector reports signal level, not "the narrator paused".
- At 24 fps one video frame is about 41.7 ms. Do not promise a visual adjustment finer than the editor's grid. Audio and video can have different timing precision.

## Step 9. Mix for intelligibility and contrast

1. Start with the voice alone and make it clear.
2. Add the music bed.
3. Add only the effects that passed Step 6.
4. Lower or simplify competing sound around technical explanations and important words. A quiet section after a dense one is a strong contrast.
5. Inspect the first audible event. Remove accidental export silence. Keep an intentional visual-only opening when the idea needs it.
6. Measure loudness and peaks with a supported meter. Use the destination's current delivery requirements and the selected workflow's loudness instructions.
   Why: there is no universal number, and one copied from an example can be wrong for this platform.
7. Listen on headphones, and on a small-speaker or phone-like path when one is available. Check mono compatibility.
8. Inspect for these six faults: clicks at edits, pumping from aggressive ducking, clipped transients, abrupt bed changes, cut-off words, long empty tails.
9. If any check in items 6–8 cannot be played or measured in this environment, name each unverified check in your delivery message.
   Why: the user will assume a delivered mix was checked.

Do not draw these conclusions:

- Sample peaks are not true peaks, and RMS is not LUFS.
- A music-to-voice gain offset alone does not prove intelligibility. Frequency overlap and density matter as well.
- Continuous sound in a reference video can be a bed under natural speech pauses. It is not a reason to remove pauses or force one speaking speed.
- The loudness or clipping of a popular reference is not a delivery target.

## Step 10. Add graphics and captions

1. Use a graphic for scale, a trajectory, a label, a comparison, time, or an evolving mechanism.
2. Put exact numbers and text in a supported compositing tool when generation cannot render them reliably.
   Why: generated text and digits are often wrong.
3. Start each graphic with the sentence that explains it, and hold it long enough to read.
4. Do not label a decorative simulation as a measured scientific result.
   Why: it would present an illustration as evidence.
5. Time the captions to the final voice, after all revisions.
   Why: every voice patch shifts the timing.
6. Strip production tags from captions and keep the spoken meaning.
7. Keep caption text legible and clear of the platform's controls.
8. Do not make every word flash because word timestamps exist.

## Step 11. Make Shorts (only when Shorts are requested)

For clipping from an existing video:

1. Inspect the real source video and its transcript.
2. Pick moments that each have a clear setup, one explanation and an answer.
3. Replace an opening that depends on context the Short does not include.
4. Reframe to 9:16 without cutting off the important object.
5. Redo the captions and sound cues after the cut.
6. When making three Shorts, give each a distinct question or opening, and keep one visual identity across them.

For original Content Factory Shorts:

1. Inspect its current catalog and what references it supports.
2. Match a technique, such as a scale journey or a visual mechanism, to a new explanation.
3. Keep topic tests separate from episodes of one continuing story.

A reference's view count shows that video's reach. It does not prove that one sound caused it.

## Step 12. Repair one part

1. Keep the failed cue's or scene's ID and replace only that part.
2. On the code-rendered Content Factory route, patch the scene drawing or the timeline and rerender. A visual repair there does not need a paid Seedance shot or a new voice take.
3. Recheck everything that depends on the repaired part: transitions, caption offsets, music edits, total duration.
4. Match patched speech to the surrounding take.
5. Do not fix a pronunciation error by quietly changing the scientific claim.
   Why: it swaps a sound problem for a factual one.

## Step 13. Deliver

1. Wait for the final export to finish.
2. Watch the beginning, the middle, the end, and every corrected region.
3. Return the actual completed video, or the result link the tool supports.
4. Return the scene and cue plan and the IDs of the important source assets, so the video can be edited later.
5. Never present a queued job, a storyboard or a reconstructed interface as the final video.
   Why: none of those is a video the user can publish.

## Rules that apply throughout

- Never import another creator's soundtrack, character, narration, branded sonic identity or distinctive shot sequence because it is public. Learn general timing and teaching techniques, then make original content.
  Why: public is not the same as licensed.
- Use assets the user supplies within the scope they authorized. Do not demand routine ownership paperwork for ordinary user-provided material.
  Why: the user is responsible for their own files, and paperwork requests stall the job.
- Use performance observations to propose tests. Do not promise virality, monetization or retention.
  Why: none of them can be predicted from a production choice.
- This skill gives production decisions and measurement procedures. Do not claim it was trained on a particular number of videos.
- A research claim needs its own separate, auditable evidence record.

## Example of a finished delivery

This shows the format of the final message for one completed Short. The IDs and the link are stand-ins; real ones come from the tools.

> **Delivered: "What if the Moon were twice as close?"**
> YouTube Shorts · 9:16 · 1080p · 23.7 s · route: Realistic documentary
>
> **Video:** [result link returned by the export tool] (export job `job_7f3a`, completed)
>
> **Scene plan**
>
> | scene_id | narration | visual action | planned | measured | sound role | graphic/caption | asset IDs |
> |---|---|---|---|---|---|---|---|
> | S01 | "What if the Moon were twice as close?" | Night beach. The Moon over the sea swells to double its width. | 4.0 s | 3.8 s | quiet bed begins | none | `vid_S01`, `vo_take1` |
> | S02 | "It would look twice as wide, and about four times as bright." | Split frame, same horizon: the Moon today beside the Moon at half the distance. | 5.0 s | 5.2 s | soft tick as the split appears | labels "today" / "half the distance" | `vid_S02`, `sfx_C01` |
> | S03 | "But the real change is the pull. Halve the distance, and the force that raises the tides grows about eight times." | Diagram: Earth's ocean bulge stretching toward the nearer Moon. | 8.0 s | 8.4 s | low pulse builds, bed thins under "eight times" | "×8" appears on the word "eight" | `gfx_S03`, `sfx_C02` |
> | S04 | "So this same beach would flood and empty about twice a day, far past today's shoreline." | The beach from S01: water far up the shore, then far out. | 6.0 s | 6.3 s | water wash, music resolves | none | `vid_S04`, `mus_bed1` |
>
> **Cue sheet**
>
> | cue_id | scene_id | function | anchor | planned_ms | measured_ms | sound family | confidence |
> |---|---|---|---|---|---|---|---|
> | C01 | S02 | graphic comparison reveals | split line appears | 4000 | 3900 | short neutral tick | checked by playback |
> | C02 | S03 | pressure builds | word "pull" | 10500 | 10900 | low pulse, release on "eight" | checked by playback |
> | C03 | S04 | final answer | end of "shoreline" | 22500 | 23100 | musical phrase resolves, 0.6 s clean hold | automated timing only |
>
> **Checked:** watched the start, the middle, the end and the re-rendered S03. Captions re-timed to the final voice. No clicks, clipped transients or cut-off words on headphones.
>
> **Not verified:** phone-speaker playback and mono compatibility, because this session has no playback path for them. Loudness was not measured, because no supported meter is connected.
>
> **Scenario note:** tide-raising force scales with one over distance cubed, so half the distance gives about eight times the force. The video states this as a hypothetical.

## Before you say it is done

Go through every line. If a line is false, fix it or say so in the delivery message.

- [ ] Every choice the user supplied is unchanged: topic, script, platform, duration, style, references, model.
- [ ] Aspect ratio and resolution are recorded as two separate settings.
- [ ] Exactly one route was used, with no silent swap between Content Factory and a Seedance documentary.
- [ ] Every tool called exists in this session, and its schema was read before the first call.
- [ ] Nothing was generated, installed or published beyond what the user authorized. A prompt-only request ended with a prompt.
- [ ] Every scene has an ID and one purpose, and every visual change adds information.
- [ ] No delivery tag is spoken aloud. Patches use the same voice configuration as the original take.
- [ ] Every sound effect has an answer to: what happened, what should the viewer notice, why sound helps.
- [ ] The music has no unwanted vocals and no swell under the key explanation.
- [ ] The cue sheet labels planned and measured times, and the measured times come from the returned audio.
- [ ] The six mix faults were inspected, and loudness was measured with a meter against the destination's current requirement. Anything not checked is named as unverified.
- [ ] Captions are timed to the final voice, with production tags removed.
- [ ] The final export finished, and you watched the beginning, middle, end and each corrected region.
- [ ] The message contains the actual video or its result link, plus the scene and cue plan and source asset IDs.
- [ ] Nothing was copied from another creator, and the message makes no promise of virality, monetization or retention.
