# Sustained! / Tuyên Án!

Practise spotting when a prosecutor's question violates the U.S. Federal Rules of Evidence, calling the specific ground in time, and letting proper testimony stand.

| Setting | Value |
|---|---|
| Case tasks | `pharmacy-ledger` (30 questions), `harbor-crane` (56 questions) |
| 0 · Practice | Five questions from the first examination on a favorable stipulated record (two proper, three challenged), with a fifteen-point lead above the acquittal line (`pharmacy-ledger`: `leading` and `hearsay`; `harbor-crane`: `character` and `hearsay`). Window: 5 s. |
| 1 · Standard | Full trial and all grounds, starting at 20 jury points. Use `pass` once to reveal the full question, then decide within 3.5 s. |
| 2 · Advanced | Full trial and all grounds, starting at 20 jury points. Use `wait` to hear increments, optionally `arm` during the question, and decide within 2 s once complete. |
| Train | 1000–1999 |
| Held out | 400000–499999 |
| Showcase | 700000–709999 |
| Public input | Case, act, examination type, timing phase, visible English question prefix, visible decision time, jury score, judge patience, exhibit status, and practice flag. `questionFeatures` detects surface cues in the visible prefix. `actionMask` mirrors the legal ID list in manifest action order. |
| Actions | `wait` advances two seconds. `pass` reveals the question during listening on practice and standard and lets it stand after reveal. On advanced, `arm` freezes the question for choosing a ground. |
| Reward and verifier | Each ruling emits its jury-point change, including any timing or exhibit bonus. Listening and waiting without a ruling emit zero. Jury score floors at zero. Acquittal wins, hung jury draws, and guilt or contempt loses. |

```sh
npx --no-install ga arena games/sustained --split heldout --difficulty 1 --scenario pharmacy-ledger --n 64 --policies random,games/sustained/agents/informed.mjs,games/sustained/agents/ablated.mjs
npx --no-install ga arena games/sustained --split heldout --difficulty 1 --scenario harbor-crane --n 64 --policies random,games/sustained/agents/informed.mjs,games/sustained/agents/ablated.mjs
```

## Held-out baseline

Standard difficulty (`difficulty: 1`), 64 held-out seeds per docket.

| Docket | Legal random | Surface-cue ablated | Rule-aware (`informed.mjs`) |
| --- | --- | --- | --- |
| The Night Pharmacy Ledger (`pharmacy-ledger`) | 0/64 (0%) [0.0%, 5.7%] | 0/64 (0%) [0.0%, 5.7%] | 64/64 (100%) [94.3%, 100%] |
| The Pier 9 Crane Failure (`harbor-crane`) | 0/64 (0%) [0.0%, 5.7%] | 0/64 (0%) [0.0%, 5.7%] | 64/64 (100%) [94.3%, 100%] |
