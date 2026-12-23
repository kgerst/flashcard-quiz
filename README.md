# Flashcard Quiz

A hands-free quiz. It reads each card aloud, listens to your answer and tells you if it's right. The whole app is `index.html`, with no server and no libraries.

It reads [Obsidian Spaced Repetition](https://github.com/st3v3nmw/obsidian-spaced-repetition) notes as they are. It doesn't change your review schedule in Obsidian.

## Put it on GitHub Pages

1. On GitHub, create a new **public** repository called `flashcard-quiz`. Leave it empty: no README, license or .gitignore. (On the free plan, Pages needs a public repository.)
2. In a terminal, go to this folder and run these commands, with your GitHub username in place of `YOUR-USERNAME`:

   ```sh
   git init -b main
   git add .
   git commit -m "Flashcard quiz"
   git remote add origin https://github.com/YOUR-USERNAME/flashcard-quiz.git
   git push -u origin main
   ```

3. In the repository, open **Settings**, then **Pages**.
4. Under **Source**, choose **Deploy from a branch**. Pick `main` and `/ (root)`, then **Save**.
5. Wait a few minutes, then refresh that page. Your site is at `https://YOUR-USERNAME.github.io/flashcard-quiz/`.

To update the site later, commit and push to `main`.

## Use it on an iPhone

1. Get your notes file onto the phone, for example in the Files app.
2. Open the site in **Safari** and choose the file.
3. Tap **Start** and allow the microphone and speech recognition.
4. Try a few cards while parked.

If it doesn't hear you, check that Siri or Dictation is turned on in Settings. Use a Safari tab or bookmark rather than a home screen icon, because Apple hasn't supported speech recognition in home screen web apps ([WebKit bug 225298](https://bugs.webkit.org/show_bug.cgi?id=225298)).

## Open it with Siri

Do this once, after the site is live and while you're parked:

1. Open the **Shortcuts** app and tap **+**.
2. Tap **New Shortcut** at the top, tap **Rename**, and call it `Flashcards`.
3. Tap **Add Action**, search for `Open URLs`, and tap it.
4. Tap the **URL** field and enter `https://YOUR-USERNAME.github.io/flashcard-quiz/`.
5. Tap **Done**.
6. Say "Hey Siri, Flashcards". The page should open in your default browser, so keep that set to Safari.

Then tap **Start** before you drive. If the phone is locked, Siri asks you to unlock it first. Your last cards should still be loaded.

At the end, the quiz asks if you want to go again. "Yes" starts the whole deck over, and "no" stops listening.

## Privacy

Anyone can open the site, but it has no cards in it. The cards you load stay in your browser. Your browser may send your voice to Apple or Google to turn it into text.

**Don't commit your notes.** Everything in this repository is public. The `cards/` folder is ignored by Git, so keep any local copies there.

## If I switch to Flashcard Studio

I'm considering [Flashcard Studio](https://community.obsidian.md/plugins/flashcard-studio) in place of the Spaced Repetition plugin. It uses the same `::`, `:::`, `?` and `??` cards, but it writes multiple choice as a checklist:

```md
Which planet is closest to the Sun?
?
- [ ] Venus
- [x] Mercury
- [ ] Mars
```

**This version doesn't support that yet.** It drops the checkboxes and reads the answer as "Venus Mercury Mars".

To support it:

- When an answer is a checklist with at least two items and at least one checked, use those items as the choices. Don't borrow wrong answers from other cards.
- Decide how to answer by voice when several items are checked ("select all that apply").
- Decide what free answer mode does with these cards. The likely choice is to grade against the checked item.
- Add tests for each case.

Other Flashcard Studio card types, such as callouts, multi-part cards and image occlusion, aren't supported either. Typed answers are a setting there, not a card format, so they need no change here.

## Tests

`npm test` checks parsing and grading. It needs Node 18 or later and nothing else.

`npm run test:browser` runs whole quiz sessions with a simulated voice. Set it up once:

```sh
npm install
npx playwright install chromium
```
