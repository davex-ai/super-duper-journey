/**
 * Creator Launchpad: the real start.ng publishing journey, staged.
 *
 * Everything shown here is verified against https://start.ng/docs.md.
 * Check/publish call the real API endpoints; when the browser blocks the
 * response (no CORS for this origin) the UI says exactly that and gives the
 * terminal command — it never fakes a result.
 */
import { LINKS } from '../logic/data.js';
import { esc, requireEl } from './dom.js';

export type StageState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'report'; ok: boolean; detail: string; errors: { code?: string; message: string }[]; warnings: { code?: string; message: string }[]; raw: string }
  | { kind: 'blocked'; message: string }
  | { kind: 'publishing' }
  | { kind: 'approve'; approveUrl: string; expiresAt: string | null; name: string; folder: string | null; files: number | null; size: number | null; skipped: string[] }
  | { kind: 'published'; url: string; created: boolean; folder: string | null; files: number | null; size: number | null; skipped: string[] }
  | { kind: 'error'; message: string };

export interface LaunchpadState {
  repoUrl: string;
  name: string;
  check: StageState;
}

const RESERVED = ['api', 'auth', 'login', 'www', '3rdmainland'];

export function slugifyName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
}

export function nameProblem(raw: string): string | null {
  const slug = slugifyName(raw);
  if (!slug) return 'Give your game a name — it becomes the address.';
  if (RESERVED.includes(slug)) return `“${slug}” is reserved by start.ng and cannot be used.`;
  if (raw.length > 40) return 'Names are shortened to 40 characters.';
  return null;
}

