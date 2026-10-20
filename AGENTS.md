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

- Keep discovery and planner logic in browser-safe local-data helpers; this prototype must not require external services.
- Use the root route for shared navigation and footer so every content page has a consistent shell.
- Share station cards and filter predicates between Explore, the station directory and the trip planner to keep sample information consistent.
- Keep station detail pages at `/station/$id` and the directory at `/stations` to avoid a content parent hiding its child view.
