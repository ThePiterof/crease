# Crease

A paper strip says one thing. Fold it until it says what it means.

**Play:** https://thepiterof.github.io/crease/

Three strips a day, or write your own: type something innocent, fold your real message into it, and post the link.

## The rule

Drag across letters to fold them away. A pleat in the middle goes back and comes forward again, so it always hides an even number of squares (spaces count). The two ends can be tucked behind at any length.

## Adding strips

Put them in `js/strips.js` as `[what it says, what it means, clue]`, and keep the three lists the same length. The tests fold every strip and name any that can't be done. There are 66 so far, enough for 22 days before they come round again.

- `js/fold.js`: the folding rules, the solver and the link format
- `js/main.js`: the paper and the page. `js/share.js`: links and posting.

The answer in a shared link is scrambled, not encrypted. Don't hide real secrets in one.

## Run it yourself

There is nothing to build. The page needs a web server because it uses modules:

```bash
npm start
```

Then open http://localhost:8080. To run the tests:

```bash
npm test
```

There are no accounts and no server. Scores stay in your browser, and everything a shared link needs is in the link.
