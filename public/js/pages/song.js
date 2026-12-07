(async function loadSong() {
  initNav();
  const container = document.getElementById('songContent');
  if (!container) return;
  const songId = new URLSearchParams(window.location.search).get('id');
  if (!songId) { container.innerHTML = `<div class="empty">Wimbo haujapatikana. <a href="/explore.html" style="color:var(--ub-green2)">Rudi Explore</a></div>`; return; }
  await requireAuth();
  try {
    const song = await apiGet(`/songs/${encodeURIComponent(songId)}`);
    setPageTitle(song.title);
    const canPlay = Boolean(song.final_mix_url || song.backing_track_url);
    container.innerHTML = `
      <div class="grid-2" style="align-items:start">
        <div class="panel">
          ${song.cover_art_url ? `<img class="card-cover" style="aspect-ratio:1/1;max-height:420px" src="${escapeHtml(song.cover_art_url)}" alt="">` : `<div class="card-cover" style="aspect-ratio:1/1;max-height:420px;display:flex;align-items:center;justify-content:center;font-size:4rem">${GENRE_EMOJI[song.genre]||'🎵'}</div>`}
          <div class="player-shell" style="margin-top:14px">
            ${canPlay ? `<audio id="songAudio" controls src="${escapeHtml(song.final_mix_url || song.backing_track_url)}"></audio>` : `<div class="notice">Ingia ili kusikiliza wimbo huu.</div>`}
          </div>
          <div class="card-actions" style="margin-top:14px">
            <button id="voteBtn" class="btn-secondary">${song.liked ? '▲ Umeshapiga kura' : '△ Piga kura'} (${formatNumber(song.votes_count||0)})</button>
            <button id="bookmarkBtn" class="btn-secondary">${song.bookmarked ? '★ Saved' : '☆ Save'}</button>
            <button id="shareBtn" class="btn-secondary">Share</button>
          </div>
          <div class="card-stats" style="margin-top:12px"><span>▶ ${formatNumber(song.plays_count||0)} plays</span><span>💬 ${formatNumber(song.comments_count||0)} comments</span></div>
        </div>
        <div class="panel">
          <a href="/explore.html" class="text-kijani-light font-mono text-sm no-underline">← Explore</a>
          <h1 style="font-family:Ubuntu,sans-serif;font-size:2.2rem;margin-top:10px;line-height:1.1">${escapeHtml(song.title)}</h1>
          <p class="muted" style="margin-top:8px">by <strong>${escapeHtml(song.user?.username||'creator')}</strong> ${song.user?.region?`• ${escapeHtml(song.user.region)}`:''}</p>
          <div class="meta" style="margin-top:12px"><span class="pill">${escapeHtml(GENRE_LABELS[song.genre]||song.genre)}</span>${(song.keywords||[]).slice(0,4).map(k=>`<span class="pill green">${escapeHtml(k)}</span>`).join('')}</div>
          <div class="divider"></div>
          <p class="eyebrow">Chorus</p>
          <p style="margin-top:8px;white-space:pre-line;line-height:1.9;color:var(--ub-muted)">${escapeHtml(song.lyrics_chorus||'')}</p>
          <div class="divider"></div>
          <p class="eyebrow">Verse</p>
          <p style="margin-top:8px;white-space:pre-line;line-height:1.9;color:var(--ub-muted)">${escapeHtml(song.lyrics_verse||'')}</p>
          ${song.historical_fact ? `<div class="notice" style="margin-top:16px"><strong>Ukweli wa Historia:</strong> ${escapeHtml(song.historical_fact)}</div>` : ''}
        </div>
      </div>

      <div class="panel section">
        <div class="row-between"><h2 style="font-family:Ubuntu,sans-serif;font-size:1.3rem">Maoni</h2><span class="muted2">${formatNumber((song.comments||[]).length)} visible</span></div>
        <div style="margin-top:14px" class="form-stack">
          <textarea id="commentBody" class="input" placeholder="Andika maoni yako..."></textarea>
          <div class="row-between"><span class="help">Kuwa na heshima. Support creators.</span><button id="commentBtn" class="btn-primary btn-sm">Tuma</button></div>
        </div>
        <div class="divider"></div>
        <div id="commentsList" class="list">
          ${(song.comments||[]).length ? song.comments.map(c=>`
            <div class="comment">
              <div class="row-between"><span class="who">${escapeHtml(c.username||'user')}</span><span class="when">${formatDate(c.created_at)}</span></div>
              <div class="body">${escapeHtml(c.body)}</div>
            </div>`).join('') : `<div class="empty">Bado hakuna maoni. Kuwa wa kwanza.</div>`}
        </div>
      </div>`;

    const audio = document.getElementById('songAudio');
    let counted=false;
    audio?.addEventListener('play', async ()=>{ if(counted) return; counted=true; try{ await apiPost(`/songs/${encodeURIComponent(songId)}/play`,{}); }catch{} });

    document.getElementById('voteBtn')?.addEventListener('click', async (e)=>{
      try{
        const r = await apiPost('/vote', { song_id: songId }, true);
        const countMatch = e.target.textContent.match(/\(([\d,]+)\)/);
        const current = countMatch ? Number(countMatch[1].replace(/,/g,'')) : (song.votes_count||0);
        const next = r.voted ? current + 1 : Math.max(0,current-1);
        e.target.textContent = `${r.voted ? '▲ Umeshapiga kura' : '△ Piga kura'} (${formatNumber(next)})`;
        toast(r.voted ? 'Kura imeongezwa' : 'Kura imeondolewa');
      }catch(err){ toast(err.message,'error'); }
    });
    document.getElementById('bookmarkBtn')?.addEventListener('click', async (e)=>{
      try{ const r = await apiPost('/bookmarks', { song_id: songId }, true); e.target.textContent = r.bookmarked ? '★ Saved' : '☆ Save'; toast(r.bookmarked?'Imehifadhiwa':'Imeondolewa kwenye saved'); }
      catch(err){ toast(err.message,'error'); }
    });
    document.getElementById('shareBtn')?.addEventListener('click', ()=> shareLink(song.title, location.href));
    document.getElementById('commentBtn')?.addEventListener('click', async ()=>{
      const body = document.getElementById('commentBody').value.trim();
      if(!body) return toast('Andika maoni kwanza','error');
      try{
        const c = await apiPost(`/songs/${encodeURIComponent(songId)}/comments`, { body }, true);
        const list = document.getElementById('commentsList');
        if(list.querySelector('.empty')) list.innerHTML='';
        list.insertAdjacentHTML('afterbegin', `<div class="comment"><div class="row-between"><span class="who">${escapeHtml(c.username||getCurrentUser()?.username||'you')}</span><span class="when">sasa hivi</span></div><div class="body">${escapeHtml(c.body)}</div></div>`);
        document.getElementById('commentBody').value='';
        toast('Maoni yametumwa');
      }catch(err){ toast(err.message,'error'); }
    });
  } catch (err) {
    console.error(err);
    container.innerHTML = `<div class="empty">Imeshindikana kupakia wimbo. ${escapeHtml(err.message)}</div>`;
  }
})();
