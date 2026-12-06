# Ghost Rows

*Per-agent habit edits as a short list of neuron-row turns on one shared language model: about 94 KB per agent, switched per request, removed exactly, and still there after 4-bit compression*

**Benny Goldstein** · Benny Labs Foundation, New York · b@bennylabs.org
Working paper, December 2026 · **Patent pending · Available for license:** b@bennylabs.org

## Abstract

Reasoning models waste a large share of their output second-guessing themselves. They restate steps they have already taken, re-check answers they already have, and sometimes run until the output limit with no answer at all. This paper describes Ghost Rows, a way to change that kind of habit inside the model without training, and to give every agent served by one shared model its own habits.

A Ghost Rows edit is a short list of turns. A finder picks about a hundred hidden units, in the late layers of the model, whose write vectors push it toward the habit. Each of those write vectors is turned by a small angle away from the habit's direction, with its length kept exactly. The list is stored apart from the model as a file of about 94 KB, applied per request on one loaded copy of the weights, and removed bit for bit.

On Qwen3.5-9B, turning 114 units by 10 degrees cut the tokens spent on unseen reasoning prompts by 17.7%, cut runs that hit the output limit from 69 to 31 of 360, and raised right answers from 76.1% to 86.9%. The same turn on 114 random units, or about a random direction, cut only 2.8 to 4.2%. On Qwen3.8-27B, with units found afresh, a 15-degree turn cut tokens by 19.2% with accuracy held (94.8% to 95.9%). On a 70B model from a different family, DeepSeek-R1-Distill-Llama-70B, the same recipe cut tokens by 28.5% with right answers 93.3% to 94.3%, against about 6% for random units. On a mixture-of-experts model, gpt-oss-20b, where the units sit inside individual experts, it cut tokens by 22.9% with right answers 97.0% to 97.2%, while random units cut nothing. An edit made before real 4-bit quantization survived it: the turn measured 9.99 degrees after compression, against 10 degrees before, and still cut tokens by 16.6% while raising right answers from 75.8% to 86.9%. Per-request switching cost 0.8% of throughput and gave every request the same tokens as a model dedicated to its agent. Stacked with a one-line instruction and a loop rule on a 4-bit build, the edit helped cut tokens by 31.7% and raise right answers from 56.8% to 78.6%.

**Keywords:** model editing, mixture of experts, reasoning models, overthinking, feed-forward write vectors, norm-preserving rotation, multi-tenant serving, quantization, activation steering, Qwen, Llama, gpt-oss

## 1. Introduction

A model that reasons before it answers pays for every token it thinks. Much of that thinking is not new work. Phrases such as "Wait", "let me double-check" and "Actually" open a further check after a result is already in hand. On small models the habit can run away: the model re-checks until it hits the output limit and never writes an answer. That costs time, energy and money, and it turns right answers into missing ones.

There are known ways to change a habit like this, and each has a cost. Fine-tuning and adapters need data and a training run for every change. Activation steering adds a vector at every token, whatever the model is doing, and must be tuned against the damage it does. Removing a direction from all the weights acts everywhere at once. And all of these, once written into a shared model, apply to every user of that model.

This paper asks for something smaller. Can a habit be changed by turning a handful of write vectors, so few that the whole edit fits in a file of under 100 KB? Can that file be held apart from the model, so that one loaded model serves many agents, each with its own habits? And can the edit be dialled, taken back exactly, and carried through 4-bit compression?

The answer, on four open models from three families, from 9B to 70B and including a mixture-of-experts model, is yes. Figure 1 shows the picture.

