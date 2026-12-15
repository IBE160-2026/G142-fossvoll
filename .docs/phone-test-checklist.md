# Phone test checklist

Built from the 19 open phone-test lines in `.logs/jfossvoll/issues.md` (Epic 1 to 6), grouped so that one session covers them in a sensible order. Tick a box when it works. Write what you see next to anything that does not.

**Result key:** ✅ as expected · ⚠️ works but odd · ❌ broken. Note the phone and iOS version at the top of each run.

## 0. Before you start

- [x] **Which phone, iOS version, Safari or installed app:** _______________
- [x] **Which address you test:** the live URL (if the Railway project is up) or your computer's address on the Wi-Fi. If you use the live URL, do section 0.1 first.
- [x] **A way to cut the network:** flight mode, or Wi-Fi and mobile data both off. Tested below as "go offline".
- [x] **A second device for sections 8 and 9:** a laptop browser is fine.
- [x] **Test emails:** use new ones, for example `ditt.navn+t1@gmail.com`, `+t2`, `+t3`. An email can only be used once.
- [x] **A password of at least 8 characters** you do not mind typing a few times.

### 0.1 If you test the live URL

- [x] `<address>/api/health` shows `"status":"ok"` and `"db":"ok"` (Epic 6 retro A-1).
- [x] Creating an account works at all (section 2.1). If it does not, stop here: the backend is not running, or `JWT_SECRET` or `DATABASE_URL` is missing in Railway.

## 1. Install and first start (Story 1.3, 1.4)

Open the address in Safari on a **fresh install** (no earlier visit).

- [x] The hint about adding the app reads right ("Trykk Del …") and the steps work.
- [x] After adding to the Home Screen the app opens full screen.
- [x] **Offline start:** open the app once online, close it, go offline, open it again. Hjem loads with no error page.
- [x] Hjem: START ØKT and "Neste: Helkropp A" are both visible **without scrolling**.
- [x] Buddy breathes and blinks. In the evening and at night the window sky changes.

## 2. Account and onboarding (Story 6.1, 2.4, 2.6)

### 2.1 Online
- [x] Step 1 shows **E-post and Passord**, and the keyboard offers your saved password or a strong one.
- [x] A short password (under 8) shows "Passordet må ha minst 8 tegn" and stays on Step 1.
- [x] A valid email and password moves on to Step 2; no error.
- [x] Step 2: the Buddy preview stays readable on a short phone (it is not sticky, known).
- [x] Step 4 (Utstyr) and Step 6 (Velg plan) look right on the phone: nothing cut off, buttons easy to hit.

### 2.2 Offline (a pending account)
Start a **new** install (new email), then go offline **before** Step 1.
- [x] Step 1 shows only the email, with the line "Kontoen lages når du er på nett igjen."
- [x] You can go through all six steps offline and land on Hjem.
- [x] Turn the network back on: Buddy asks for a **password** on Hjem ("Nå har vi nett! Velg et passord …"). Enter one; the question goes away.
- [x] Innstillinger (Buddy tab → Innstillinger) → **Konto** shows your email.

## 3. Plan choice and Hverdagen din with the AI (Story 6.5)

Use an account made online. Walk Step 3 to 6 again on a new install, or use Plan → Endre mål.

- [x] Step 5 (Hverdagen din): after the fourth answer and NESTE, Buddy's line fits your answers (for example a line about job or kids when you said ja). It does not change after it shows.
- [x] Step 6: the cards appear at once; within a few seconds the caption **"Tilpasset av Buddy"** appears and cards show labels such as **Færre sett**, **Kortere økter**, **Fokus først** and a short reason line.
- [x] Choose a card, then check the plan: with "Færre sett" the Workouts have 2 sets, not 3.
- [x] **Offline:** repeat Steps 5 and 6 with no network. Buddy says once: "Buddy trenger nett for å finne på noe personlig. Planen din virker fortsatt." The plan choice still works. The line does not repeat on the next screen.

## 4. The Gym Room (Story 1.5, 1.6, 1.8, the Epic 1 phone-test PR, the RoomView split)

Start a Session (START ØKT). Try it in **portrait and landscape**, and **rotate in the middle of a Session**.

