const QuotaUI = (() => {
  const rules = globalThis.ColonialQuota;
  const setupPanel = document.querySelector('#quotaSetupPanel');
  const entryPanel = document.querySelector('#quotaEntryPanel');
  const cardPanel = document.querySelector('#quotaCardPanel');
  const rosterKeyName = 'colonialQuotaRosterKey';
  const pastGolfersKey = 'colonialQuotaPastGolfers';
  const rosterLinkPrefix = '#quota-roster=';
  const ballTeamSizes = { one_two: 4, one_two_plus_three: 5 };
  const competitionNames = { individual: 'Individual Quota', team: 'Team Quota', both: 'Individual and Team Quota' };
  const money = cents => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
  const esc = value => escapeHtml(String(value));
  const signed = value => value === null ? '—' : value > 0 ? `+${Number(value.toFixed(2))}` : value < 0 ? `−${Number((-value).toFixed(2))}` : '0';
  const colored = value => `<span class="${value > 0 ? 'quota-positive' : value < 0 ? 'quota-negative' : ''}">${signed(value)}</span>`;
  const signedMoney = cents => cents === 0 ? money(0) : `${cents > 0 ? '+' : '−'}${money(Math.abs(cents))}`;
  const courseHandicapText = handicap => handicap < 0 ? `+${-handicap}` : String(handicap);
  const groupName = team => `Team ${team.playerNames[0]}`;
  const button = (label, attr, primary = false) => `<button type="button" class="${primary ? 'primary' : 'secondary'}" ${attr}>${label}</button>`;
  const table = (head, rows) => `<div class="quota-table" tabindex="0"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map((v, i) => i ? `<td>${v}</td>` : `<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  let setup;
  let rosterToken = readStorage(rosterKeyName) || '';
  let pendingRosterToken = '';
  let roundDraft;
  let activeSave;
  let saveTimer;
  let claiming = false;
  let standingsSort = { team: 'overall', individual: 'overall' };

  function readStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function writeStorage(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      return true;
    } catch { return false; }
  }

  function readPastGolfers() {
    try {
      const golfers = JSON.parse(readStorage(pastGolfersKey) || '[]');
      return Array.isArray(golfers) ? golfers.map(golfer => rules.golfer(golfer)) : [];
    } catch {
      return [];
    }
  }

  function rememberPastGolfers(played) {
    const usedIds = new Set(played.map(golfer => golfer.id));
    const usedNames = new Set(played.map(golfer => golfer.name.toLowerCase()));
    const others = readPastGolfers().filter(golfer =>
      !usedIds.has(golfer.id) && !usedNames.has(golfer.name.toLowerCase()));
    return writeStorage(pastGolfersKey, JSON.stringify([...played, ...others]));
  }

  function openSetup(loadSavedRoster = true) {
    const newSetup = !setup;
    setup ??= { competition: 'both', golfers: rosterToken ? [] : readPastGolfers(), selected: new Set(), teamSize: 0,
      teams: null, roster: null, seed: 0, bets: {}, skinsEnabled: false, skinsTies: 'none', ballFormat: '', stage: 'roster' };
    renderSetup();
    showPanel(setupPanel);
    window.scrollTo(0, 0);
    if (loadSavedRoster && newSetup && rosterToken) runSetup(() => connectRoster(rosterToken));
  }

  function openRosterLink() {
    if (!location.hash.startsWith(rosterLinkPrefix) || setup?.busy) return;
    const token = location.hash.slice(rosterLinkPrefix.length);
    history.replaceState(history.state, '', location.pathname + location.search);
    const valid = /^[a-f\d]{48}$/.test(token);
    const otherRoster = rosterToken ? rosterToken !== token : Boolean(setup?.golfers.length);
    pendingRosterToken = valid && otherRoster ? token : '';
    if (setup) setup.stage = 'roster';
    openSetup(Boolean(pendingRosterToken));
    if (!valid) {
      const message = 'This roster link is incomplete. Ask the roster owner to share it again.';
      if (rosterToken && !setup.roster) {
        runSetup(async () => {
          await connectRoster(rosterToken);
          setupMessage(message);
        });
      } else setupMessage(message);
    } else if (!pendingRosterToken) {
      runSetup(() => connectRoster(token, rosterToken === token));
    }
  }

  async function shareRoster() {
    const details = setupPanel.querySelector('[data-share-roster]').closest('details');
    const message = details.querySelector('[data-roster-status]');
    const link = new URL(location.pathname, location.origin);
    link.hash = rosterLinkPrefix + rosterToken;
    message.textContent = '';
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Colonial Golf Match roster', url: link.href });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(link.href);
      message.textContent = 'Roster link copied. Paste it into a message to share it.';
    } catch {
      if (!details.isConnected) return;
      const field = details.querySelector('[data-roster-share-link]');
      field.classList.remove('hidden');
      const input = field.querySelector('input');
      input.value = link.href;
      input.focus();
      input.select();
      message.textContent = 'Copy this roster link and paste it into a message.';
    }
  }

  const setupMessage = message => { setupPanel.querySelector('[data-quota-message]').textContent = message; };

  async function runSetup(operation, control) {
    const current = setup;
    if (current.busy) return;
    current.busy = true;
    if (control) control.disabled = true;
    setupMessage('');
    try { await operation(); }
    catch (error) { if (setup === current) setupMessage(error.message); }
    finally {
      current.busy = false;
      if (control?.isConnected) control.disabled = false;
    }
  }

  function applyRoster(roster, token, selectIds = new Set()) {
    rosterToken = token;
    writeStorage(rosterKeyName, token);
    setup.roster = roster;
    setup.golfers = roster?.golfers ?? readPastGolfers();
    setup.selected = new Set(setup.golfers.filter(p => selectIds.has(p.id)).map(p => p.id));
    setup.teams = null;
    renderSetup();
  }

  async function connectRoster(token, keepSelection = false) {
    const current = setup;
    const roster = await sharedApi({ action: 'roster-read', token });
    if (setup === current) {
      if (pendingRosterToken === token) pendingRosterToken = '';
      applyRoster(roster, token, keepSelection ? current.selected : new Set());
    }
  }

  async function saveGolfers(golfers, selected) {
    const current = setup;
    if (current.roster) {
      const roster = await sharedApi({ action: 'roster-write', token: rosterToken, revision: current.roster.revision, golfers });
      if (setup !== current) return;
      applyRoster(roster, rosterToken, selected);
    } else {
      if (new Set(golfers.map(p => p.name.toLowerCase())).size !== golfers.length) {
        throw new Error('That name is already in the roster. Add a last initial if two golfers share a name.');
      }
      setup.golfers = golfers;
      setup.selected = selected;
      setup.teams = null;
      renderSetup();
    }
  }

  function setSetupStage(stage) {
    setup.stage = stage;
    renderSetup();
    window.scrollTo(0, 0);
  }

  function renderSetup() {
    const rosterStage = setup.stage === 'roster';
    const reviewStage = setup.stage === 'review';
    const title = rosterStage ? 'Select today’s golfers' : reviewStage ? 'Review selected golfers' : 'Teams and bets';
    setupPanel.innerHTML = `
      <div class="review-head"><div><p class="eyebrow">Quota</p><h2>${title}</h2></div>
      ${reviewStage ? button('Confirm golfers', 'data-confirm-golfers', true) : ''}</div>
      ${rosterStage ? rosterMarkup() : reviewStage ? reviewMarkup() : teamsMarkup()}
      <p class="status" data-quota-message aria-live="polite"></p>`;
    setupPanel.querySelector('[data-edit-roster]')?.addEventListener('click', () => {
      if (!setup.busy) setSetupStage('roster');
    });
    if (rosterStage) bindRoster();
    else if (reviewStage) bindReview();
    else bindTeams();
  }

  function reviewMarkup() {
    const golfers = selectedGolfers();
    const adjusted = rules.skinsHandicaps(golfers);
    return `
      <p class="help">${competitionNames[setup.competition]} · ${golfers.length} golfers</p>
      ${table(['Golfer', 'Index', 'Tee', 'Course HCP', 'Adj HCP', 'Quota'], golfers.map(g => [
        esc(g.name), rules.formatIndex(g.index), esc(g.tee), courseHandicapText(g.courseHandicap), adjusted[g.id], g.quota
      ]))}
      ${button('Edit golfers', 'data-edit-roster')}`;
  }

  function bindReview() {
    setupPanel.querySelector('[data-confirm-golfers]').onclick = () => {
      const sizes = rules.teamSizes(setup.selected.size);
      if (setup.competition !== 'individual' && !sizes.length) {
        setupMessage('Select enough golfers to make at least two equal groups of 3, 4 or 5.');
        return;
      }
      if (setup.ballFormat && !sizes.includes(ballTeamSizes[setup.ballFormat])) setup.ballFormat = '';
      if (!sizes.includes(setup.teamSize)) setup.teamSize = sizes[0] || 0;
      setSetupStage('teams');
    };
  }

  function rosterMarkup() {
    const rows = setup.golfers.map(g => [
      `<label class="quota-roster-check"><input type="checkbox" data-select="${g.id}" ${setup.selected.has(g.id) ? 'checked' : ''}> <span>${esc(g.name)}</span></label>`,
      esc(g.tee), rules.formatIndex(g.index), courseHandicapText(g.courseHandicap), g.quota,
      button('Edit', `data-roster-edit="${g.id}" aria-label="Edit ${esc(g.name)}"`)
    ]);
    return `
      <label class="field"><span>Competition</span><select aria-label="Competition" data-competition>${Object.entries(competitionNames).map(([key, name]) =>
        `<option value="${key}" ${key === setup.competition ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
      ${pendingRosterToken ? `<div class="quota-box"><p>Open the shared roster on this device?</p>
        <div class="quota-actions">${button('Switch roster', 'data-switch-roster', true)}
        ${button('Keep current roster', 'data-keep-roster')}</div></div>` : ''}
      <details class="quota-box"><summary>${setup.roster ? 'Saved group roster connected' : 'Use a saved group roster'}</summary>
      ${setup.roster ? `
        <p class="help">Anyone with your roster link can open and edit the roster.</p>
        <div class="quota-actions">${button('Share roster access', 'data-share-roster')}
        ${button('Update roster', 'data-roster-reload')}
        ${button('Remove players', `data-roster-remove ${rows.length ? '' : 'disabled'}`)}</div>
        <label class="field hidden" data-roster-share-link><span>Roster link</span><input type="text" readonly></label>
        <div data-roster-removal></div>
        <p class="status" data-roster-status role="status"></p>` : `
        <p class="help">Create a saved roster to share golfers across devices. To use someone else’s roster, open their share link.</p>
        ${button('Create saved roster', 'data-roster-create')}
        <details class="quota-box"><summary>Have an older roster key?</summary>
          <form data-roster-connect><label class="field"><span>Existing roster key</span><input name="token" type="password" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
            <button type="submit" class="secondary">Open roster</button></form>
        </details>`}
      </details>
      ${rows.length ? `<h3>${setup.roster ? 'Group golfers' : 'Past golfers and new entries'}</h3>
        <p class="help">Select today’s golfers and use Edit to check their current HCP Index and tees.</p>
        ${table(['Golfer', 'Tee', 'Index', 'HCP', 'Quota', 'Edit'], rows)}` : ''}
      ${setup.roster ? '' : '<p class="help">Golfers used in a Quota match are saved on this browser for next time.</p>'}
      <p class="help" data-selection-count></p>
      <div class="quota-actions">${button('Add golfer', 'data-roster-add')}${button('Review selected golfers', 'data-roster-review', true)}${button('Match options', 'data-match-options')}</div>
      <div data-golfer-editor></div>`;
  }

  function bindRoster() {
    const panel = setupPanel;
    const count = () => {
      panel.querySelector('[data-selection-count]').textContent = `${setup.selected.size} selected`;
      panel.querySelector('[data-roster-review]').disabled = !setup.selected.size;
    };
    count();
    panel.querySelector('[data-competition]').onchange = event => {
      setup.competition = event.target.value;
      setup.teams = null;
    };
    panel.querySelectorAll('[data-select]').forEach(input => {
      input.onchange = () => {
        if (input.checked && setup.selected.size >= rules.maxPlayers) {
          input.checked = false;
          setupMessage(`Choose up to ${rules.maxPlayers} golfers for one match.`);
          return;
        }
        if (input.checked) setup.selected.add(input.dataset.select);
        else setup.selected.delete(input.dataset.select);
        setup.teams = null;
        count();
      };
    });
    panel.querySelector('[data-roster-add]').onclick = () => editGolfer();
    panel.querySelectorAll('[data-roster-edit]').forEach(control => {
      control.onclick = () => editGolfer(setup.golfers.find(g => g.id === control.dataset.rosterEdit));
    });
    panel.querySelector('[data-roster-review]').onclick = () => {
      if (!setup.busy && setup.selected.size) setSetupStage('review');
    };
    panel.querySelector('[data-match-options]').onclick = () => {
      if (!setup.busy) showPanel(sharedCreatePanel);
    };
    panel.querySelector('[data-switch-roster]')?.addEventListener('click', event =>
      runSetup(() => connectRoster(pendingRosterToken), event.currentTarget));
    panel.querySelector('[data-keep-roster]')?.addEventListener('click', () => {
      if (setup.busy) return;
      pendingRosterToken = '';
      renderSetup();
    });
    const connect = panel.querySelector('[data-roster-connect]');
    if (connect) {
      connect.onsubmit = event => {
        event.preventDefault();
        if (setup.golfers.length && !window.confirm('Replace today’s temporary roster with the saved group roster?')) return;
        runSetup(() => connectRoster(connect.elements.token.value.trim().toLowerCase()), event.submitter);
      };
      const create = panel.querySelector('[data-roster-create]');
      create.onclick = () => runSetup(async () => {
        const current = setup;
        const { token, ...roster } = await sharedApi({ action: 'roster-create' });
        if (setup !== current) return;
        // Store the new key immediately so a failed roster copy can be retried.
        rosterToken = token;
        writeStorage(rosterKeyName, token);
        if (setup.golfers.length) {
          setup.roster = roster;
          try { await saveGolfers(setup.golfers, setup.selected); }
          catch (error) { renderSetup(); throw error; }
        } else applyRoster(roster, token);
        setupPanel.querySelector('details').open = true;
      }, create);
    } else {
      panel.querySelector('[data-share-roster]').onclick = shareRoster;
      panel.querySelector('[data-roster-reload]').onclick = event =>
        runSetup(() => connectRoster(rosterToken, true), event.currentTarget);
      panel.querySelector('[data-roster-remove]').onclick = openRosterRemoval;
    }
  }

  function openRosterRemoval() {
    if (setup.busy || !setup.golfers.length) return;
    const box = setupPanel.querySelector('[data-roster-removal]');
    const message = setupPanel.querySelector('[data-roster-status]');
    message.textContent = '';
    box.innerHTML = `<form class="quota-box" aria-label="Remove players from roster">
      <p>Choose golfers to remove from the shared roster for everyone.</p>
      ${setup.golfers.map(g => `<label class="quota-roster-check">
        <input type="checkbox" name="removeGolfers" value="${g.id}"> ${esc(g.name)}
      </label>`).join('')}
      <div class="quota-actions"><button class="danger-button" type="submit" disabled>Remove selected players</button>
        ${button('Cancel', 'data-cancel-roster-removal')}</div></form>`;
    const form = box.querySelector('form');
    const submit = form.querySelector('[type="submit"]');
    form.querySelector('input').focus();
    form.onchange = () => { submit.disabled = !form.querySelector('input:checked'); };
    form.querySelector('[data-cancel-roster-removal]').onclick = () => {
      if (setup.busy) return;
      box.replaceChildren();
      setupPanel.querySelector('[data-roster-remove]').focus();
    };
    form.onsubmit = event => {
      event.preventDefault();
      if (setup.busy) return;
      const ids = new Set(new FormData(form).getAll('removeGolfers'));
      const count = ids.size;
      if (!count || !window.confirm(`Remove ${count} ${count === 1 ? 'golfer' : 'golfers'} from the shared roster for everyone?`)) return;
      runSetup(async () => {
        const remaining = setup.golfers.filter(g => !ids.has(g.id));
        try {
          await saveGolfers(remaining, setup.selected);
          const details = setupPanel.querySelector('details');
          details.open = true;
          details.querySelector('[data-roster-status]').textContent =
            `${count} ${count === 1 ? 'golfer' : 'golfers'} removed from the shared roster.`;
          details.querySelector('summary').focus();
        } catch (error) {
          message.textContent = error.message;
        }
      }, submit);
    };
  }

  function editGolfer(player) {
    if (setup.busy) return;
    const box = setupPanel.querySelector('[data-golfer-editor]');
    box.innerHTML = `<form class="quota-box" data-edit-form>
      <h3>${player ? 'Edit golfer' : 'Add golfer'}</h3>
      <label class="field"><span>Name</span><input name="golferName" required maxlength="40" value="${esc(player?.name || '')}"></label>
      <label class="field"><span>HCP Index</span><input name="golferIndex" required placeholder="8.4 or +2.1" value="${player ? rules.formatIndex(player.index) : ''}"></label>
      <p class="help">Enter a plus HCP Index with a leading +, such as +2.1.</p>
      <label class="field"><span>Tee</span><select name="golferTee" aria-label="Tee">${Object.keys(rules.course.tees).map(tee =>
        `<option ${tee === (player?.tee || 'Gold') ? 'selected' : ''}>${tee}</option>`).join('')}</select></label>
      <p class="help" data-golfer-preview aria-live="polite"></p>
      <div class="quota-actions"><button class="primary" type="submit">Save golfer</button>${button('Cancel', 'data-golfer-cancel')}
      ${player ? button('Remove golfer', 'data-golfer-remove') : ''}</div><p class="status" data-editor-message aria-live="polite"></p></form>`;
    const form = box.querySelector('form');
    const id = player?.id || crypto.randomUUID();
    const read = () => rules.golfer({
      id, name: form.elements.golferName.value || 'Golfer',
      index: form.elements.golferIndex.value, tee: form.elements.golferTee.value
    });
    const preview = () => {
      const label = form.querySelector('[data-golfer-preview]');
      try {
        const g = read();
        label.textContent = `Course HCP ${courseHandicapText(g.courseHandicap)} · Quota ${g.quota}`;
      } catch { label.textContent = 'Enter an Index to calculate the course HCP and quota.'; }
    };
    form.oninput = preview;
    preview();
    form.elements.golferName.focus();
    form.onsubmit = event => {
      event.preventDefault();
      runSetup(async () => {
        const g = read();
        const selected = new Set(setup.selected);
        const golfers = player ? setup.golfers.map(p => p.id === id ? g : p) : [...setup.golfers, g];
        if (!player && selected.size < rules.maxPlayers) selected.add(id);
        try { await saveGolfers(golfers, selected); }
        catch (error) {
          form.querySelector('[data-editor-message]').textContent = error.message;
          throw error;
        }
      }, event.submitter);
    };
    form.querySelector('[data-golfer-cancel]').onclick = () => { if (!setup.busy) box.replaceChildren(); };
    const remove = form.querySelector('[data-golfer-remove]');
    if (remove) remove.onclick = () => {
      if (!window.confirm(`Remove ${player.name} from this roster?`)) return;
      const selected = new Set(setup.selected);
      selected.delete(id);
      runSetup(async () => {
        const localRoster = !setup.roster;
        await saveGolfers(setup.golfers.filter(g => g.id !== id), selected);
        if (localRoster) {
          const past = readPastGolfers();
          if (past.some(g => g.id === id) &&
              !writeStorage(pastGolfersKey, JSON.stringify(past.filter(g => g.id !== id)))) {
            setupMessage('This browser could not remove the golfer from your saved history.');
          }
        }
      }, remove);
    };
  }

  function selectedGolfers() {
    return setup.golfers.filter(g => setup.selected.has(g.id));
  }

  function teamsMarkup() {
    const individual = setup.competition === 'individual';
    const golfers = selectedGolfers();
    const groups = setup.teams;
    const sizes = rules.teamSizes(golfers.length);
    const optionText = groups ? groups.flatMap((team, i) => team.map((p, j) =>
      `<option value="${i},${j}">${esc(p.name)} · Group ${i + 1}</option>`)).join('') : '';
    return `
      <p class="help">${competitionNames[setup.competition]} · ${golfers.length} golfers</p>
      ${individual ? `<p class="help">Golfers are assigned to scorekeeping groups of ${setup.ballFormat ? ballTeamSizes[setup.ballFormat] : 'up to five'}. Each group claims one scorekeeper.</p>` :
        `<label class="field"><span>Players per team</span><select aria-label="Players per team" data-quota-size>${sizes.map(s =>
          `<option ${s === setup.teamSize ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`}
      <section class="quota-box">
        <label><input type="checkbox" data-skins-enabled ${setup.skinsEnabled && golfers.length > 1 ? 'checked' : ''} ${golfers.length < 2 ? 'disabled' : ''}> HCP Skins</label>
        <p class="help">${golfers.length > 1 ? 'Individual skins across all groups, using net scores.' : 'HCP Skins needs at least two golfers.'}</p>
        ${setup.skinsEnabled && golfers.length > 1 ? skinsSetupMarkup(golfers) : ''}
      </section>
      <section class="quota-box">
        <label class="field"><span>Additional Ball match</span>
          <select data-ball-format aria-label="Additional Ball match">
            <option value="">None</option>
            ${Object.entries(ballTeamSizes).map(([format, size]) =>
              `<option value="${format}" ${setup.ballFormat === format ? 'selected' : ''} ${sizes.includes(size) ? '' : 'disabled'}>${gameDisplayName(format)} · ${size} per team</option>`).join('')}
          </select>
        </label>
        <p class="help">${sizes.some(size => size >= 4)
          ? 'Uses full Course HCP. Choosing a Ball match sets the team size.'
          : 'Select enough golfers to make equal teams of four for 1 / 2 Ball or five for 1 / 2+3 Ball.'}</p>
        ${setup.ballFormat ? ballStakeMarkup(setup.ballFormat, golfers.length / ballTeamSizes[setup.ballFormat]) : ''}
      </section>
      <div class="quota-actions">
        ${button(groups ? 'Regenerate groups' : individual ? 'Assign scoring groups' : 'Build teams', 'data-build-groups', true)}
        ${button('Edit golfers', 'data-edit-roster')}
      </div>
      ${groups ? `
        <div class="quota-groups">${groups.map((team, i) => `<article class="shared-team-card"><div><h3>${esc(`Team ${team[0].name}`)}</h3>
          <p>${team.map((g, band) => esc(`${individual ? '' : String.fromCharCode(65 + band) + ' · '}${g.name} · HCP ${courseHandicapText(g.courseHandicap)} · Quota ${g.quota}`)).join('<br>')}</p></div>
          <strong>HCP ${courseHandicapText(rules.totalHandicap(team))} · Quota ${team.reduce((sum, g) => sum + g.quota, 0)}</strong>
          ${individual ? `<label class="field"><span>Scoring group ${i + 1}</span></label>` : ''}</article>`).join('')}</div>
        ${individual ? '' : `<p class="help">HCP spread ${Math.max(...groups.map(rules.totalHandicap)) - Math.min(...groups.map(rules.totalHandicap))} strokes</p>`}
        ${groups.length > 1 ? `<form class="quota-box" data-swap-form><h3>Swap golfers between groups</h3><div class="quota-actions">
          <label class="field"><span>First golfer</span><select name="first" aria-label="First golfer">${optionText}</select></label>
          <label class="field"><span>Second golfer</span><select name="second" aria-label="Second golfer">${optionText}</select></label>
          <button type="submit" class="secondary">Swap golfers</button></div></form>` : ''}
        <h3>Optional bets</h3><p class="help">Each amount is per player.</p>
        <div class="quota-bets">${rules.betOptions(setup.competition).map(bet => `
          <div class="quota-bet"><label><input type="checkbox" data-bet="${bet.key}" ${setup.bets[bet.key]?.selected ? 'checked' : ''}> ${bet.label}</label>
          <label class="quota-amount"><span aria-hidden="true">$</span><input aria-label="${bet.label} amount per player" type="text" inputmode="decimal" maxlength="8" data-amount="${bet.key}" value="${esc(setup.bets[bet.key]?.amount || '')}" ${setup.bets[bet.key]?.selected ? '' : 'disabled'}></label></div>`).join('')}
        </div>
        <p><strong>Maximum possible Quota loss per player <span data-max-loss></span></strong></p>
        ${button('Create match code', 'data-quota-create', true)}` : ''}`;
  }

  function skinsSetupMarkup(golfers) {
    const handicaps = rules.skinsHandicaps(golfers);
    return `
      <label class="field"><span>Tied holes</span>
        <select data-skins-ties aria-label="Tied holes">
          <option value="none" ${setup.skinsTies === 'none' ? 'selected' : ''}>No carryover</option>
          <option value="carry" ${setup.skinsTies === 'carry' ? 'selected' : ''}>Carry to the next hole</option>
        </select>
      </label>
      ${table(['Golfer', 'Course HCP', 'Skins strokes'], golfers.map(golfer =>
        [esc(golfer.name), courseHandicapText(golfer.courseHandicap), handicaps[golfer.id]]))}`;
  }

  function ballStakeMarkup(format, teamCount) {
    const amount = setup.ballBetAmount ?? (rules.defaultBallBetCents(teamCount) / 100).toFixed(2);
    return `
      <label class="field"><span>Ball bet amount per player</span>
        <span class="quota-amount"><span aria-hidden="true">$</span>
          <input data-ball-amount aria-label="Ball bet amount per player" type="text" inputmode="decimal" maxlength="8" value="${esc(amount)}">
        </span>
      </label>
      <p class="help">Maximum Ball loss per player against each opponent, including presses</p>
      <p data-ball-max-loss aria-live="polite" data-second-label="${secondGameLabel(format)}"></p>`;
  }

  function centsFromInput(value) {
    const text = value.trim();
    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) return null;
    const cents = Math.round(Number(text) * 100);
    return cents >= 1 && cents <= rules.maxBetCents ? cents : null;
  }

  function selectedBets() {
    return rules.betOptions(setup.competition).filter(bet => setup.bets[bet.key]?.selected)
      .map(bet => ({ key: bet.key, cents: centsFromInput(setup.bets[bet.key].amount) }));
  }

  function bindTeams() {
    const panel = setupPanel;
    const size = panel.querySelector('[data-quota-size]');
    if (size) size.onchange = () => {
      setup.teamSize = Number(size.value);
      if (setup.ballFormat && ballTeamSizes[setup.ballFormat] !== setup.teamSize) setup.ballFormat = '';
      setup.teams = null;
      renderSetup();
    };
    panel.querySelector('[data-build-groups]').onclick = () => {
      const golfers = selectedGolfers();
      const seed = setup.seed++;
      if (setup.competition === 'individual' && !setup.ballFormat) {
        const groupCount = Math.ceil(golfers.length / 5);
        setup.teams = Array.from({ length: groupCount }, () => []);
        golfers.forEach((g, i) => setup.teams[(i + seed) % groupCount].push(g));
      } else setup.teams = rules.balance(golfers, setup.teamSize, seed);
      renderSetup();
    };
    const skins = panel.querySelector('[data-skins-enabled]');
    skins.onchange = () => {
      setup.skinsEnabled = skins.checked;
      renderSetup();
      setupPanel.querySelector('[data-skins-enabled]').focus();
    };
    const skinsTies = panel.querySelector('[data-skins-ties]');
    if (skinsTies) skinsTies.onchange = () => { setup.skinsTies = skinsTies.value; };
    const ball = panel.querySelector('[data-ball-format]');
    ball.onchange = () => {
      setup.ballFormat = ball.value;
      if (setup.ballFormat) {
        setup.teamSize = ballTeamSizes[setup.ballFormat];
        if (setup.teams && rules.ballFormat(setup.teams) !== setup.ballFormat) setup.teams = null;
      }
      renderSetup();
      setupPanel.querySelector('[data-ball-format]').focus();
    };
    const ballAmount = panel.querySelector('[data-ball-amount]');
    if (ballAmount) {
      const maxBallLoss = panel.querySelector('[data-ball-max-loss]');
      const updateBallLoss = () => {
        const cents = centsFromInput(ballAmount.value);
        maxBallLoss.textContent = cents === null ? '—' :
          `1 Ball ${money(cents * 4)} · ${maxBallLoss.dataset.secondLabel} ${money(cents * 4)} · Total ${money(cents * 8)}`;
      };
      ballAmount.oninput = () => {
        setup.ballBetAmount = ballAmount.value;
        updateBallLoss();
      };
      updateBallLoss();
    }
    if (!setup.teams) return;
    const swap = panel.querySelector('[data-swap-form]');
    if (swap) swap.onsubmit = event => {
      event.preventDefault();
      const [a, i] = swap.elements.first.value.split(',').map(Number);
      const [b, j] = swap.elements.second.value.split(',').map(Number);
      if (a === b) { setupMessage('Choose golfers from different groups.'); return; }
      [setup.teams[a][i], setup.teams[b][j]] = [setup.teams[b][j], setup.teams[a][i]];
      renderSetup();
    };
    function showLoss() {
      const bets = selectedBets();
      panel.querySelector('[data-max-loss]').textContent = bets.some(bet => bet.cents === null) ? '—' :
        money(bets.reduce((sum, bet) => sum + bet.cents, 0));
    }
    panel.querySelectorAll('[data-bet]').forEach(check => {
      const key = check.dataset.bet;
      const amount = panel.querySelector(`[data-amount="${key}"]`);
      const store = () => {
        setup.bets[key] = { selected: check.checked, amount: amount.value };
        amount.disabled = !check.checked;
        showLoss();
      };
      check.onchange = store;
      amount.oninput = store;
    });
    showLoss();
    const create = panel.querySelector('[data-quota-create]');
    create.onclick = () => runSetup(async () => {
      if (selectedBets().some(bet => bet.cents === null)) throw new Error('Enter a dollar amount for every selected bet.');
      const config = { competition: setup.competition, teams: setup.teams, bets: selectedBets() };
      if (setup.skinsEnabled && setup.selected.size > 1) config.skins = { ties: setup.skinsTies };
      if (setup.ballFormat) {
        const cents = centsFromInput(ballAmount.value);
        if (cents === null) throw new Error('Enter a dollar amount for the Ball bet.');
        config.ball = setup.ballFormat;
        config.ballBetCents = cents;
      }
      rules.configuration(config);
      const state = await sharedApi({ action: 'create', gameType: 'quota', quota: config });
      const golfersSaved = Boolean(setup.roster) || rememberPastGolfers(state.match.quota.teams.flat());
      setup = null;
      pendingRosterToken = '';
      standingsSort = { team: 'overall', individual: 'overall' };
      openCreatedSharedMatch(state);
      if (!golfersSaved) sharedMatchMessage.textContent = 'Match created. This browser could not save golfers for next time.';
    }, create);
  }

  function renderMatch(state) {
    const { match, teams } = state;
    const complete = sharedMatchIsComplete();
    if (complete) {
      completedMatchTitle.textContent = `Completed Match ${match.code}`;
      completedMatchMeta.textContent = `${formatMatchDate(match.createdAt)} · ${competitionNames[match.quota.competition]}`;
      deleteCompletedMatchButton.classList.toggle('hidden', !sharedSession.ownerToken);
      completedMatchMessage.textContent = '';
      renderTeamList(completedMatchTeams, state);
      renderStandings(completedMatchResults, state, true);
      showPanel(completedMatchPanel);
      stopSharedPolling();
      return;
    }

    sharedMatchTitle.textContent = competitionNames[match.quota.competition];
    sharedMatchMeta.textContent = `${formatMatchDate(match.createdAt)} · ${teams.length} scoring ${teams.length === 1 ? 'group' : 'groups'}`;
    sharedMatchCode.textContent = match.code;
    cancelSharedMatchButton.classList.toggle('hidden', !sharedSession.ownerToken);
    renderTeamList(sharedTeams, state);
    if (sharedLiveComparisons.previousElementSibling !== refreshSharedMatchButton) {
      sharedLiveComparisons.before(refreshSharedMatchButton);
    }
    renderStandings(sharedLiveComparisons, state, false);
  }

  function renderTeamList(container, state) {
    container.innerHTML = state.teams.map(team => {
      const mine = sharedSession.captains?.[team.id];
      const status = team.confirmed ? 'Confirmed · locked' : team.claimed ? 'Scoring assigned' : 'Available to claim';
      const action = !team.claimed ? button('Claim group', `data-claim="${team.slotNumber}"`, true) :
        mine && !team.confirmed ? button('Score my group', `data-score="${team.slotNumber}"`, true) :
        button('View scorecards', `data-card="${team.slotNumber}"`);
      return `<article class="shared-team-card"><div class="shared-team-main">
        <h3>${esc(groupName(team))}</h3><p>${team.playerNames.map(esc).join(', ')}</p>
        <strong class="shared-team-status">${status}</strong></div><div class="saved-card-actions">${action}</div></article>`;
    }).join('');
    container.querySelectorAll('[data-claim]').forEach(control => {
      control.onclick = async () => {
        if (claiming) return;
        const slotNumber = Number(control.dataset.claim);
        const team = state.teams.find(t => t.slotNumber === slotNumber);
        if (!window.confirm(`Claim ${groupName(team)} on this device? This device will enter scores for ${team.playerNames.join(', ')}.`)) return;
        const session = sharedSession;
        claiming = true;
        container.querySelectorAll('button').forEach(b => { b.disabled = true; });
        document.querySelector('#leaveSharedMatchButton').disabled = true;
        document.querySelector('#refreshSharedMatchButton').disabled = true;
        cancelSharedMatchButton.disabled = true;
        stopSharedPolling();
        try {
          const result = await sharedApi({ action: 'claim', code: state.match.code, slotNumber });
          session.captains[result.team.id] = result.captainToken;
          saveSharedSession();
          openEntry(state.match, result.team);
        } catch (error) {
          try { await refreshSharedMatch(); } catch { /* Keep the claim error visible. */ }
          sharedMatchMessage.textContent = error.message;
          startSharedPolling();
        } finally {
          claiming = false;
          container.querySelectorAll('button').forEach(b => { b.disabled = false; });
          document.querySelector('#leaveSharedMatchButton').disabled = false;
          document.querySelector('#refreshSharedMatchButton').disabled = false;
          cancelSharedMatchButton.disabled = false;
        }
      };
    });
    if (claiming) container.querySelectorAll('button').forEach(b => { b.disabled = true; });
    container.querySelectorAll('[data-score]').forEach(control => {
      control.onclick = () => openEntry(state.match, state.teams.find(t => t.slotNumber === Number(control.dataset.score)));
    });
    container.querySelectorAll('[data-card]').forEach(control => {
      control.onclick = () => showCard(state.match, state.teams.find(t => t.slotNumber === Number(control.dataset.card)), false);
    });
  }

  function renderStandings(container, state, complete) {
    const config = state.match.quota;
    const scoreTeams = sharedScoredTeams(state);
    const data = rules.results(config, scoreTeams);
    const render = () => {
      const skinsHolesOpen = container.querySelector('[data-skins-holes]')?.open;
      container.innerHTML = rules.competitions[config.competition].map(kind => {
        const sort = standingsSort[kind];
        const { rows, common } = rules.leaderboard(data[kind], sort);
        const title = kind === 'team' ? 'Team leaderboard' : 'Individual leaderboard';
        const segment = rules.segments[sort];
        return `<section class="quota-section"><div class="quota-actions quota-standings-head"><h3>${title}</h3>
          <label>Rank by <select data-quota-sort="${kind}">${Object.entries(rules.segments).map(([key, value]) =>
            `<option value="${key}" ${sort === key ? 'selected' : ''}>${value.label}</option>`).join('')}</select></label></div>
          ${complete ? '' : `<p class="help">Scores and results appear after every group finishes the hole.
            The quota is prorated for those holes. Common holes: ${common.front.length} front · ${common.back.length} back · ${common.overall.length} overall.</p>`}
          ${table([kind === 'team' ? 'Team' : 'Golfer', `${segment.label} quota`, 'Points earned',
            'Holes scored', 'Front 9', 'Back 9', 'Overall'], rows.map(({ entry, segments }) => {
            const recorded = segment.holes.filter(hole => entry.points[hole] !== null);
            const earned = recorded.reduce((sum, hole) => sum + entry.points[hole], 0);
            return [esc(entry.name), segments[sort].quota, recorded.length ? earned : '—',
              `${recorded.length}/${segment.holes.length}`,
              colored(segments.front.result), colored(segments.back.result), colored(segments.overall.result)];
          }))}
        </section>`;
      }).join('') + (config.skins ? skinsStandingsMarkup(config, data.individual, complete, skinsHolesOpen) : '')
        + (config.ball ? ballStandingsMarkup(config, scoreTeams, complete) : '')
        + (complete ? settlementMarkup(config, data) : '');
      container.querySelectorAll('[data-quota-sort]').forEach(control => {
        control.onchange = () => {
          const kind = control.dataset.quotaSort;
          standingsSort[kind] = control.value;
          render();
          container.querySelector(`[data-quota-sort="${kind}"]`).focus();
        };
      });
    };
    render();
  }

  function ballStandingsMarkup(config, scoreTeams, complete) {
    const format = config.ball;
    const indexes = config.course.strokeIndexes;
    const cards = config.teams.map((group, index) => {
      const team = scoreTeams.find(candidate => candidate.slotNumber === index + 1);
      const players = group.map((golfer, playerIndex) => ({
        scores: rules.ballNetScores(team?.scores?.[playerIndex], golfer.courseHandicap, indexes)
      }));
      return { name: group[0].name, ...calculatePartialBallScores(players, format) };
    });
    const stakes = config.ballBetCents ?? rules.defaultBallBetCents(cards.length);
    const matches = [];
    for (const [index, a] of cards.entries()) {
      for (const b of cards.slice(index + 1)) {
        const rows = [];
        let net = 0;
        for (const segment of ['front', 'back']) {
          for (const [key, label] of [['oneBall', '1 Ball'], ['secondGame', secondGameLabel(format)]]) {
            const deltas = [];
            for (const hole of rules.segments[segment].holes) {
              if (a[key][hole] === null || b[key][hole] === null) break;
              deltas.push(Math.sign(b[key][hole] - a[key][hole]));
            }
            const result = calculateNineMatch(deltas, a.name, b.name);
            const done = deltas.length === 9;
            if (done) net += result.winner === 'A' ? result.bets : result.winner === 'B' ? -result.bets : 0;
            rows.push([`${label} ${rules.segments[segment].label}`, deltas.length ? result.finalDisplay : '—',
              done ? esc(result.summary) : `${deltas.length}/9 holes`]);
          }
        }
        const settlement = net === 0 ? 'No money owed' :
          `Team ${esc(net > 0 ? b.name : a.name)} owes Team ${esc(net > 0 ? a.name : b.name)} ${money(Math.abs(net) * stakes)} per man`;
        matches.push(`<article class="quota-box"><h4>Team ${esc(a.name)} vs Team ${esc(b.name)}</h4>
          ${table(['Ball match', 'Bet score', 'Result'], rows)}
          ${complete ? `<p><strong>${settlement}</strong></p>` : ''}</article>`);
      }
    }
    return `<section class="quota-section"><h3>HCP ${gameDisplayName(format)}</h3>
      <p class="help">Full Course HCP · ${money(stakes)} per bet, per player</p>${matches.join('')}</section>`;
  }

  function skinsStandingsMarkup(config, players, complete, holesOpen) {
    const { handicaps, totals, holes, carried } = rules.skinsResults(config.skins, config.course.strokeIndexes, players);
    const leaders = [...players].sort((a, b) => totals[b.id] - totals[a.id] || a.name.localeCompare(b.name));
    return `<section class="quota-section"><h3>HCP Skins</h3>
      <p class="help">${config.skins.ties === 'carry' ? 'Tied holes carry to the next outright winner.' : 'Tied holes award no skin.'}
        ${complete ? '' : 'A hole needs a score from every golfer.'}</p>
      ${table(['Golfer', 'Skins strokes', 'Skins won'], leaders.map(player =>
        [esc(player.name), handicaps[player.id], totals[player.id]]))}
      <details class="quota-box" data-skins-holes ${holesOpen ? 'open' : ''}><summary>Hole-by-hole skins</summary>
        ${table(['Hole', 'Stroke index', 'Winner / status', 'Low net', 'Skins won'], holes.map(hole => [
          hole.hole + 1, hole.strokeIndex,
          hole.status === 'won' ? esc(hole.winner.name) : hole.status === 'pending' ? 'Pending' : hole.carried ? `Tied · ${hole.carried} carried` : 'Tied',
          hole.lowNet ?? '—', hole.won ?? '—'
        ]))}
      </details>
      ${complete && carried ? `<p class="help">Skins unawarded after hole 18: ${carried}</p>` : ''}
    </section>`;
  }

  function settlementMarkup(config, data) {
    const settlement = rules.settlement(config.bets, data);
    if (!settlement) return '<p class="status">Settlement is pending complete scorecards.</p>';
    if (!settlement.bets.length) return '<h3>Settlement</h3><p>No monetary bets were selected.</p>';
    return `<section class="quota-section"><h3>Bet results and settlement</h3>
      ${settlement.bets.map(bet => `<article class="quota-box"><h4>${bet.label}</h4>
        <p>${bet.pot === 0 ? 'All tied · no money owed.' :
          `Winner${bet.winners.length === 1 ? '' : 's'} ${bet.winners.map(entry => esc(entry.name)).join(', ')}`}</p>
        <p>Pot ${money(bet.pot)}${bet.pot ? ` · Winners receive ${money(bet.share)}${bet.remainder ? `–${money(bet.share + 1)}` : ''} each · Others owe ${money(bet.cents)} each` : ''}</p></article>`).join('')}
      ${table(['Golfer', ...settlement.bets.map(bet => bet.label), 'Net'], data.individual.map(p => [
        esc(p.name), ...settlement.bets.map(bet => signedMoney(bet.amounts[p.id])),
        `<strong class="${settlement.net[p.id] > 0 ? 'quota-positive' : settlement.net[p.id] < 0 ? 'quota-negative' : ''}">${signedMoney(settlement.net[p.id])}</strong>`
      ]))}
      <p><strong>Total won ${money(settlement.won)} · Total owed ${money(settlement.lost)}</strong></p></section>`;
  }

  function openEntry(match, team) {
    stopSharedPolling();
    clearTimeout(saveTimer);
    const storageKey = `colonialQuotaDraft:${team.id}`;
    let cached;
    try { cached = JSON.parse(readStorage(storageKey)); } catch { cached = null; }
    const sameScores = cached && JSON.stringify(cached.scores) === JSON.stringify(team.scores) && cached.hole === team.currentHole;
    if (sameScores) {
      writeStorage(storageKey, null);
      cached = null;
    }
    const conflict = Boolean(cached && cached.revision !== team.updatedAt);
    roundDraft = {
      match, team, storageKey, captainToken: sharedSession.captains[team.id],
      hole: cached?.hole ?? team.currentHole, scores: cached?.scores ?? team.scores.map(row => [...row]),
      revision: cached?.revision ?? team.updatedAt, dirty: Boolean(cached), conflict, locked: false,
      status: conflict ? 'A different saved card exists. Reload the server card to resume.' : 'Scores saved'
    };
    showPanel(entryPanel);
    renderEntry();
    window.scrollTo(0, 0);
    if (cached && !conflict) queueSave(roundDraft);
  }

  function saveLocally(draft) {
    return writeStorage(draft.storageKey, JSON.stringify({ hole: draft.hole, scores: draft.scores, revision: draft.revision }));
  }

  function status(draft, message) {
    draft.status = message;
    if (draft !== roundDraft) return;
    for (const panel of [entryPanel, cardPanel]) {
      const target = panel.querySelector('[data-score-status]');
      if (target) target.textContent = message;
    }
  }

  function editDraft() {
    roundDraft.dirty = true;
    const saved = saveLocally(roundDraft);
    status(roundDraft, saved ? 'Saving scores…' : 'Saving scores. Local device storage is unavailable.');
    queueSave(roundDraft);
  }

  function queueSave(draft) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      await flush(draft);
      if (draft === roundDraft && draft.conflict && !entryPanel.classList.contains('hidden')) renderEntry();
    }, 260);
  }

  function scorePayload(draft, action) {
    return {
      action, code: draft.match.code, teamId: draft.team.id, slotNumber: draft.team.slotNumber,
      captainToken: draft.captainToken, scores: draft.scores, currentHole: draft.hole, revision: draft.revision
    };
  }

  async function flush(draft) {
    if (draft.conflict || draft.locked) return false;
    if (activeSave?.draft === draft) {
      if (!await activeSave.promise) return false;
      return flush(draft);
    }
    if (!draft.dirty) return true;
    const promise = (async () => {
      draft.dirty = false;
      try {
        const { team } = await sharedApi(scorePayload(draft, 'update'));
        draft.revision = team.updatedAt;
        if (draft.dirty) saveLocally(draft);
        else {
          writeStorage(draft.storageKey, null);
          status(draft, 'Scores saved');
        }
        return true;
      } catch (error) {
        draft.dirty = true;
        draft.conflict = /changed elsewhere|confirmed and locked/.test(error.message);
        const local = saveLocally(draft);
        status(draft, `${error.message} ${local ? 'Draft kept on this device.' : 'Keep this card open and retry.'}`);
        return false;
      }
    })();
    activeSave = { draft, promise };
    const saved = await promise;
    if (activeSave?.promise === promise) activeSave = null;
    return saved && (!draft.dirty || await flush(draft));
  }

  function setScore(index, score) {
    const draft = roundDraft;
    if (draft.conflict || draft.locked) return;
    if (draft.scores[index][draft.hole] === score) return;
    draft.scores[index][draft.hole] = score;
    editDraft();
    renderEntry();
    const selector = score === null ? '[data-clear-score]' : score <= 9 ? `[data-gross="${score}"]` : '[data-more-score]';
    entryPanel.querySelector(`[data-quota-player="${index}"] ${selector}`)?.focus({ preventScroll: true });
  }

  function golferCardMeta(player, offLow) {
    return `<div class="quota-golfer-meta help">
      <span>${esc(player.tee)}</span><span>Index ${rules.formatIndex(player.index)}</span>
      <span>HCP ${courseHandicapText(player.courseHandicap)}</span>
      <span title="Strokes off the lowest Course HCP">Adj HCP ${offLow}</span>
    </div>`;
  }

  function renderEntry() {
    const draft = roundDraft;
    const config = draft.match.quota;
    const par = config.course.pars[draft.hole];
    const strokesOffLow = rules.skinsHandicaps(config.teams.flat());
    const entered = draft.scores.reduce((sum, row) => sum + row.filter(v => v !== null).length, 0);
    const complete = entered === draft.scores.length * 18;
    const holePoints = draft.scores.map(row => rules.scorePoints(row[draft.hole], par));
    entryPanel.innerHTML = `
      <div class="review-head"><div><p class="eyebrow">Match ${draft.match.code} · Quota</p>
      <h2>${esc(groupName(draft.team))}</h2><p class="help">${entered}/${draft.scores.length * 18} scores entered</p></div>
      ${button('Save &amp; exit', 'data-quota-exit')}</div>
      ${draft.conflict ? `<p class="status" data-score-status role="status">${esc(draft.status)}</p>
        ${button('Reload saved scores', 'data-reload-card', true)}` : `
        <div class="live-hole-nav">${button('‹', `data-hole-step="-1" aria-label="Previous hole" ${draft.hole === 0 ? 'disabled' : ''}`)}
          <label><strong>Hole ${draft.hole + 1} · Par ${par}</strong>
            <select data-hole-select aria-label="Jump to hole">${draft.match.quota.course.pars.map((_, i) =>
              `<option value="${i}" ${draft.hole === i ? 'selected' : ''}>${i + 1}${draft.scores.every(row => row[i] !== null) ? ' ✓' : ''}</option>`).join('')}</select></label>
          ${button('›', `data-hole-step="1" aria-label="Next hole" ${draft.hole === 17 ? 'disabled' : ''}`)}</div>
        <div class="live-entry-players">${draft.team.playerNames.map((name, index) => {
          const current = draft.scores[index][draft.hole];
          const player = config.teams[draft.team.slotNumber - 1][index];
          const strokeIndex = config.course.strokeIndexes?.[draft.hole];
          const skinsStrokes = config.skins ? rules.strokesOnHole(strokesOffLow[player.id], strokeIndex) : 0;
          const ballStrokes = config.ball ? rules.strokesOnHole(player.courseHandicap, strokeIndex) : 0;
          return `<article class="quota-player" data-quota-player="${index}">
            <div class="quota-player-head"><strong>${esc(name)}</strong>
              <span>${current === null ? '— pts' : `${current} strokes · ${holePoints[index]} pts`}</span></div>
            ${golferCardMeta(player, strokesOffLow[player.id])}
            ${config.skins ? `<div class="help"><small>Skins strokes: ${skinsStrokes} · Net: ${current === null ? '—' : current - skinsStrokes}</small></div>` : ''}
            ${config.ball ? `<div class="help"><small>Ball strokes: ${ballStrokes} · Net: ${current === null ? '—' : current - ballStrokes}</small></div>` : ''}
            <div class="quota-score-buttons">${Array.from({ length: 9 }, (_, i) => i + 1).map(gross =>
              button(gross, `data-gross="${gross}" aria-label="${esc(name)} score ${gross}" aria-pressed="${current === gross}"`, current === gross)).join('')}
              ${button('10+', 'data-more-score aria-label="Enter 10 or more strokes"', (current ?? 0) >= 10)}
              ${button('Clear', 'data-clear-score aria-label="Clear score"')}</div>
            <form class="quota-actions hidden" data-more-form><label class="field"><span>Gross score (10–999)</span>
              <input type="number" name="gross" inputmode="numeric" required min="10" max="999" step="1" value="${(current ?? 0) >= 10 ? current : ''}"></label>
              <button class="primary" type="submit">Set score</button></form></article>`;
        }).join('')}</div>
        <p class="quota-hole-total"><strong>Group points ${holePoints.reduce((sum, points) => sum + (points ?? 0), 0)}</strong>
          ${holePoints.includes(null) ? ' · hole in progress' : ''}</p>
        <div class="quota-actions">
          ${button('Review scorecard', 'data-review-card', true)}
          ${button('Next hole', `data-hole-step="1" ${draft.hole === 17 ? 'disabled' : ''}`)}</div>
        ${complete ? '<p class="help">All scores entered. Review and confirm to lock this card.</p>' : ''}
        <p class="status" data-score-status role="status">${esc(draft.status)}</p>`}`;
    entryPanel.querySelector('[data-quota-exit]').onclick = async event => {
      event.currentTarget.disabled = true;
      await exitEntry(draft);
      if (!entryPanel.classList.contains('hidden')) renderEntry();
    };
    if (draft.conflict) {
      entryPanel.querySelector('[data-reload-card]').onclick = async () => {
        if (!window.confirm('Discard this device’s pending edits and load the saved scorecard?')) return;
        writeStorage(draft.storageKey, null);
        await dashboard();
      };
      return;
    }

    const jump = hole => {
      draft.hole = hole;
      editDraft();
      renderEntry();
    };
    entryPanel.querySelector('[data-hole-select]').onchange = event => jump(Number(event.target.value));
    entryPanel.querySelectorAll('[data-hole-step]').forEach(control => {
      control.onclick = () => jump(draft.hole + Number(control.dataset.holeStep));
    });
    entryPanel.querySelectorAll('[data-quota-player]').forEach(item => {
      const index = Number(item.dataset.quotaPlayer);
      item.querySelectorAll('[data-gross]').forEach(control => {
        control.onclick = () => setScore(index, Number(control.dataset.gross));
      });
      item.querySelector('[data-clear-score]').onclick = () => setScore(index, null);
      const more = item.querySelector('[data-more-form]');
      item.querySelector('[data-more-score]').onclick = () => {
        more.classList.toggle('hidden');
        if (!more.classList.contains('hidden')) more.elements.gross.focus();
      };
      more.onsubmit = event => {
        event.preventDefault();
        setScore(index, Number(more.elements.gross.value));
      };
    });
    entryPanel.querySelector('[data-review-card]').onclick = () => showCard(draft.match, { ...draft.team, scores: draft.scores }, true);
  }

  async function dashboard() {
    sharedTeams.replaceChildren();
    sharedMatchMessage.textContent = 'Loading shared scores…';
    showPanel(sharedMatchPanel);
    await refreshSharedMatch().catch(() => {});
    if (sharedSession && !sharedMatchIsComplete()) startSharedPolling();
    window.scrollTo(0, 0);
  }

  async function exitEntry(draft) {
    clearTimeout(saveTimer);
    if (!await flush(draft) && draft.dirty) {
      if (!saveLocally(draft)) return;
      if (!window.confirm('Scores are pending on this device. Exit and resume later?')) return;
    }
    await dashboard();
  }

  function showCard(match, team, reviewing) {
    const group = match.quota.teams[team.slotNumber - 1];
    const strokesOffLow = rules.skinsHandicaps(match.quota.teams.flat());
    const data = rules.results({ ...match.quota, teams: [group] }, [{ ...team, slotNumber: 1 }]);
    const complete = data.individual.every(p => !p.points.includes(null));
    cardPanel.innerHTML = `<div class="review-head"><div><p class="eyebrow">Match ${match.code} · Quota</p>
      <h2>${esc(groupName(team))} scorecards</h2></div>
      ${button(reviewing ? 'Edit scores' : 'Back', 'data-card-back')}</div>
      ${data.individual.map(p => `<section class="quota-section"><h3>${esc(p.name)}</h3>
        ${golferCardMeta(p, strokesOffLow[p.id])}
        ${table(['Segment', 'Gross', 'Quota', 'Points', 'Result'], Object.entries(rules.segments).map(([segment, value]) => {
          const result = rules.segmentResult(p, segment);
          const done = result.completed === value.holes.length;
          return [value.label, result.gross ?? '—', result.quota, result.completed ? result.earned : '—',
            done ? colored(result.result) : `${result.completed}/${value.holes.length} holes`];
        }))}
        ${['front', 'back'].map(segment => {
          const { label, holes } = rules.segments[segment];
          return table([label, ...holes.map(i => i + 1)], [
            ['Par', ...holes.map(i => match.quota.course.pars[i])],
            ['Gross', ...holes.map(i => p.scores[i] ?? '—')],
            ['Points', ...holes.map(i => p.points[i] ?? '—')]
          ]);
        }).join('')}
      </section>`).join('')}
      <h3>Group totals</h3>
      ${table(['Segment', 'Quota', 'Points', 'Result'], Object.entries(rules.segments).map(([segment, value]) => {
        const t = data.team[0];
        const holes = value.holes.filter(hole => t.points[hole] !== null);
        const result = rules.segmentResult(t, segment, holes);
        const earned = value.holes.reduce((sum, hole) => sum + data.individual.reduce((total, p) => total + (p.points[hole] ?? 0), 0), 0);
        return [value.label, result.quota, earned, holes.length === value.holes.length ? colored(result.result) : `${holes.length}/${value.holes.length} holes`];
      }))}
      ${reviewing ? `<div class="quota-box">
        ${button('Confirm and lock scores', `data-quota-confirm ${complete ? '' : 'disabled'}`, true)}
        <p class="status" data-score-status role="status">${complete ? '' : 'Enter all 18 scores for each golfer to confirm.'}</p></div>` : ''}`;
    showPanel(cardPanel);
    window.scrollTo(0, 0);
    const back = cardPanel.querySelector('[data-card-back]');
    back.onclick = () => {
      if (reviewing) { showPanel(entryPanel); renderEntry(); window.scrollTo(0, 0); }
      else if (sharedMatchIsComplete()) renderMatch(sharedState);
      else dashboard();
    };
    if (!reviewing) return;
    const control = cardPanel.querySelector('[data-quota-confirm]');
    control.onclick = async () => {
      const draft = roundDraft;
      control.disabled = back.disabled = true;
      clearTimeout(saveTimer);
      try {
        if (!await flush(draft)) return;
        await sharedApi(scorePayload(draft, 'confirm'));
        draft.locked = true;
        writeStorage(draft.storageKey, null);
        await dashboard();
      } catch (error) {
        draft.conflict = /changed elsewhere|confirmed and locked/.test(error.message);
        status(draft, error.message);
      } finally {
        back.disabled = false;
        control.disabled = !complete || draft.conflict || draft.locked;
      }
    };
  }

  return { panels: [setupPanel, entryPanel, cardPanel], openSetup, openRosterLink, renderMatch };
})();
