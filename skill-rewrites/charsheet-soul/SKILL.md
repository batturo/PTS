---
name: charsheet-soul
description: The house method for writing character sheet prompts for Higgsfield (Soul 2.0 + Soul Cinema) - 3-panel character cards, face anchors, paired cards, face-fix edits and masked characters. Use whenever the user asks for a character prompt, character card or character sheet, says "сделай персонажа по фотке/описанию", asks for paired cards, a face anchor (Soul Cinema close-up) or a face-fix, or sends a character profile (name, backstory, appearance) or an appearance reference, even if the words "character sheet" are never used. Also use for edits to an existing card (change outfit, hairstyle, age, face paint). Do not use for video prompts of a character (use ugc-influencer-video).
---

# CHARSHEET-SOUL: character cards in the user's house system

The user is a Higgsfield prompt engineer. The output is a ready-to-paste generation prompt.

Work through the steps in order. Finish with the checklist at the end.

## Step 1. Decide what to write

Pick exactly one row.

| The user asked for | Write |
|---|---|
| "A character", with no further detail | A 3-panel sheet (Step 3) |
| A face, an anchor, or "what he looks like without the costume" | A Soul Cinema face prompt (Step 4) |
| Two cards for the same person (a look change), or a couple | Paired cards: two 3-panel sheets with anchors copied word for word (Step 3) |
| A finished card whose left full-body face is mushy or a different face | A face-fix edit (Step 5) |
| A change to one element on a finished card | An element-replacement edit (Step 5) |

The full pipeline, for context:
1. **Soul Cinema, the face.** A TIGHT head-and-shoulders portrait with maximum identity detail. This close-up is the anchor and is never regenerated.
2. **Soul 2.0, the looks.** 3-panel cards and full-figure outfits fitted to the locked face, with the same anchors word for word.
3. **Assembly** in Seedream, Nano Banana or ChatGPT around the untouched portrait. Changes (a scar, a haircut, an item, dirt) are made surgically with masks. Edits to finished cards use the face-fix edit, not regeneration.

## Step 2. Settle the choices before writing

1. Pick the anchors: **2–3 per character** (moles, scars, freckles, heterochromia, an accessory). Write them as `(signature anchor — X; second anchor — Y; third anchor — Z)`.
   - In a batch, no two characters share an anchor.
     Why: shared anchors make different characters converge on one face.
   - On paired cards or a look change, copy the anchors WORD FOR WORD; only hairstyle, makeup, expression and outfit change.
     Why: any rewording reads to Soul as a different person.
2. If the face is covered (mask, helmet, face paint), move the anchors to visible skin (stubble, scars on chin or lip) and to fixed costume details (a specific groove on the helmet, rows of buckles, a belt buckle). See Step 3, masked characters.
3. Pick the background:
   - **Default, flat grey:** `smooth solid plain mid-grey seamless studio background, one perfectly even flat grey tone with no texture, no mottling, no gradient, no vignette, the floor blending into the same flat grey`
   - **"Alive"** (use when the user says it "looks AI" or "pasted to the background"): `neutral mid-grey seamless studio backdrop with a soft mottled painterly texture and a gentle natural vignette toward the frame edges, the floor fading into the same grey` plus, always: `The subject stands well in front of the backdrop with a soft natural shadow falling behind him/her — real photographic depth and separation from the wall.`
   - **White:** `clean pure white seamless background`
4. Pick the photo block:
   - Editorial or beauty characters: `Editorial fashion photography, shot on Hasselblad, 85mm f1.4, shallow depth of field, hyperrealistic, ultra detailed skin texture, 8k`
   - Dark or cinematic characters: `Photorealistic cinematic character photography, shot on a cinema camera, 85mm, hyperrealistic, ultra detailed material textures, 8k`
   - Always follow it with the anti-plastic block: `photorealistic with completely matte unretouched natural skin showing authentic visible pores, fine peach fuzz, natural skin imperfections, real human texture, no plastic skin, no doll-like overdone features, no airbrushing, no skin smoothing, no porcelain finish, no CGI rendering`.
   - Never write "porcelain skin" as a positive.
     Why: it produces plastic skin.