function stageList(): { id: string; title: string; body: string }[] {
  return [
    {
      id: 'prepare',
      title: 'Stage 1 — Prepare',
      body: `
        <ul class="req-list">
          <li>A <strong>public GitHub repository</strong> with your game already built (start.ng never runs npm).</li>
          <li>A ready-to-play <code>index.html</code> at the repo top, or in <code>dist/</code>, <code>build/</code>, <code>docs/</code> or <code>out/</code> (checked in that order).</li>
          <li><strong>Relative asset paths</strong> (<code>./game.js</code>, not <code>/game.js</code>) so it works at any address.</li>
          <li>Only served file types: html, css, js, json, images, fonts, audio, video, wasm. Max 2,000 files / 100 MB.</li>
          <li><strong>No secrets</strong> — everything in the repo is public.</li>
          <li>A cover: <code>cover.png</code> (or .jpg/.webp) next to <code>index.html</code>, 16:10, at least 640×400, under 2 MB — optional but it gives the card art.</li>
          <li>Game standards: a visible link back to start.ng, the “start.ng” name shown in-game, and a Share-on-X button when a round ends.</li>
          <li>Optional <code>startng.json</code> metadata: up to 5 categories plus text used for the game’s About / How to play / FAQ pages.</li>
        </ul>
        <p class="src">Source: <a href="${LINKS.docsMd}" target="_blank" rel="noopener">start.ng/docs.md ↗</a></p>`,
    },
    {
      id: 'check',
      title: 'Stage 2 — Check',
      body: `
        <p>Run the same check start.ng runs before anything goes live. Errors stop publication; warnings do not.</p>
        <form class="launch-form" data-launch-check novalidate>
          <div class="field">
            <label for="launch-repo">GitHub repository URL</label>
            <input id="launch-repo" name="repo" type="url" inputmode="url" placeholder="https://github.com/you/your-game" value="${esc((window as unknown as { __launchRepo?: string }).__launchRepo ?? '')}" required>
          </div>
          <button class="btn btn--play" type="submit">Run the real check</button>
        </form>
        <div id="check-report" class="report" aria-live="polite"></div>
        <p class="src">Endpoint: <code>POST ${LINKS.apiCheck}</code></p>`,
    },
    {
      id: 'name',
      title: 'Stage 3 — Name',
      body: `
        <div class="field">
          <label for="launch-name">Game name (optional — defaults to the repo name)</label>
          <input id="launch-name" type="text" placeholder="Tower Stack" autocomplete="off">
        </div>
        <p class="name-preview">Your address would be: <strong id="name-preview">your-game.start.ng</strong></p>
        <ul class="req-list">
          <li>Lowercase letters, numbers and hyphens; at most 40 characters.</li>
          <li>Reserved: <code>${RESERVED.join('</code>, <code>')}</code>.</li>
          <li>The first person to put a name live owns it — availability is only confirmed when start.ng accepts the publish call.</li>
        </ul>`,
    },
    {
      id: 'approve',
      title: 'Stage 4 — Approve',
      body: `
        <p>You approve once, yourself, on start.ng. This page never approves on your behalf and cannot auto-publish.
          A signed-in publish call skips the link, so only use that when you intend it.</p>
        <p class="field">
          <span class="field-label">Name to publish as</span>
          <span class="name-preview">uses <strong id="publish-name-echo">your-game</strong> from Stage 3</span>
        </p>
        <p>
          <button type="button" class="btn btn--play" data-launch-publish>Publish for real — returns an approval link</button>
        </p>
        <p class="muted">Calls <code>POST ${LINKS.apiPublish}</code> with your repository URL. Nothing goes live
          until you open the approval link on start.ng and confirm it yourself. New games published while
          signed out are limited to 20 per hour per address.</p>`,
    },
    {
      id: 'open',
      title: 'Stage 5 — Open the doors',
      body: `
        <div id="publish-result" class="report" aria-live="polite">
          <p class="muted">Nothing published from this page yet. When a real publish reply arrives, only the
            values it returns are shown here: live URL, folder, file count, size, skipped files.</p>
        </div>
        <p class="stage-note"><strong>Playable ≠ listed.</strong> A new game is playable at its address while it may
          still be <code>hidden: "in_review"</code> — it is only in the public directory once start.ng lists it.</p>`,
    },
    {
      id: 'keep',
      title: 'Stage 6 — Keep building',
      body: `
        <p class="loop"><code>Push to GitHub</code> → <code>start.ng checks the branch</code> → <code>the live game updates</code></p>
        <ul class="req-list">
          <li>Updates usually go live within a minute or two of a push (idle repos are checked up to once an hour).</li>
          <li>A push that fails the checks leaves the previous version live.</li>
          <li>Last checked commit and “repo checked X ago” appear on the game’s card in <em>Your games</em> on your start.ng profile — not in this prototype.</li>
        </ul>
        <p class="src">Source: <a href="${LINKS.docs}" target="_blank" rel="noopener">start.ng/docs ↗</a></p>`,
    },
  ];
}

export function renderLaunchpad(state: LaunchpadState): void {
  const node = requireEl('launchpad-stages');
  node.innerHTML = `
    <ol class="stages">
      ${stageList().map((s, i) => `
        <li class="stage" id="stage-${s.id}">
          <div class="stage__marker" aria-hidden="true">${i + 1}</div>
          <div class="stage__body">
            <h3 class="stage__title">${s.title}</h3>
            ${s.body}
          </div>
        </li>`).join('')}
    </ol>`;
  renderCheckReport(state.check);
}