![Figure 1. One shared model and many small edit cards. A single copy of the weights is loaded once. Each agent has its own card, a short list of turned rows of about 94 KB, which is applied only to that agent's requests.](fig1-shared-model.jpg)

The work builds on a public release by Igor M. Zhuk, Cuckoo v1 [1, 2], which showed that signed, length-keeping rotations of about a hundred feed-forward rows can change how a shrunken Qwen3.5-9B reasons. Our contribution is what turns that observation into a system: our own finder for the units and the direction; per-agent edit files on one shared model, switched per request and removed exactly; the angle as a dial in both directions; editing before quantization, with a check that the turn survived; and stacking the edit with a prompt instruction and a loop rule. Section 7 sets out the relation in detail.

## 2. Background

### 2.1 Write vectors

A decoder language model passes a hidden state through a stack of layers. Each layer has an attention block and a feed-forward block. The feed-forward block computes the activations of many hidden units, 12,288 per layer in Qwen3.5-9B, and adds to the hidden state each unit's activation times a fixed vector. That fixed vector is the unit's **write vector**: one column of the block's output (down) projection. Some publications call it a row. It sets the direction in which the unit pushes the hidden state whenever the unit is active.

Feed-forward units have long been read as keys and values: they fire on patterns and write toward ideas [3, 4]. If a handful of units write toward "doubt", turning their write vectors a little should change how often the model doubts, without touching anything else.

### 2.2 The habit

We measure second-guessing directly. A **cue** is a phrase that opens a re-check, such as "Wait", "double-check" or "Actually". Counting cues per output, together with tokens, runs that hit the limit and right answers, tells us how strong the habit is and whether an edit changed it.

## 3. The method

### 3.1 Finding the units

A finder, run once on a separate split of prompts that never overlaps the test set, picks the units, the direction of the habit in each layer it uses, and the angle. It reads the model's own plain outputs and needs no training, no labels beyond the outputs themselves, and about one pass of ordinary generation. Everything it chooses is frozen before the test split is run.

This paper describes what the finder produces and how the result behaves. The finder itself is not set out step by step here; it is available under license. On Qwen3.5-9B it picked units in the model's last layers. We kept the list at 114 units, the size of the earlier public list [1, 2], so the two could be compared fairly; Section 5.7 shows what happens with more.

### 3.2 The turn

Each selected write vector is turned by a small angle, in the plane it shares with the direction, away from the direction. Its length does not change. Nothing else in the model changes.

![Figure 2. The turn. A write vector is turned by a small angle, here 10 degrees, away from the habit's direction. It stays in the same plane and keeps exactly the same length, so the unit still fires as before; it simply pushes in a slightly different direction.](fig2-the-turn.jpg)

The turn is an added push, not a removal. Before the edit the selected write vectors were almost at right angles to the direction (mean cosine +0.03). Removing the direction from them, as orthogonalization methods do [5], would barely change them. Turning them moved the mean cosine to −0.14, a small, deliberate push away from doubt. Setting the same units to zero did nothing.

### 3.3 The edit file

An edit is stored as a list. Each entry names a layer, a unit, a direction and an angle. For 114 units on Qwen3.5-9B the file is 93,588 bytes, against a checkpoint of 19.3 GB: about one two-hundred-thousandth of the model. Reading and checking a file took 0.76 ms, applying it 3.5 ms and removing it 0.10 ms (medians).

Because the turn is computed from the stored write vectors, removing it restores them exactly. Every edit is logged in an append-only log whose entries are chained by hashes, so any change can be traced and any tampering is found.

### 3.4 Edit first, then shrink

Models are commonly served at 4 bits per weight or fewer. Quantization moves every weight a little, and a small deliberate turn might be lost in that noise. Ghost Rows makes the edit at full precision, then quantizes, then measures the angle each edited write vector still carries, against the same write vector of the unedited model quantized the same way. The build serves only if the turn is still there.

![Figure 3. Edit, then shrink. The turn is made at 16 bits, the model is compressed to 4 bits, and the turn is measured again: 10 degrees in, 9.99 degrees out.](fig3-edit-then-shrink.jpg)

### 3.5 The angle is a dial

The angle need not be fixed. A score for each habit, set per agent or per request, sets the angle of that habit's list. A positive score turns the write vectors away from the direction and weakens the habit. A negative score turns them toward it and strengthens it. Several habits can each have their own list and their own dial.

![Figure 4. The angle as a dial. The same list at half, full and one-and-a-half times its angle. Turning further away from the direction weakens the habit more; turning toward it strengthens it.](fig4-the-dial.jpg)

### 3.6 Per-request switching

On a shared server, requests from different agents are batched together. Ghost Rows computes the edited layers' output for each request with that request's own list, or with the plain weights for a request with no agent. The stored weights are never modified and no second copy of the model is loaded.

![Figure 5. Per-request switching. One loaded model serves three agents in the same batch. Each request is computed with its own agent's card, or with no card. The shared weights are never changed, and the switching costs under 1 percent extra (0.8% measured).](fig5-per-request.jpg)

### 3.7 Stacking

The edit acts inside the model. Two other tools act from outside: a one-line instruction in the prompt (a "card"), and a loop rule in the serving engine that closes the reasoning when a 64-token window repeats an earlier one almost word for word, so the model writes its answer. Because they work at different points, they can be used together.

## 4. How it was tested

The main tests used two open reasoning models: Qwen3.5-9B (32 layers, hidden size 4,096) and Qwen3.8-27B (64 layers, hidden size 5,120), with reasoning on. A third model from a different family, DeepSeek-R1-Distill-Llama-70B (80 layers, hidden size 8,192), was tested afterwards with the same frozen procedure (Section 5.3), and then a mixture-of-experts model, gpt-oss-20b (24 layers, hidden size 2,880, 32 experts per layer, about 3.6B of 21B parameters active per token) (Section 5.4). For each test the prompts, the split into finder and test sets, and the pass marks were fixed in a manifest, and its hash recorded, before any test output was generated.

- **Prompts.** 160 prompts with one checkable answer (80 number problems, 80 questions of fact) and 200 problems from GSM8K [6], split into a finder split of 180 and a test split of 180. For the 27B model and some later tests, 100 harder prompts were added (competition problems and generated multi-step problems).
- **Sampling.** The models' recommended reasoning settings (temperature 1.0, top-p 0.95, top-k 20), seeds 1 and 2, output limit 4,096 tokens unless stated. Random draws were fixed per prompt, seed and step, so every arm of a prompt saw the same random numbers.
- **Measures.** "Right" means the final stated answer equals the known answer; a run whose reasoning never closes counts as wrong. "Tokens" is the mean generated per run. "At limit" counts runs that hit the output limit. A run "loops" if a 64-token window matches an earlier one at 58 or more positions.
- **Controls.** Every main test had three controls of the same size: 114 **random units** in the same layers turned the same way (three draws), the selected units turned about a **random direction**, and the selected units **set to zero**. A separate **harm set** of 100 plain questions, answered without reasoning, checked for damage outside reasoning.

## 5. Results

### 5.1 The 9B model: fewer tokens, more right answers

**Table 1.** Qwen3.5-9B, 16-bit weights, test split of 180 prompts by two seeds (360 runs), output limit 4,096 tokens.

| Arm | Right | Tokens | Cut | Runs at limit | Runs looping | Cues per output |
|---|---|---|---|---|---|---|
| Plain | 76.1% | 1,938 | – | 69 | 21 | 4.13 |
| **Ghost Rows, 114 units, 10°** | **86.9%** | **1,595** | **17.7%** | **31** | **12** | **0.91** |
| Random units (three draws) | 76.1–79.2% | 1,856–1,885 | 2.8–4.2% | 61–69 | 11–15 | 3.5–3.8 |
| Random direction | 78.6% | 1,885 | 2.8% | 63 | 11 | 3.90 |

The edit cut tokens by 17.7% and more than halved the runs that hit the limit. Right answers rose by 10.8 points: 53 answers went from wrong to right and 14 from right to wrong. The controls did almost nothing. Against the mean of the random arms the edit saved 273 tokens per prompt (95% interval 198 to 348). Cues of second-guessing fell by 78%.

Two findings matter most. **Which units are turned decides the effect.** The random units received the same push against the same direction and barely moved. **The direction matters too.** The selected units turned about a random direction did nothing. In the first, shorter test (limit 2,048), setting the selected units to zero also did nothing, so the gain is not from silencing units but from pointing them elsewhere.

We also tried two other ways of picking the units, one built on spans of re-checking and one on runs that hit the limit. On the finder split they cut tokens by 1.3% and 8.6%, against 13.6% for our finder.

### 5.2 The 27B model: found afresh, same result

The finder was run again on Qwen3.8-27B, on its own late layers, with nothing carried over from the 9B model. On the finder split the angle was raised to 15 degrees.

**Table 2.** Qwen3.8-27B, 16-bit weights, test split of 230 prompts by two seeds (460 runs), output limit 4,096 tokens.

| Arm | Right | Tokens | Cut | Runs at limit | Runs looping | Cues per output |
|---|---|---|---|---|---|---|
| Plain | 94.8% | 525 | – | 13 | 10 | 0.50 |
| **Ghost Rows, 114 units, 15°** | **95.9%** | **424** | **19.2%** | **7** | **6** | **0.08** |
| Random units (three draws) | 95.2–95.4% | 487–520 | 0.9–7.2% | 10–13 | 9–12 | 0.33–0.40 |
| Random direction | 95.4% | 506 | 3.6% | 12 | 10 | 0.45 |

The larger model already thinks efficiently, and the edit still took a fifth off its tokens with accuracy held. On the hardest prompts in the set, competition problems, tokens fell from 3,421 to 2,646 per run. The harm set was unchanged at 91%. Each write vector moved by exactly 15.0 degrees, with its length kept to within 0.24%.

### 5.3 A 70B model from another family

To check that the effect is not a quirk of one model family, the whole procedure was repeated on DeepSeek-R1-Distill-Llama-70B, a reasoning model built on the Llama architecture, at 16 bits. Nothing was carried over from the Qwen models: the finder ran afresh on the 70B model's own late layers and again chose 114 units. On the finder split a 10-degree turn cut tokens by 22.4% and a 15-degree turn by 25.1%, both with right answers held, so 15 degrees was frozen, and the manifest hashed, before any test output. The model's recommended sampling was used (temperature 0.6, top-p 0.95).

**Table 3.** DeepSeek-R1-Distill-Llama-70B, 16-bit weights, test split of 230 prompts by two seeds (460 runs), output limit 4,096 tokens.

| Arm | Right | Tokens | Cut | Runs at limit | Runs looping | Cues per output |
|---|---|---|---|---|---|---|
| Plain | 93.3% | 1,220 | – | 21 | 23 | 4.72 |
| **Ghost Rows, 114 units, 15°** | **94.3%** | **873** | **28.5%** | **13** | **22** | **0.18** |
| Random units (three draws) | 94.1–95.2% | 1,144 | 6.2–6.3% | 18–20 | 26–30 | 3.35–3.68 |
| Random direction | 92.4% | 1,239 | −1.5% | 31 | 29 | 5.88 |

On the largest model tested, the edit cut the most: 28.5% fewer tokens (30.8% on the 180 main prompts alone), runs at the limit down from 21 to 13, and cues of second-guessing down 96%, with right answers up one point. Random units turned the same way cut about 6%, and the selected units turned about a random direction cut nothing. A harm set of 100 plain questions scored 96% with and without the edit. Every edited write vector moved by exactly 15.00 degrees with its length kept to within 0.1%, and no other weight changed.

The edit also survived compression on this model. Written at 16 bits and then quantized to 8-bit floating point (FP8), the turn measured 15.1 degrees afterwards, and the edited FP8 build used 25.7% fewer tokens than the plain FP8 build (893 against 1,202), with right answers 92.8% against 93.7%.

### 5.4 A mixture-of-experts model

In a mixture-of-experts model each layer holds many small feed-forward blocks, the experts, and each token is routed through only a few of them. The question was whether the habit still lives in a small set of write vectors when those vectors are spread over experts that only fire some of the time. The test used gpt-oss-20b, from a third family, at 16 bits. The finder ran afresh on the model's own late layers, with no change to the procedure except that a unit is now one write vector of one expert. It again chose 114 units, which fell inside 15 of the experts. On the finder split a 10-degree turn cut tokens by 17.3% and a 15-degree turn by 18.7%, both with right answers up, so 15 degrees was frozen, and the manifest hashed, before any test output. The model's recommended sampling was used (temperature 1.0, top-p 1.0).

**Table 4.** gpt-oss-20b, 16-bit weights, test split of 230 prompts by two seeds (460 runs), output limit 4,096 tokens.

| Arm | Right | Tokens | Cut | Runs at limit | Cues per output |
|---|---|---|---|---|---|
| Plain | 97.0% | 511 | – | 6 | 1.34 |
| **Ghost Rows, 114 units, 15°** | **97.2%** | **394** | **22.9%** | **2** | **0.06** |
| Random units (three draws) | 97.2–97.6% | 516 | −0.8 to −1.5% | 5–6 | 1.29–1.33 |
| Random direction | 98.5% | 514 | −0.5% | 4 | 1.30 |
| Random units in the same experts | 98.3% | 483 | 5.4% | 4 | 0.96 |

The edit cut 22.9% of tokens and 96% of the cues of second-guessing, with right answers held (9 answers fixed, 8 broken, out of 460) and runs at the limit down from 6 to 2. Random units turned the same way, and the chosen units turned about a random direction, cut nothing. A further control kept the routing fixed: for each chosen unit, a random other unit of the same expert was turned instead. It cut 5.4%, a quarter of the effect, so being in the right expert is not enough; the particular write vectors matter. A harm set of 100 plain questions scored 99% with and without the edit.

### 5.5 The turn survives real 4-bit compression

The 9B edit was written into the 16-bit checkpoint, which was then converted and quantized with a common open-source tool, with no importance matrix, to a 4-bit format (Q4_K_M) and a 3-bit format (Q3_K_M) [7]. In those formats the edited layers' output projections are stored at about 6 and about 4 bits per weight.

**Table 5.** The same edit after real quantization, test split of Table 1 (360 runs), served by the same open-source server.

| Build and arm | Right | Tokens | Cut | Runs at limit | Turn after compression |
|---|---|---|---|---|---|
| 16-bit plain | 76.7% | 1,957 | – | 70 | – |
| 16-bit edited | 85.8% | 1,645 | 16.0% | 34 | 10.00° |
| 4-bit plain | 75.8% | 2,069 | – | 72 | – |
| **4-bit edited** | **86.9%** | **1,726** | **16.6%** | **34** | **9.99°** (9.89–10.15) |
| 4-bit random units | 78.3% | 1,959 | 5.4% | 68 | – |
| 3-bit plain | 85.6% | 1,917 | – | 46 | – |
| 3-bit edited | 90.8% | 1,696 | 11.5% | 24 | 9.94° (9.47–10.30) |

In the 4-bit build the turn came out at a mean of 9.99 degrees, and the build kept the whole cut that the same server measured at 16 bits. Against plain 4-bit, 53 answers went from wrong to right and 13 from right to wrong. The 3-bit build kept the turn (9.94 degrees) but a smaller share of the saving.

This is the practical order of work: edit once at full precision, quantize as usual, check the angle, serve.

### 5.6 The file: small, switchable, exactly removable

These tests used the 9B model on one 80 GB accelerator, with two agents: agent A with the second-guessing list above, and agent B with a list for hedging found the same way.

**Exact removal.** On 50 prompts answered greedily, applying list A changed all 50 outputs. Removing it gave 50 of 50 outputs, and the logits, bit-identical to the plain model, and the hash of the weights returned to its earlier value. The same held for list B and for a list of 912 units. With A and B stacked, removing B gave outputs bit-identical to A alone.

**Per-request switching.** 150 requests, 50 for agent A, 50 for agent B and 50 for no agent, were interleaved in the same batches.

**Table 6.** Throughput with per-request switching (150 requests, greedy, limit 512 tokens).

| Run | Seconds | Tokens per second |
|---|---|---|
| Plain model (two runs) | 117.4–119.0 | 642.7–651.7 |
| **Per-request switching (two runs)** | **119.1** | **643.8–644.2** |
| Model dedicated to A only | 118.4 | 648.9 |
| Model dedicated to B only | 117.7 | 652.5 |
| Apply and remove around each agent's batch | 350.5 | 218.5 |

Per-request switching cost 0.77% of throughput. Every request's tokens were identical to those of a model dedicated to its agent, 50 of 50 for A, for B and for plain. The naive alternative, writing and removing the edit around each agent's share of the batch, was three times slower.

**Rollback and log.** To test recovery, a bad version of list A, turned by 40 degrees, was forced into service over the gate's rejection. Right answers on a 100-prompt check set fell to 59% with 29 runs looping. Rolling back to the parent list restored 80% and 3 runs, with 100 of 100 outputs bit-identical to those before the forced change. The log held 34 entries, its hash chain verified, the audit identified the forced entry, and a copy with one entry altered was caught at that entry.

### 5.7 How many units

Is 114 the right number? The list was grown to 228, 456 and 912 units, taking the next units by the same score.

**Table 7.** Size of the list, 9B model, test split of Table 1 (360 runs), applied by per-request switching.

| List | Right | Tokens | Cut | Runs at limit | Runs looping |
|---|---|---|---|---|---|
| Plain | 75.3% | 1,917 | – | 73 | 15 |
| **114 units** | **85.8%** | **1,642** | **14.4%** | **31** | **12** |
| 228 units | 85.8% | 1,673 | 12.7% | 36 | 15 |
| 456 units | 85.3% | 1,674 | 12.7% | 39 | 22 |
| 912 units | 79.2% | 1,817 | 5.2% | 63 | 47 |

More units kept removing cue words but saved no more tokens, and at 912 units loops tripled. About a hundred units is the sweet spot: a small, targeted edit beats a broad one.

### 5.8 The dial

The dial was tested on the 9B model with one seed, on 90 reasoning prompts and 50 open questions.

**Table 8.** The second-guessing dial at several angles (one seed, 90 reasoning prompts). Negative angles turn toward the habit.

| Angle | Right | Tokens | Cues per output |
|---|---|---|---|
| −10° | 31.1% | 3,124 | – |
| −5° | 64.4% | 2,395 | 11.0 |
| 0° (plain) | 77.8% | 1,990 | 3.68 |
| 3° | 83.3% | 1,811 | 2.58 |
| 6° | 86.7% | 1,788 | 1.72 |
| **10°** | **83.3%** | **1,644** | **1.01** |

The habit follows the angle in both directions. Turning away cut cues step by step, from 3.68 to 1.01 per output, and tokens by 17.4% at 10 degrees. Turning toward the habit made it stronger: at −5 degrees the model doubted three times as often. A second dial, for hedging ("maybe", "perhaps", "probably"), behaved the same way. Hedging cues per answer were 4.42 plain, 2.20 at 5 degrees and 0.88 at 10 degrees, and 7.62 and 14.84 at −5 and −10 degrees. Each working dial moved its own measure and changed the other's by 2.3% or less, while random units turned the same way moved them by 3.2% or less.

### 5.9 Stacking: about one-third fewer tokens

The full stack was tested on the 4-bit build of the 9B model: the Ghost Rows edit, a one-line instruction ("Be decisive. Do not re-check work you have already done. Be brief."), the loop rule, and a wordiness dial. The prompts were the test split of Table 1 plus 100 harder ones, 280 prompts by two seeds (560 runs per arm).

**Table 9.** Stacking on a 4-bit build (560 runs per arm, limit 4,096 tokens).

| Arm | Right | Tokens | Cut | Runs at limit |
|---|---|---|---|---|
| Plain | 56.8% | 2,728 | – | 234 |
| Ghost Rows edit | 67.9% | 2,377 | 12.8% | 165 |
| Instruction | 72.0% | 2,074 | 24.0% | 149 |
| Edit, wordiness dial and instruction | 77.5% | 1,888 | 30.8% | 123 |
| **All four together** | **78.6%** | **1,864** | **31.7%** | **114** |
| Random units | 56.8% | 2,689 | 1.4% | 230 |

All four together cut tokens by 31.7% (863 per prompt, interval 762 to 965) and raised right answers by 21.8 points, with 125 answers going from wrong to right and 3 from right to wrong. Together they saved 210 tokens per prompt more than the instruction alone (interval 147 to 273). On the 180 prompts of the main test set, the stack took tokens from 2,107 to 1,117 and right answers from 75.3% to 96.1%.

The same held at 16 bits (one seed): the instruction alone cut tokens by 19.3%, the edit alone by 17.4%, and both together by 32.6%, with right answers rising from 77.8% to 94.4%.

![Figure 6. Stacking. A prompt card, the Ghost Rows turn and a stop rule act at different points and add up: about one-third fewer tokens on a 4-bit build, with right answers up from 56.8% to 78.6%.](fig6-stacking.jpg)

The loop rule on its own is a safety net rather than an engine. At 16 bits, over 560 runs at each of two limits, it never changed a right answer to a wrong one, with or without the edit, and it helped most on the hardest prompts.

## 6. Repeating the prior release

Because this work builds on Cuckoo v1, we also repeated its central result on the 16-bit Qwen3.5-9B, using the rotation list and random-control script that its author released publicly [2]. This test used 120 GSM8K problems, three seeds and an output limit of 8,192 tokens.

**Table 10.** The public Cuckoo rotation list on 16-bit Qwen3.5-9B, GSM8K (120 problems), three seeds.

| Arm | Right (seeds 1 / 2 / 3) | Mean | Tokens per run |
|---|---|---|---|
| Plain | 67.5% / 69.2% / 71.7% | 69.4% | 4,385 |
| Public list | 90.8% / 91.7% / 92.5% | 91.7% | 2,526 |
| Same angles on random units | 70.0% / 74.2% / 75.0% | – | – |

The result holds on new seeds, and the selected units beat random units in every seed. The gain comes from runs that finish: on the 47 problems where no arm hit the limit, every arm scored 97.9%. The edit helps the model close reasoning it would otherwise never close.

The two finders arrive at different units. Only 2 of the 114 units in the public list are among our finder's top 114, and the public axis and our doubt direction are nearly at right angles (cosine 0.02 to 0.04 per layer). Both work. This suggests the habit is carried by a broad set of units, and that more than one recipe can find a working subset.

We also used the public list to test the dial and the size of the list (two seeds, same 120 problems):

- **Angle.** At half the published angles the list scored 90.0%; at the published angles, 92.1%; at one and a half times, 96.3%, with 1,117 tokens per run against 2,536 at the published angles and 4,521 plain. The dial carries over to a list we did not find.
- **Count.** Any 50 of the 114 units, the strongest, the weakest or chosen at random, gave 70% to 91% of the full gain (0.87 for the top 50). Ten or 25 units gave little (0.13 to 0.16). The effect switches on between 25 and 50 units.

## 7. Related work

**Cuckoo v1.** Igor M. Zhuk published reports and code on signed, norm-preserving rotations of selected columns of feed-forward output projections, and on or about December 1, 2026 released Cuckoo v1, a 4-bit Qwen3.5-9B with such rotations in its last layers [1, 2]. On or about December 2 the repository added a script that applies the rotations to a full-precision checkpoint from a list of layers, columns and signed angles, with one axis vector and a random control, and the author outlined his selection in a public forum [8]. This was the first public demonstration that a few dozen length-keeping turns can change how a shrunken model reasons, and our work starts from it. The published script edits a checkpoint once and writes a new one. Ghost Rows adds its own finder for the units and the direction; edit lists held apart from one shared model and selected per request; exact removal, a test gate and a hash-chained log; the angle as a graded dial per trait; a measured check that the turn survives quantization; and stacking with an instruction and a loop rule.

**Fine-tuning and adapters.** Low-rank adapters [9] are trained, change whole matrices, and are served per tenant by systems such as S-LoRA and Punica [10, 11]. A Ghost Rows list needs no training, touches about a hundred vectors, and can be read entry by entry. Orthogonal fine-tuning [12] learns a rotation for a whole layer by gradient descent; Ghost Rows turns a few chosen vectors about a measured direction.

**Activation steering.** Adding a fixed direction to the hidden state is well known [13, 14], and steering vectors that shorten reasoning have been built from reflection and execution passages [15]. Steering acts at every position with the same strength and is applied by code at every step. A Ghost Rows turn lives in the weights of a few units and acts only when those units fire.

**Removing a direction.** The refusal behaviour of chat models can be removed by orthogonalizing every matrix that writes to the residual stream [5]. That removes a component from all write vectors. Ghost Rows adds a push to a few, which matters here because the selected vectors were almost orthogonal to the direction to begin with.

**Fact editing.** ROME and MEMIT [16, 17] write facts with low-rank updates spread over a matrix, and many sequential edits are reported to damage the model. Ghost Rows targets habits, not facts, and keeps every vector's length.

**Overthinking.** Reasoning models are known to over-spend tokens on easy problems [18]. Ghost Rows is a training-free, per-agent way to reduce it.

## 8. Limits

- **Four models, three families.** The main tests used two Qwen models; the 70B Llama-family model and the gpt-oss mixture-of-experts model were each tested once, with two seeds and few competition problems in their test splits. We measured tokens, not time or energy.
- **Seeds.** The main tests used two seeds and the Cuckoo repeat three. The dial tests (Table 8) used one seed, and the angle and count tests on the public list two.
- **A prompt line is a strong rival.** On the 4-bit build an instruction alone cut tokens by 24.0%, more than the edit alone (12.8%). The edit's value is that it is invisible to the prompt, set per agent, exactly removable, and adds to the instruction rather than replacing it.
- **Run-to-run spread.** Repeats of the same edit on the same prompts, in other batches, engines and builds, cut tokens by 11.5% to 17.7%.
- **Side effects.** In some tests the edit raised the number of runs that loop somewhere in their output while lowering runs at the limit. On the 9B harm set right answers moved from 84% to 81%; on the 27B harm set they were unchanged.
- **Not every habit has a dial.** A wordiness dial had no effect, in two builds; its cue phrases were too rare in the model's answers. A hedging dial at 5 degrees cost 3.3 points of right answers, within the noise of 90 prompts.
- **Memory of the tested switching.** The list file is about 94 KB, but per-request switching as tested held about 400 MB of accelerator memory for each loaded agent. Leaner forms are described but were not measured.
- **The gate.** A 100-prompt check set was too small for a fixed rule to give a stable verdict, and a gate without a usefulness test would have armed a harmless random list.
- **Habits, not facts.** We do not claim that facts can be stored this way.

## 9. Conclusion

A habit as stubborn as second-guessing turns out to live in a small, findable set of write vectors. Turning about a hundred of them by ten degrees, with their lengths kept, cut reasoning tokens by a fifth to more than a quarter on four open models from three families, from 9B to 70B and including a mixture-of-experts model, while right answers rose or held. The random controls show it is the units and the direction that do the work, not the turning itself.

Because the edit is so small, it can be treated like a setting rather than a model. It fits in a file of about 94 KB, rides along with a request, costs under 1% of throughput, comes off without a trace, and survives the 4-bit compression that real deployments use. One shared model can therefore serve many agents, each with its own habits, and each habit can be turned up, turned down, audited or taken back. Stacked with a one-line instruction and a loop rule, it cut tokens by about a third and lifted right answers by more than 20 points on a 4-bit build.

We hope others will try it on the models they serve.

## References

1. I. M. Zhuk, "Qwen3.5-9B-DOT-Cuckoo" (Cuckoo v1), Hugging Face model repository, December 2026. https://huggingface.co/Nondual-Observer/Qwen3.5-9B-DOT-Cuckoo
2. I. M. Zhuk, "cuckoo-v1," GitHub repository, December 2026. https://github.com/Nondual-Observer/cuckoo-v1
3. M. Geva, R. Schuster, J. Berant and O. Levy, "Transformer Feed-Forward Layers Are Key-Value Memories," EMNLP 2021. https://arxiv.org/abs/2012.14913
4. M. Geva, A. Caciularu, K. Wang and Y. Goldberg, "Transformer Feed-Forward Layers Build Predictions by Promoting Concepts in the Vocabulary Space," EMNLP 2022. https://arxiv.org/abs/2203.14680
5. A. Arditi et al., "Refusal in Language Models Is Mediated by a Single Direction," NeurIPS 2024. https://arxiv.org/abs/2406.11717
6. K. Cobbe et al., "Training Verifiers to Solve Math Word Problems" (GSM8K), arXiv:2110.14168, 2021. https://arxiv.org/abs/2110.14168
7. G. Gerganov et al., llama.cpp, GitHub repository. https://github.com/ggml-org/llama.cpp
8. I. M. Zhuk, Cuckoo v1 discussion, Hugging Face forum, topic 192917, December 2026. https://discuss.huggingface.co/t/192917
9. E. J. Hu et al., "LoRA: Low-Rank Adaptation of Large Language Models," ICLR 2022. https://arxiv.org/abs/2106.09685
10. Y. Sheng et al., "S-LoRA: Serving Thousands of Concurrent LoRA Adapters," MLSys 2024. https://arxiv.org/abs/2311.03285
11. L. Chen et al., "Punica: Multi-Tenant LoRA Serving," MLSys 2024. https://arxiv.org/abs/2310.18547
12. Z. Qiu et al., "Controlling Text-to-Image Diffusion by Orthogonal Finetuning," NeurIPS 2023. https://arxiv.org/abs/2306.07280
13. A. M. Turner et al., "Steering Language Models With Activation Engineering," arXiv:2308.10248, 2023. https://arxiv.org/abs/2308.10248
14. A. Zou et al., "Representation Engineering: A Top-Down Approach to AI Transparency," arXiv:2310.01405, 2023. https://arxiv.org/abs/2310.01405
15. R. Chen et al., "SEAL: Steerable Reasoning Calibration of Large Language Models for Free," arXiv:2504.07986, 2025. https://arxiv.org/abs/2504.07986
16. K. Meng, D. Bau, A. Andonian and Y. Belinkov, "Locating and Editing Factual Associations in GPT" (ROME), NeurIPS 2022. https://arxiv.org/abs/2202.05262
17. K. Meng et al., "Mass-Editing Memory in a Transformer" (MEMIT), ICLR 2023. https://arxiv.org/abs/2210.07229
18. X. Chen et al., "Do NOT Think That Much for 2+3=? On the Overthinking of o1-Like LLMs," arXiv:2412.21187, 2024. https://arxiv.org/abs/2412.21187

## How to cite

B. Goldstein, "Ghost Rows: Per-Agent Habit Edits as Small, Removable Neuron-Row Turns on One Shared Language Model," Benny Labs Foundation working paper, December 2026.

## Disclosure

Patent pending. Available for license: b@bennylabs.org. The author has a financial interest in this work. The tests used open models under their publishers' licences, and the public Cuckoo v1 release under its open licence, with no affiliation with or support from their publishers or author. Tests ran on rented cloud hardware paid for by the author.
