# Draft: what the AI may choose between (Story 6.5)

**Status:** approved by Jens 2026-12-14: the three adaptations, the Norwegian lines as written, the "Hvorfor" lines kept, the AI may not add a template the rules left out, and the caption "Tilpasset av Buddy" kept. Story 6.5 in `epics.md` carries these decisions.
**Why it exists:** Story 6.5 says the AI only *selects* ids ("Split template ids, allowed adaptations and message-line ids from `content/`"). Today there are no adaptations and only one line per Reality Check category, so there is nothing to select between. This draft proposes both, so the story can be built.

**The rule that stays:** the AI never writes text, never invents an Exercise, a weight or a number of Sets, and never gives medical advice. It returns ids; the backend rejects any id not listed here; the app shows the rule-based result first and swaps in a valid AI answer only before you pick. No connection, a bad answer, a timeout or no key: the rule-based result stands.

---

## 1. Allowed adaptations of a Split option

Today the rules rank up to three templates (`split.full-body-ab`, `split.upper-lower`, `split.push-pull-legs`) and swap Exercises that do not fit your Equipment. The AI may add **at most two** of these to an option. Each one is a fixed, deterministic change made by `rules/` (not by the AI), and each is shown on the option card as a short reviewed label so you can see why it changed.

| Id | Label on the card (bokmål) | What the app does | Why you might get it |
|---|---|---|---|
| `adaptation.fewer-sets` | Færre sett | Planned Sets per Exercise 3 → 2 | New to training, a low Weekly Goal, a Reality Check with several "ja" |
| `adaptation.shorter-workouts` | Kortere økter | Drops the last Exercise of each Workout, never below 4 Exercises | Little time (job, kids, school) |
| `adaptation.focus-first` | Fokus først | Moves Exercises in your focus areas to the top of each Workout; nothing removed | You picked focus body parts |

Left out on purpose (say if you want any back): swapping a barbell lift for a machine ("enklere varianter"), because the library has no "easier than" mapping; adding Exercises; changing weights. Each would need content that does not exist yet.

**Also allowed:** reorder the 2–3 rule-based options, and add one reviewed *why* line per option (section 3). The AI may not show a template the rules would not offer for your Equipment.

## 2. Reality Check lines

The four questions are fixed (job, busy weekends, kids, school) and the rule is unchanged: each "ja" counts 1, the realistic Weekly Goal is `6 − points`, never below 2. What changes is the wording: the AI picks **one id** from the lines that fit your case (a conflict, or no conflict), and only lines whose topic you answered "ja" to (or the general line) are allowed. Offline, and when the AI gives nothing valid, the two existing lines are used.

All lines are supportive and none blames you (NFR-6). The conflict lines keep `{max}`.

### No conflict (`reality-ok`)

| Id | Used when | Text |
|---|---|---|
| `buddy.reality-ok` (existing) | always allowed, the fallback | Det høres realistisk ut. Da tar vi det derfra. |
| `buddy.reality-ok-jobb` | you said ja to job | Jobb tar plass, men dette ser ut til å passe uka di. Da kjører vi på. |
| `buddy.reality-ok-barn` | ja to kids | Med barn i hverdagen er dette en plan som kan holde. Vi tar det derfra. |
| `buddy.reality-ok-skole` | ja to school | Skole og trening kan gå fint sammen. Dette høres overkommelig ut. |
| `buddy.reality-ok-helger` | ja to busy weekends | Selv med travle helger ser dette ut til å gå opp. Da setter vi i gang. |
| `buddy.reality-ok-ledig` | all four "nei" | Du har god plass i uka. Da kan vi godt satse. |

### Conflict (`reality-conflict`, all with `{max}`)

| Id | Used when | Text |
|---|---|---|
| `buddy.reality-conflict` (existing) | always allowed, the fallback | Hva med {max} økter i uka til å begynne med? Du kan alltid øke senere. |
| `buddy.reality-conflict-jobb` | ja to job | Jobben tar mye av uka. Hva med {max} økter i uka til å begynne med? Du kan alltid øke senere. |
| `buddy.reality-conflict-barn` | ja to kids | Det er mye å få til med barn. Skal vi starte med {max} økter i uka? Du kan alltid øke senere. |
| `buddy.reality-conflict-skole` | ja to school | Skole tar tid. Hva med {max} økter i uka nå, så ser vi hvordan det går? |
| `buddy.reality-conflict-helger` | ja to busy weekends | Når helgene er travle, kan {max} økter i uka være et godt sted å begynne. |

## 3. Why lines for the option cards (optional)

One short reviewed line the AI may attach to an option, saying why it fits. Skip this section if you want the smallest version of 6.5.

| Id | Text |
|---|---|
| `buddy.plan-why-few-days` | Få dager i uka? Da får du mest ut av hver økt. |
| `buddy.plan-why-focus` | Tar fokusområdene dine først. |
| `buddy.plan-why-calm-start` | En rolig start som er lett å følge. |

## 4. Wording of the card label

When an AI answer replaces the rule-based options, the cards carry one small caption: **"Tilpasset av Buddy"**. The AI is never named as an author of text, because it writes none. Change or drop this if you prefer.

## 5. What I need from you

1. Is the list of three adaptations right? Add, drop or rename any. (Each new one needs a deterministic rule in `rules/`.)
2. Read the Norwegian lines. Anything blaming, medical, or not like Buddy? Edit them in this file; I will move them into `content/buddy.nb.json` as written.
3. Keep section 3 (why lines) or leave it out?
4. May the AI add a template the rules ranked fourth or lower (there are only three templates, so today this means: choose which two or three to show)? My suggestion: it may reorder and drop to two, never add one the rules left out.
5. The caption "Tilpasset av Buddy": keep, change, or drop?

## 6. What happens once you have answered

I put the lines in `content/buddy.nb.json` (new category ids in the content test), write the adaptation list and the rule for each into `epics.md` Story 6.5, and run Story 6.5 as the others: backend `ai` module with the id validation and the mock, then the client that shows the rule-based options first. The privacy rule stays: the request carries only your goals and Reality Check answers, never name, email or history.