5. Pick the light:
   - Alive lifestyle characters, one of: `Professional studio beauty lighting — large soft flattering light sources with gentle wrap-around falloff, soft natural shadows behind the subject on the backdrop, delicate natural sheen on the skin, no harsh speculars, no over-glamour` or `Soft directional studio daylight from one side like a large window — gentle natural falloff, soft real shadows behind the subject, real lookbook photography depth`.
   - Dark characters: `Low-key moody directional studio lighting from a high frontal-side angle` plus, always, `both sides of the figure still clearly readable for reference`.
   - Never use "perfectly even flat lighting + no specular highlights" for an alive character.
     Why: it dries the image into CGI.
6. Pick the poses:
   - Lookbook, not passport. Full body: weight on one leg, a hand in a pocket or on a bag strap. Frontal: `calm soft editorial gaze, relaxed alive eyes, the faintest hint of warmth at the corners of her lips`.
   - Use a hard "passport photo, NO smile" only if the user asks for "like an ID photo".
     Why: it gives a dead, creepy stare.
   - If the pose is symmetrical, write `BOTH arms hanging identically, shoulders perfectly LEVEL`, and in the anatomy line `PERFECTLY SYMMETRICAL PHYSIQUE — both shoulders same height and width`.
     Why: different hand positions in the text produce tilted shoulders in the image.