export function renderCheckReport(check: StageState): void {
  const node = document.getElementById('check-report');
  if (!node) return;

  if (check.kind === 'idle') { node.innerHTML = ''; return; }

  if (check.kind === 'checking' || check.kind === 'publishing') {
    node.innerHTML = `<p class="report__status" role="status">Checking the repository with start.ng…</p>`;
    return;
  }

  if (check.kind === 'blocked') {
    node.innerHTML = `
      <div class="report__box report__box--warn">
        <p><strong>The browser blocked the request.</strong> ${esc(check.message)}</p>
        <p>Run the same check from your machine — it is one call and needs no key:</p>
        <pre>curl -X POST ${LINKS.apiCheck} \\
  -H 'Content-Type: application/json' \\
  -d '{"repo_url":"https://github.com/you/your-game"}'</pre>
        <p class="muted">This page shows only what start.ng actually returns; it never invents a result.</p>
      </div>`;
    return;
  }

  if (check.kind === 'error') {
    node.innerHTML = `
      <div class="report__box report__box--error">
        <p><strong>The check could not run.</strong> ${esc(check.message)}</p>
        <p class="muted">Nothing was published. Try again or run the curl command above.</p>
      </div>`;
    return;
  }

  if (check.kind === 'report') {
    const sections: string[] = [];
    if (check.errors.length) {
      sections.push(`
        <div class="report__box report__box--error">
          <h4>Blocking errors — these stop publishing</h4>
          <ul>${check.errors.map((e) => `<li><code>${esc(e.code ?? 'error')}</code> ${esc(e.message)}</li>`).join('')}</ul>
        </div>`);
    }
    if (check.warnings.length) {
      sections.push(`
        <div class="report__box report__box--warn">
          <h4>Warnings — publishing still works, worth fixing</h4>
          <ul>${check.warnings.map((w) => `<li><code>${esc(w.code ?? 'warning')}</code> ${esc(w.message)}</li>`).join('')}</ul>
        </div>`);
    }
    if (check.ok) {
      sections.push(`
        <div class="report__box report__box--ok">
          <h4>Passed</h4>
          <p>${check.errors.length === 0 ? 'No blocking errors — this repo would go live.' : ''} ${esc(check.detail)}</p>
          <p class="muted">Recommended improvements come back as warnings above, when start.ng reports any.</p>
        </div>`);
    }
    node.innerHTML = sections.join('');
    return;
  }

  if (check.kind === 'approve') {
    node.innerHTML = `
      <div class="report__box report__box--ok">
        <h4>Checked and ready — your approval is required</h4>
        <ul>
          <li>Name: <strong>${esc(check.name)}</strong></li>
          ${check.folder ? `<li>Folder: <code>${esc(check.folder)}</code></li>` : ''}
          ${check.files != null ? `<li>Files: ${check.files}</li>` : ''}
          ${check.size != null ? `<li>Size: ${Math.round(check.size / 1024)} KB</li>` : ''}
          ${check.skipped.length ? `<li>Skipped: ${check.skipped.map((s) => esc(s)).join(', ')}</li>` : ''}
          ${check.expiresAt ? `<li>Link expires: ${esc(check.expiresAt)}</li>` : ''}
        </ul>
        <p><a class="btn btn--play" href="${esc(check.approveUrl)}" target="_blank" rel="noopener">Open the approval page on start.ng ↗</a></p>
        <p class="muted">This link works once and lasts 30 days. You sign in on start.ng and confirm —
          nothing goes live without that click.</p>
      </div>
      ${renderPublishResult(null)}`;
    return;
  }

  if (check.kind === 'published') {
    node.innerHTML = renderPublishResult(check);
  }
}

function renderPublishResult(
  result: Extract<StageState, { kind: 'published' }> | null,
): string {
  if (!result) {
    return `<div id="publish-result" class="report"><p class="muted">No publish reply yet.</p></div>`;
  }
  return `
  <div id="publish-result" class="report">
    <div class="report__box report__box--ok">
      <h4>${result.created ? 'New game — approval link returned' : 'Update published'}</h4>
      <ul>
        <li>Live URL: <a href="${esc(result.url)}" target="_blank" rel="noopener">${esc(result.url)}</a></li>
        ${result.folder ? `<li>Folder: <code>${esc(result.folder)}</code></li>` : ''}
        ${result.files != null ? `<li>Files: ${result.files}</li>` : ''}
        ${result.size != null ? `<li>Size: ${Math.round(result.size / 1024)} KB</li>` : ''}
        ${result.skipped.length ? `<li>Skipped: ${result.skipped.map((s) => esc(s)).join(', ')}</li>` : ''}
      </ul>
      <p class="muted">Listing state is not shown because start.ng only reports it when it exists
        (<code>hidden: "in_review"</code> until the team lists it).</p>
    </div>
  </div>`;
}