- [x] START ØKT to the room feels instant (under about a tenth of a second).
- [x] **Tap a station tag or its art:** Buddy walks there along the footsteps and arrives.
- [x] **Edge chip** ("← 2" or "3 →"): tapping it walks Buddy past the edge.
- [x] **Joystick** (hold a finger on the floor): both thumbs work, Buddy follows, the camera follows him smoothly, release stops him.
- [x] A tap on a Mini-map square sends Buddy to that station.
- [x] Boxes at a station and at the Garderobe are easy to hit.
- [x] On a short phone the Logging sheet at a front-row station does not hide LOGG SETT.
- [x] Pinch-zoom does not break the layout.
- [x] In landscape, Buddy in the Garderobe does not cover the NESTE marker too much (Story 1.8).
- [x] Rotating in the middle of a Session keeps Buddy at his station.

## 5. Logging (Story 5.2, 5.3, 5.4, 5.5)

At a station with the bench (Benkpress):

- [x] **Innsats** sits under kg and reps and starts at "Ikke valgt". LOGG SETT stays visible with the keyboard up.
- [x] Log a Set **without** Innsats: one tap, works.
- [x] Log one **with** Innsats. Open the Session in Fremgang → Økt-detalj: the row shows "Innsats: …".
- [x] The small **"?"** by the name opens "Slik gjør du det". Check all six that have it: Benkpress, Knebøy, Skulderpress, Bicepscurl, Nedtrekk, Triceps pushdown. Each shows Buddy's animation, notes and the disclaimer, and **Lukk** returns with your numbers intact.
- [x] With "reduce motion" turned on in iOS the animation stands on a readable frame.
- [x] **Progression nudge** (needs the same top weight on an Exercise in two Weeks in a row, so likely not testable yet): a "!" over Buddy, the message, the kg prefilled with "ny!", and the choice "ny / Behold". If you cannot test it now, leave the box open.

## 6. Hjem and Fremgang (Story 4.3, 4.5, 4.6, 4.7, 3.x)

- [x] **Streak calendar** on Hjem fits, rest Weeks read "Hvile", hearts at four Weeks.
- [x] **Fremgang:** history and the empty state look right.
- [x] **Charts:** the tooltip opens on tap, the chart scrolls **inside its own box** (the page never scrolls sideways).
- [x] **Økt-detalj:** open, change a Set, delete a Set; each asks first and nothing jumps.
- [x] **Plan:** the plan, the Exercise library, drafting your own Workout, and Endre mål all work and fit the screen.

## 7. Sync (Story 6.2)

Signed in, online.
- [x] Konto shows "Synket kl. hh:mm" with a sensible time.
- [x] Go **offline**: Konto shows "Venter på nett".
- [x] Log two Sets offline, then go online. Within a few seconds Konto shows "Synket kl." again.
- [x] On the laptop, sign in (section 8) and check that the two Sets are in Fremgang.

## 8. Signing in on another device (Story 6.3)

On the **laptop** (or a second phone), open the app on a fresh browser profile.
- [x] Step 1 → **"Har du allerede en konto? Logg inn"** with your email and password: you land on Hjem with the **same Buddy, plan and history** as the phone.
- [x] A wrong password shows "Feil e-post eller passord." under the password, with the cursor there.
- [x] **Offline:** with no network, "Logg inn" makes Buddy say signing in needs a connection; the app still works.
- [x] **A profile made offline whose email is taken** (optional): create it offline with an existing email, go online, enter a password at Buddy's question, then choose **"Logg inn på den kontoen"**. Your plan and the account's both survive.

## 9. Logout and removing data (Story 6.4)

- [x] Konto → **Logg ut** explains that the phone keeps your data. After it, Konto reads "Logget ut" and the app still works, and a Session can be logged.
- [x] **Logg inn** again: only your own email is accepted, and the logged Sets are sent.
- [x] **Fjern dataene på denne enheten** is a separate step with its own confirmation that says it cannot be undone and how many changes are not synced. Cancel works. Confirming returns to onboarding with nothing left.
- [x] **Expired login (optional, only if the deployment is yours alone):** an expired login cannot be made by hand on a phone. If you change `JWT_SECRET` in Railway, every token becomes invalid; reopen the app and Buddy asks on Hjem to sign in again ("Ikke nå" works and sticks). **Put the old secret back afterwards.** Skip this if anyone else uses the live app.

## 10. After the session

- [x] Mark the lines you have verified as done in `.logs/jfossvoll/issues.md` (`[x]` and the date). The stories each line belongs to are named in it.
- [ ] Anything ❌ or ⚠️ becomes a line in `issues.md`, or tell me and I will turn it into a fix.

### Not phone tests (left out on purpose)
`issues.md` also holds items that are not done on a phone: the Supabase project being active (check in the Supabase dashboard), removing the "Styrespak" side setting from `epics.md` and the architecture, drawing Buddy and floor props by depth, the 31 tests that fail on WebKit, and the review of the How-To form by a trainer.