7. If a choice is still open (background, a couple's state, glasses on the face or in the hand), pick the default and plan one line telling the user how to change it. Ask at most one clarifying question in total.
   Why: the user wants the prompt now, not a questionnaire.

## Step 3. Write a 3-panel sheet

Panels: Panel 1 full body / Panel 2 side-profile MEDIUM bust (strict 90°) / Panel 3 frontal MEDIUM bust.

1. Write the blocks in exactly this order:

```
[Opener: background + photo block + no-IP + face consistency + CRITICAL IDENTITY + "FULLY CLOTHED in the same outfit in all three panels"]
Panel 1 (left third) — Full body shot: [pose + expression]
Panel 2 (center third) — Side profile MEDIUM bust portrait: [canonical framing + what is visible]
Panel 3 (right third) — Frontal MEDIUM bust portrait: [canonical framing + expression]
Important framing rule for panels 2 and 3: face occupies upper-middle third of the panel, shoulders and upper chest fully showing, NO tight extreme face crops.
Character — strict facial consistency: [ethnicity, age, skin, face, hair, (anchors), makeup/grooming line, build]. Realistic human anatomy, five fingers per hand.
Outfit (identical in all three panels, [aesthetic]): [items with no-IP qualifiers] + Modest block.
Lighting & rendering: [light] + Face must remain identical across all three panels — same bone structure, same signature anchors, same person photographed three times. Panels 2 and 3 strictly medium bust framing, never tight face crops. [palette] palette, [quality line].
```

2. Put everything critical in the FIRST paragraph: age, ethnicity, gender, baldness or beard or face paint, and FULLY CLOTHED. Put the Outfit block before, or right after, the Character block.
3. Keep the whole prompt at or under about 3,500 characters. Count them.
   Why: Soul silently cuts the tail of a long prompt (real cases: a naked old man; a 40-year-old instead of an 82-year-old).
4. Keep the line "16:9 aspect ratio" in the card text, even though the ratio is set in the platform UI. Write no other aspect-ratio text.
   Why: it is part of the house canon.
5. Add the mandatory blocks:
   - **Men:** a grooming line (`Soft natural masculine grooming with no visible makeup... matte-natural skin finish` plus facial hair: either specific stubble or `completely clean-shaven smooth face without facial hair`) and the LEAN block, always: `LEAN ANGULAR face — NOT round, NOT chubby, NO double chin, NO neck fullness, sharp defined jawline with visible bone structure`, and in the body `LEAN ATHLETIC build — NOT heavyset, NOT bulky-fat`.
     Why: Soul fattens men.
   - **Women:** a makeup line, either `COMPLETELY BARE NO-MAKEUP FACE — absolutely no makeup...` or a specific makeup written as an anchor (for example `GLOWING MINIMAL NATURAL MAKEUP — fresh dewy-but-matte skin finish, groomed natural brows, a hint of mascara, soft natural rosy lip tone`).
     Why: without it, Soul applies heavy default makeup.
   - **Modest block, always:** `Modest fully-clothed editorial styling, no sexualized framing, no revealing styling, opaque thick fabric only, no see-through fabric, no body emphasis, conservative natural styling, fully covering torso.` Fix risky items this way: straps → a solid top; off-shoulder → bateau; sheer → opaque; mini → thick tights; crop top → hem meeting a high waist, "only a narrow sliver of midriff".
     Why: revealing styling gets the generation blocked or the card unusable.
   - **No-IP, always:** `No real brand logos, no commercial branding, no copyrighted graphics or text, no monogram patterns, no designer brand prints, no copyrighted accessories. No celebrity likeness, no real-person likeness, no movie character references — character is an original generic {archetype} archetype only with his/her own original face. ALL graphics and patterns must be original generic abstract designs.`
     - Celebrities or movie characters in the references: take only the archetype, styling and build; the face and design are original (bat gear: no bat ears, no chest emblem; sneakers: `strictly not a three-stripe layout`).
     - Exception, the user's own product: copy the branding word for word and add `The [product] worn is the model's own branded product — keep all branding details exactly as specified.`
     Why: real likenesses and brands are IP the user cannot use.
   - **No weapons on cards:** `His hands are EMPTY in every panel — no weapons anywhere on the sheet`, with empty holsters or mounts (`EMPTY holster`, `twin EMPTY scabbard mounts`). In video, the weapon comes back via `Action-critical prop for this shot only: ...`.
     Why: weapons on the reference card leak into every later generation.
   - **Critical props and styling** (glasses, face paint, jewellery, wet hair, paint): always write `identical in all three panels`.
6. Apply the proven Soul 2.0 fixes. Breaking one of these gives a failed generation.
   1. Negations do not work ("sunglasses OFF" is ignored). Write it positively: `completely bare face with her eyes fully visible, no eyewear of any kind`, and do not use the word "sunglasses" in the clean panels. Warn the user that an accessory from panel 1 still bleeds into panel 2 about half the time, and that a reroll fixes it.
   2. For a covered top on a woman, write `TURTLENECK`. "High neckline" is ignored.
   3. For ethnicity, write `EUROPEAN woman/man with FAIR LIGHT PALE skin`. "Caucasian" is ignored on glam archetypes.
   4. Age:
      - Old: `genuinely elderly, visibly aged wrinkled face, NOT young, NOT middle-aged`.
      - Softened old: `exceptionally well-preserved X-year-old who looks like ... in her late 60s` plus `NO deep heavy furrows, NO leathery texture`.
      - Young: `clearly reads EARLY TWENTIES — NOT thirty, NOT mature: soft youthful cheeks, smooth unlined forehead`.
   5. Strong features (baldness, a long beard, face paint, oversized glasses): write them three times, in the opener, in each panel, and in Character. Otherwise Soul drops them.
   6. Jewellery by count: `exactly TWO slim gold bangles on one wrist and none on the other`. Otherwise Soul piles them on. For small pieces under a beard or collar, spell out where they are visible (`visible at the sides of the neck where the beard narrows`).
   7. Lock the outfit three times: in the opener `She wears ONE SINGLE OUTFIT across the entire sheet`; in panels 2 and 3 `wearing the SAME [coat] over the SAME [top] as in the full body shot`; and in the heading `Outfit (identical in all three panels...)`.
   8. Eyes without the contact-lens look: `natural soft green eyes — muted sage-green with warm hazel flecks, NOT saturated emerald, NO colored-contact-lens look`.
   9. For aliveness instead of AI sterility, combine the textured grey backdrop, the shadow behind, directional light and lookbook poses (Step 2). A flat even background plus a passport face gives a "sticker".
7. Masked characters and face paint:
   - Face paint is `REAL greasepaint sitting on real human skin: visible pores and stubble showing through the paint, cracked and faded in places`, and the pattern is an anchor `identical in all three panels`.
   - A mask or helmet: describe geometry (dome, slits, rim) and wear concretely. A half-helmet with an open mouth: `ends in a clean ANGULAR LOWER EDGE just above the mouth — mouth, jaw and chin fully EXPOSED`.
   - If the character also has a "civilian" card, the visible anchors match it word for word.
8. Do not add a NEGATIVE CONSTRAINTS section.
   Why: it is not part of the house format, and negations do not work in Soul anyway.

## Step 4. Write a Soul Cinema face prompt

Write, in this order:
1. `Cinematic close-up portrait photograph of a real man/woman — head and shoulders framing, face filling the frame at maximum identity detail.`
2. The photo block and the anti-plastic block (Step 2.4).
3. The no-celebrity part of the no-IP block.
4. A Character block with maximum facial detail and the anchors.
5. A neutral clothing base (plain black tee).
6. The light, with the note "every pore and scar clearly readable".

No costume, no poses, no panels.

## Step 5. Write an edit

**Face-fix** (the left full-body face is mushy or a different face): redraw ONLY the head, using this template:
```
Edit the existing image. Keep the three-panel layout, {bg} background, outfits, poses and both right portrait panels completely unchanged.

LEFT PANEL FACE FIX: In the left full-body panel, redraw ONLY the head and face of the {woman/man in outfit} so it becomes the same identical face as in the frontal portrait panel on the right — identical facial structure, identical features, {anchors verbatim}. Make the face sharp, crisp, photorealistic, with natural matte skin texture and correct proportions at full-body scale — no blurry, no mushy, no simplified face. Do not change the pose, body, {outfit} or framing of the left panel.

Photorealistic result, no plastic skin, no smoothing, preserve the original lighting and colors.
```
If the panel has glasses, a head tilt or raised hands, lock each one explicitly.
Why: otherwise the editor "tidies" them away.

**Element replacement:** `Replace ... in every panel where visible. Match fabric texture, stitching and lighting exactly. No other changes.`

## Step 6. Reply

1. Write commentary in the language the user wrote in. Keep it short, with no preamble.
2. Put every generation prompt in English, in its own code block.
   Why: Soul is prompted in English, and the user pastes each block directly.
3. Deliver an edit as the FULL rewritten prompt, never a diff.
   Why: the user pastes the whole prompt; a diff makes them assemble it by hand.
4. For a batch of 5 or more prompts, assemble them into a .docx.
5. Name the real production risks plainly: what Soul may fail to hold, and why.
6. If you chose a default at a fork, add one line saying how to change it.
7. Do not generate a test image unless the user explicitly asks ("чекни", "check it").
   Why: the user asked for "the prompt right away, no test".

## Example of a finished reply

The user wrote: "Character card: Mateo, 34, Argentine mountain guide, weathered, friendly."

> Three-panel sheet on the "alive" grey backdrop, lookbook poses. Anchors: a nick in the left eyebrow, a scar across the right knuckles, and a braided leather cord on the left wrist. Risk: Soul tends to soften "weathered" into a smooth 25-year-old; the age and skin lines are repeated to hold it, but a reroll may still be needed. Want the flat grey background instead? Say "flat grey".
>
> ```
> Neutral mid-grey seamless studio backdrop with a soft mottled painterly texture and a gentle natural vignette toward the frame edges, the floor fading into the same grey. The subject stands well in front of the backdrop with a soft natural shadow falling behind him — real photographic depth and separation from the wall. Photorealistic cinematic character photography, shot on a cinema camera, 85mm, hyperrealistic, ultra detailed material textures, 8k, photorealistic with completely matte unretouched natural skin showing authentic visible pores, fine peach fuzz, natural skin imperfections, real human texture, no plastic skin, no doll-like overdone features, no airbrushing, no skin smoothing, no porcelain finish, no CGI rendering. No real brand logos, no commercial branding, no copyrighted graphics or text, no monogram patterns, no designer brand prints, no copyrighted accessories. No celebrity likeness, no real-person likeness, no movie character references — character is an original generic mountain-guide archetype only with his own original face. ALL graphics and patterns must be original generic abstract designs. CRITICAL IDENTITY: a 34-year-old LATIN AMERICAN man with sun-weathered olive skin, clearly reads EARLY-TO-MID THIRTIES — NOT twenty, NOT fifty. He wears ONE SINGLE OUTFIT across the entire sheet and is FULLY CLOTHED in the same outfit in all three panels. 16:9 aspect ratio.
> Panel 1 (left third) — Full body shot: weight on his right leg, left thumb hooked in a backpack strap, an easy half-smile.
> Panel 2 (center third) — Side profile MEDIUM bust portrait: strict 90° profile facing left, wearing the SAME jacket over the SAME henley as in the full body shot, eyebrow nick visible.
> Panel 3 (right third) — Frontal MEDIUM bust portrait: calm soft editorial gaze, relaxed alive eyes, the faintest hint of warmth at the corners of his lips.
> Important framing rule for panels 2 and 3: face occupies upper-middle third of the panel, shoulders and upper chest fully showing, NO tight extreme face crops.
> Character — strict facial consistency: 34-year-old Latin American man, sun-weathered olive skin with fine crow's feet, LEAN ANGULAR face — NOT round, NOT chubby, NO double chin, NO neck fullness, sharp defined jawline with visible bone structure, short dark wavy hair, short even dark stubble (signature anchor — a vertical nick through the outer left eyebrow; second anchor — a pale scar across the right knuckles; third anchor — a braided leather cord on the left wrist, identical in all three panels). Soft natural masculine grooming with no visible makeup, matte-natural skin finish. LEAN ATHLETIC build — NOT heavyset, NOT bulky-fat. Realistic human anatomy, five fingers per hand.
> Outfit (identical in all three panels, practical alpine): faded olive softshell jacket, no logos, charcoal henley, tan hiking trousers, worn brown leather boots. Modest fully-clothed editorial styling, no sexualized framing, no revealing styling, opaque thick fabric only, no see-through fabric, no body emphasis, conservative natural styling, fully covering torso.
> Lighting & rendering: Soft directional studio daylight from one side like a large window — gentle natural falloff, soft real shadows behind the subject, real lookbook photography depth. Face must remain identical across all three panels — same bone structure, same signature anchors, same person photographed three times. Panels 2 and 3 strictly medium bust framing, never tight face crops. Olive and tan palette.
> ```

## Before you send it

- [ ] The prompt type matches the Step 1 table.
- [ ] 2–3 anchors, unique within the batch, and copied word for word on paired or edited cards.
- [ ] Age, ethnicity, gender, strong features and FULLY CLOTHED are in the first paragraph.
- [ ] The prompt is at or under about 3,500 characters (counted).
- [ ] The block order matches Step 3, with "16:9 aspect ratio" and no other ratio text.
- [ ] Grooming + LEAN block for men, or a makeup line for women.
- [ ] Modest block and no-IP block are present; no weapons in hands.
- [ ] Strong features appear three times; the outfit is locked three times; jewellery is given by count.
- [ ] No negations where a positive phrasing exists, and no "porcelain skin" as a positive.
- [ ] Commentary is in the user's language; prompts are in English, each in its own code block; edits are full prompts, not diffs.
- [ ] Production risks are named; any default chosen at a fork has a one-line "how to change it".
- [ ] Nothing was generated unless the user asked.
