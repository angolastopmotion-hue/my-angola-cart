<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Plan entitlements are enforced by database triggers and the public storefront RPC; client checks only provide warnings and disabled controls, because browser checks can be bypassed.
- Creator access codes are verified only on the server, while admin access still requires authenticated creator role checks.
- Public plan and template reads expose active entries only; product media is readable by its owner or when linked to an active public store, preserving published storefront assets.
- Public orders are created through a database function that verifies products and recalculates prices, because browser-supplied totals are untrusted.
- Storage SELECT policies use a zero-argument current-caller activity check, because anonymous storefront image requests must not call helpers that reveal another account's status.
