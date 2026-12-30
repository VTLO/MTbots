# GateKeep3r UI/UX guidelines

The screen is an electrical control panel: one line, six posts, one gate. A step-by-step card layout carries the explanations.

## Principles
1. **One line, one direction.** What you drop flows through the posts to the gate. The gate is open only when nothing serious remains.
2. **State before detail.** Colour and gate position first, nameplate score second, findings third.
3. **Every finding says what to do.** Title, place, one action. No jargon without a next step.
4. **Never show a secret.** Proofs are masked.
5. **Nothing leaves the computer.** The page's policy blocks all network access.

## Tokens
| Token | Value | Use |
|---|---|---|
| paper | `#eef2f7` | page |
| ink | `#0b1736` | text, 3 px card borders |
| blue | `#0d47a1` | titles, buttons |
| panel | `#70819a` → `#62728a` | control panel |
| wire | `#f4f1e8` | flow lines, step rule |
| nameplate | `#13244e` | verdict |
| brass | `#d8b56a` | the gate switch |
| warning | `#f2b517` | triangle, focus ring |

Severity: critical `#c62828` · high `#e4610f` · medium `#b26a00` · low `#1565c0` · clear `#0a7d4f`. Colour is always paired with a word.

## Components
- **Eye**: the guardian mark, top left.
- **Jack**: round socket, one per post.
- **Nameplate**: monospace verdict, `GATE OPEN · 100/100`.
- **Finding card**: wide severity edge, word tag, path in monospace.
- **Warning triangle**: only for the limits of the tool.

## Behaviour
Keyboard reachable, visible focus, 42 px targets, English and French, motion stops with `prefers-reduced-motion`.

## Sealed vault

A grey panel with a brass nameplate. Seven jacks, one per step, light green in order (0.15 s apart) and red on the step that stopped the run; none lights after it. The result line carries a green or red bar. The runbook appears only when a check fails. Passphrase fields are cleared after a successful seal or restore. Motion stops under `prefers-reduced-motion`.
