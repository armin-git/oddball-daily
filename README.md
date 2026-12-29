# ODDBALL DAILY

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

A daily trivia game where everyone worldwide gets the exact same 3 open questions (**UTC date**) — free-text answers are fact-checked and scored honestly by Pollinations models so the **rarest valid answer wins**.

**Live demo:** https://armin-git.github.io/oddball-daily/

![ODDBALL DAILY — rarest right answer trivia studio](assets/catalog-1280x720.png)

Built for [Pollinations Quest #23934](https://github.com/pollinations/pollinations/issues/23934).

## Features

- **Shared UTC Daily Board** — Uses `new Date().toISOString().slice(0, 10)` so players in every time zone get the exact same 3 questions each day, plus unlimited **Practice** mode.
- **Honest Fact-Check & Rarity Score** — Every answer is checked strictly for accuracy (`valid: false` scores `0`) and given a real `0–100` rarity score alongside the most obvious answer and a rare gem example (zero canned fallbacks).
- **Best Score & Share Grid** — Persists personal best locally and copies a spoiler-free share summary.

## Pollinations Pay & Models

- Uses `<polli-connect>` (`@pollinations/ui`, OAuth PKCE, `sessionStorage` only) — requests `text` access with a `$1` default safety cap.
- Default model: `openai/gpt-6-luna` (quest-credit compatible, `$0.075` input / `$0.375` output per 1M tokens).
- Optional alternates: `tencent/hy4-flash` and `deepseek/deepseek-v4.1-flash-1017`.

## Run Locally

No build step required:

```bash
npx serve .
```
