# fenix — Foundations

What fenix is and why. "fenix" is a code name.

## Problem
- Nobody wants to fill out surveys.
- Companies need the data; people hold it. No answers → no data → no better products.

## Mission
**Better answers → better products → a better world.**

We make answering a survey a good experience: the right question, at the right moment, answered in seconds. And if your answer helped find a problem, you later learn what was done. A good experience brings more and better answers. Better answers give companies real value. Companies build better products. People and companies get more for their money.

## What fenix is
| Layer | What | Open |
|---|---|---|
| Framework | Events → surveys → analysis → findings → closure. Reusable by anyone. | Yes |
| fenix | Our configuration of the framework, governed by the manifesto: our opinion on how it should be done. | Yes |

Defaults follow the manifesto. Red lines are built into the framework and can't be configured away.

Red lines:
1. Companies never know who answered.
2. A person can always delete their data.
3. Limits can be tuned, never removed (e.g. minimum group size, surveys per person).

## Actors
| Actor | Role |
|---|---|
| Person | Answers surveys. |
| Company | Wants to improve after an event. Acts on findings and pays. |
| fenix | Trusted intermediary. Asks, analyzes, closes the loop, protects the person's data. |

## Principles
1. **Keep it simple.**
2. **Person first.** When interests clash, the person wins. That's why we protect their privacy.
3. **Close the loop.** Whoever helped find a problem learns what was done, even if nothing changed.
4. **Find problems, not praise.** "No findings" is a valid result.
5. **Event-triggered.** Ask only about something the person just lived.
6. **Equal rights.** Same software, rights and duties for every company. Paying more buys nothing extra.
7. **Earn by value.** fenix is paid per valuable response, never per finding.
8. **Open by default.** Framework and configuration are public. What we promise, anyone can verify.

## Flow
1. A person lives an event with a company.
2. fenix sends them a survey about it.
3. fenix analyzes the responses → findings, or "no findings".
4. The company acts on each finding.
5. fenix closes the loop: the people behind a finding learn what was done.

## Glossary
| Term | Meaning |
|---|---|
| Event | Something a person lived with a company (purchase, feature use, visit). Triggers a survey. |
| Survey | 1–3 questions for one person about one event. |
| Response | One person's answers to one survey. |
| Finding | A problem detected across responses, backed by evidence. |
| Action | What the company does to fix a finding. |
| Closure | Telling the people behind a finding what was done. |

## What fenix is not
Not a satisfaction or NPS tool. Those ask "how good are we?" and chase a score. fenix asks "what went wrong?" and finds problems to fix. The goal is not a high score; it's a fixed problem.
