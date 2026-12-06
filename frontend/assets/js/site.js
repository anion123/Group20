/* Group20 共用前端：B 的 /api 接口可用时优先读取接口，未启动时使用明确标注的本地展示数据。 */
(() => {
  const page = document.body.dataset.page;
  const $ = (selector) => document.querySelector(selector);
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const movieUrl = (movie) => `movie.html?id=${encodeURIComponent(movie.id)}`;
  const palette = ['#1e526d,#172431','#a0453d,#251928','#52643b,#202c2f','#a3733c,#3c2934','#2c6781,#162c46','#886857,#233944','#724a6e,#24283c'];
  const artStyle = (movie) => `background:linear-gradient(155deg,${palette[Number(movie.id) % palette.length]})`;
  function cover(movie) {
    const id = Number(movie.id);
    if (!Number.isSafeInteger(id) || id < 1) return null;
    return /^\/assets\/posters\/[a-z0-9-]+\.jpg$/i.test(movie.posterUrl) ? movie.posterUrl.slice(1) : 'assets/posters/' + (id === 211 ? 203 : id) + '.jpg';
  }
  function poster(movie, className = '') {
    const image = cover(movie);
    const title = escapeHtml(movie.title);
    return '<a class="poster-art ' + className + (image ? ' photographic' : '') + '" style="' + artStyle(movie) + '" href="' + movieUrl(movie) + '" aria-label="' + title + '">' +
      (image ? '<img loading="lazy" src="' + image + '" alt="' + title + '">' : '<span>' + title + '</span>') + '</a>';
  }
  const rating = (movie) => movie.originalRating == null ? '<span class="muted">暂无评分</span>' : `<span class="rating">★★★★★ <strong>${escapeHtml(movie.originalRating.toFixed(1))}</strong></span>`;
  const note = '<div class="demo-note">当前显示静态电影样例。启动 Java 服务后可登录、标记和发表短评。</div>';

  function header() {
    if (page === 'login') return;
    const active = (name) => page === name ? ' class="active" aria-current="page"' : '';
    $('#site-header').innerHTML = `<div class="global-bar"><div class="global-inner"><div class="global-links"><a href="https://www.douban.com" target="_blank" rel="noopener">豆瓣</a><a href="https://book.douban.com" target="_blank" rel="noopener">读书</a><a href="index.html">电影</a><a href="https://music.douban.com" target="_blank" rel="noopener">音乐</a><a href="https://www.douban.com/podcast/" target="_blank" rel="noopener">播客</a><a href="https://www.douban.com/location/" target="_blank" rel="noopener">同城</a><a href="https://www.douban.com/group/" target="_blank" rel="noopener">小组</a><a href="https://read.douban.com" target="_blank" rel="noopener">阅读</a><a href="https://douban.fm" target="_blank" rel="noopener">FM</a><a href="https://time.douban.com" target="_blank" rel="noopener">时间</a><a href="https://market.douban.com" target="_blank" rel="noopener">豆品</a></div><div class="account-area"><a href="https://www.douban.com/doubanapp/" target="_blank" rel="noopener">下载豆瓣客户端</a><span id="session-area"><a href="login.html">登录/注册</a></span></div></div></div><div class="site-top"><div class="site-top-inner"><a href="index.html" class="brand">豆瓣电影</a><form id="site-search" class="site-search" action="search.html" method="get"><input name="keyword" type="search" placeholder="搜索电影、电视剧、综艺、影人" aria-label="搜索电影" required><button type="submit" aria-label="搜索">⌕</button></form><a class="year-banner" href="annual.html">Group20<br>年度电影榜单</a></div></div><nav class="site-nav" aria-label="电影导航"><div class="site-nav-inner"><a href="collection.html">我看</a><a href="showing.html"${active('showing')}>影讯&购票</a><a href="explore.html"${active('explore')}>选电影</a><a href="tv.html"${active('tv')}>选剧集</a><a href="chart.html"${active('chart')}>排行榜</a><a href="reviews.html"${active('reviews')}>影评</a><a href="annual.html"${active('annual')}>年度榜单</a><a href="annual-report.html"${active('annual-report')}>年度报告</a></div></nav>`;
    $('#site-footer').innerHTML = '<span>© 2026 Group20 · 豆瓣电影课程项目本地演示</span><span>原站参考：movie.douban.com</span>';
    loadSession();
  }
  async function requestJson(url, options) {
    const response = await fetch(url, {...options, credentials: 'same-origin'});
    let data = null;
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) {
      const error = new Error(data?.message || `请求失败 (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return data;
  }
  async function loadSession() {
    const area = $('#session-area');
    if (!area) return;
    const current = await currentUser().catch(() => null);
    if (!current) return;
    area.innerHTML = `<span>${escapeHtml(current.displayName)}</span> <button id="logout-button" type="button">退出</button>`;
    $('#logout-button').addEventListener('click', async () => {
      try { await requestJson('/api/session', {method:'DELETE'}); location.reload(); }
      catch (_) { alert('退出失败，请重试。'); }
    });
  }
  async function currentUser() {
    try { return (await requestJson('/api/session')).user; }
    catch (error) { if (error.status === 401) return null; throw error; }
  }
  function loginHere() {
    location.href = `login.html?next=${encodeURIComponent(location.pathname.split('/').pop() + location.search)}`;
  }
  async function markMovie(id, value) {
    const path = `/api/movies/${encodeURIComponent(id)}/status`;
    const {status} = await requestJson(path);
    return requestJson(path, {method:'PUT', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({status:status === value ? null : value})});
  }
  function updateMarkButtons(container, status) {
    container.querySelectorAll('[data-status]').forEach((button) => {
      const active = button.dataset.status === status;
      button.setAttribute('aria-pressed', active);
      button.textContent = (active ? '已' : '') + (button.dataset.status === 'WANT' ? '想看' : '看过');
    });
  }
  const markButtons = (id) => ['WANT','WATCHED'].map((status) =>
    '<button type="button" aria-pressed="false" data-status="' + status + '" data-id="' + id + '">' +
    (status === 'WANT' ? '想看' : '看过') + '</button>').join('');

  function bindMarks(container, onChange = () => {}) {
    const statuses = new Map();
    const markGroup = '.top-actions, .search-actions, .chart-actions';
    container.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-status]');
      if (!button) return;
      const group = button.closest(markGroup);
      const id = button.dataset.id;
      group.querySelectorAll('button').forEach((item) => { item.disabled = true; });
      try {
        const {status} = await markMovie(id, button.dataset.status);
        statuses.set(id, status);
        container.querySelectorAll(markGroup).forEach((controls) => {
          if (controls.querySelector('button').dataset.id === id) updateMarkButtons(controls, status);
        });
        onChange();
      } catch (error) {
        if (error.status === 401) loginHere();
        else alert(error.message);
      } finally {
        group.querySelectorAll('button').forEach((item) => { item.disabled = false; });
      }
    });
    return async () => {
      if (!(await currentUser())) return;
      await Promise.all([...container.querySelectorAll(markGroup)].map(async (group) => {
        const id = group.querySelector('button').dataset.id;
        if (!statuses.has(id)) {
          const {status} = await requestJson('/api/movies/' + encodeURIComponent(id) + '/status');
          if (!statuses.has(id)) statuses.set(id, status);
        }
        updateMarkButtons(group, statuses.get(id));
      }));
    };
  }

  let localMovies = null;
  async function getLocalMovies() {
    if (!localMovies) localMovies = (await requestJson('assets/data/demo-movies.json')).filter(movie => movie.id !== 211);
    return localMovies;
  }
  async function getMovies(params = {}) {
    const search = new URLSearchParams(params);
    try {
      const data = await requestJson(`/api/movies?${search}`);
      return {movies: data.items, total:data.total, demo:false};
    } catch (error) {
      if (error.status && error.status !== 404) throw error;
      const movies = await getLocalMovies();
      let items = [...movies];
      if (params.chart === 'new') items = items.filter((movie) => movie.newChartRank != null).sort((a,b) => a.newChartRank - b.newChartRank);
      if (params.chart === 'top250' || params.sort === 'rank') items = items.filter(movie => movie.rank != null);
      if (params.sort === 'rank') items.sort((a,b) => a.rank-b.rank);
      if (params.sort === 'rating_desc') items.sort((a,b) => (b.originalRating ?? -1)-(a.originalRating ?? -1));
      if (params.sort === 'year_desc') items.sort((a,b) => b.year-a.year);
      return {movies:items,total:items.length,demo:true};
    }
  }
  async function getMovie(id) {
    try { return {movie:await requestJson(`/api/movies/${encodeURIComponent(id)}`),demo:false}; }
    catch (error) {
      if (error.status && error.status !== 404) throw error;
      // B 的接口存在但电影编号无效时，应展示真实 404，而不是静态样例。
      if (error.status === 404) {
        try { await requestJson('/api/movies?page=1&size=1'); throw error; }
        catch (probe) { if (probe === error) throw error; if (probe.status && probe.status !== 404) throw probe; }
      }
      const movie = (await getLocalMovies()).find((item) => String(item.id) === String(id));
      if (!movie) throw new Error('没有找到这部电影。');
      return {movie,demo:true};
    }
  }
  function card(movie, showing = false) {
    return `<article class="poster-card">${poster(movie)}<a class="poster-title" href="${movieUrl(movie)}">${escapeHtml(movie.title)}</a><div class="poster-meta">${movie.originalRating == null ? '暂无评分' : `★ ${escapeHtml(movie.originalRating.toFixed(1))}`}</div>${showing ? `<a class="poster-action" href="showing.html?film=${movie.id}">选座购票</a>` : ''}</article>`;
  }
  function rankList(items) { return items.map((movie) => `<li><a href="${movieUrl(movie)}">${escapeHtml(movie.title)}</a></li>`).join(''); }

  async function renderHome() {
    const {movies,demo} = await getMovies({page:1,size:250});
    const all = movies.length ? movies : await getLocalMovies();
    const local = await getLocalMovies();
    const showing = local.filter((movie) => movie.releaseStatus === 'showing' && movie.mediaType === 'movie').slice(0,10);
    const popular = [...all].filter((movie) => movie.year >= 2025 && movie.mediaType !== 'tv' && movie.releaseStatus !== 'upcoming').sort((a,b) => (b.originalRating || 0)-(a.originalRating || 0));
    if (demo) $('.main-column').insertAdjacentHTML('afterbegin', note);
    let showingIndex = 0;
    const drawShowing = () => {
      $('#showing-grid').innerHTML = showing.slice(showingIndex*5, showingIndex*5+5).map((movie) => card(movie,true)).join('') || '<p>暂时没有正在热映的演示电影。</p>';
      $('#showing-page').textContent = `${showingIndex+1} / ${Math.max(1,Math.ceil(showing.length/5))}`;
    };
    drawShowing();
    document.querySelectorAll('[data-rotate="showing"]').forEach((button) => button.addEventListener('click', () => { showingIndex = (showingIndex + Number(button.dataset.dir) + Math.max(1,Math.ceil(showing.length/5))) % Math.max(1,Math.ceil(showing.length/5)); drawShowing(); }));
    const drawPopular = (filter) => {
      const filtered = filter === 'all' ? popular : popular.filter((movie) => filter === '2026' ? movie.year >= 2026 : movie.region === filter);
      $('#popular-grid').innerHTML = filtered.slice(0,10).map((movie) => card(movie)).join('') || '<p>此分类暂无电影。</p>';
    };
    drawPopular('all');
    $('#home-tv-grid').innerHTML = local.filter((movie) => movie.mediaType === 'tv').slice(0,10).map((movie) => card(movie)).join('');
    document.querySelectorAll('[data-home-tv]').forEach(button => button.onclick = () => {
      const kind = button.dataset.homeTv;
      document.querySelectorAll('[data-home-tv]').forEach(item => item.classList.toggle('active',item===button));
      $('#home-tv-grid').innerHTML = local.filter(item => item.mediaType==='tv' && (!kind || item.genres.includes(kind)))
        .slice(0,10).map(item => card(item)).join('');
    });
    document.querySelectorAll('[data-home-filter]').forEach((button) => button.addEventListener('click', () => { document.querySelectorAll('[data-home-filter]').forEach((tab) => tab.classList.remove('active')); button.classList.add('active'); drawPopular(button.dataset.homeFilter); }));
    $('#weekly-list').innerHTML = rankList(popular.slice(0,10));
  }
  async function renderChart() {
    const [{movies,demo},{movies:top}] = await Promise.all([getMovies({chart:'new',page:1,size:10}),getMovies({sort:'rank',page:1,size:8})]);
    if (demo) $('.main-column').insertAdjacentHTML('afterbegin', note);
    $('#chart-list').innerHTML = movies.length ? movies.map((movie) => `<article class="chart-item">${poster(movie)}<div class="chart-info"><a href="${movieUrl(movie)}">${escapeHtml(movie.title)}${movie.originalTitle ? ` / ${escapeHtml(movie.originalTitle)}` : ''}</a><p>${escapeHtml(movie.year)} / ${escapeHtml(movie.region)} / ${escapeHtml(movie.genres.join(' · '))} / ${escapeHtml(movie.director)}<br>${escapeHtml(movie.synopsis)}</p>${rating(movie)}<div class="chart-actions">${markButtons(movie.id)}</div></div></article>`).join('') : '<p>新片榜暂无数据，请等待 B 导入电影数据。</p>';
    $('#chart-weekly').innerHTML = movies.map(movie => `<li><a href="${movieUrl(movie)}">${escapeHtml(movie.title)}</a><span class="chart-actions">${markButtons(movie.id)}</span></li>`).join('');
    const boxOffice = ['哥斯拉-0.0','戴帽子的猫','鼓手男孩','一切如你所见','罗摩衍那：传奇崛起','泥面人','荒野丛林','野马九号','编个丈夫','吉米'];
    $('#box-office').innerHTML = boxOffice.map(title => '<li><a href="search.html?keyword='+encodeURIComponent(title)+'">'+escapeHtml(title)+'</a></li>').join('');
    $('#top-mini').innerHTML = top.slice(0,8).map((movie) => '<div>' + card(movie) + '<div class="chart-actions">' + markButtons(movie.id) + '</div></div>').join('');
    const restore = bindMarks($('.chart-layout'));
    restore().catch((error) => console.warn(error.message));
  }
  async function movieProfile(movie) {
    const profiles = await requestJson('assets/data/movie-details.json').catch(() => ({}));
    const details = profiles[movie.id === 211 ? 203 : movie.id] || {};
    const director = details.director || (movie.director && !/暂无|待补充/.test(movie.director) ? movie.director : '待核实');
    const synopsis = details.synopsis || (movie.synopsis && !/待后端|暂无剧情/.test(movie.synopsis) ? movie.synopsis : '');
    const backdrop = [movie.year, movie.region, movie.genres.join(' / ')].filter(Boolean).join(' · ');
    return {
      director, synopsis, backdrop,
      cast: details.cast || [],
      source: details.source || '',
      gallerySource: details.gallerySource || '',
      cover: cover(movie),
      still: movie.id === 6 ? 'assets/posters/stills6.jpg' : ''
    };
  }

  async function renderMovie() {
    const id = new URLSearchParams(location.search).get('id') || '6';
    try {
      const {movie,demo} = await getMovie(id);
      document.title = `${movie.title} · 豆瓣电影 Group20 本地演示`;
      const profile = await movieProfile(movie);
      const facts = [['导演',profile.director],['类型',movie.genres.join(' / ')],['制片国家/地区',movie.region],['上映年份',movie.year],['原名',movie.originalTitle || '—']];
      const photo = (url, title) => `<button type="button" data-photo="${escapeHtml(url)}"><img src="${escapeHtml(url)}" alt="${title}"></button>`;
      const commentsUrl = `comments.html?movieId=${encodeURIComponent(movie.id)}`;
      const source = profile.source ? `<p><a href="${escapeHtml(profile.source)}" rel="noreferrer" target="_blank">查看片方或电影节资料 ↗</a></p>` : '';
      const galleryLink = profile.gallerySource ? `<p><a href="${escapeHtml(profile.gallerySource)}" rel="noreferrer" target="_blank">查看官方发布的剧照 ↗</a></p>` : '';
      $('#movie-content').innerHTML = `${demo ? note : ''}
        <h1 class="movie-title">${escapeHtml(movie.title)} <span>(${escapeHtml(movie.year)})</span></h1>
        <div class="movie-summary">${poster(movie)}
          <div class="movie-facts">${facts.map(([key,value]) => `<div><b>${key}: </b>${escapeHtml(value)}</div>`).join('')}</div>
          <div class="movie-score">豆瓣评分<div class="score-number">${movie.originalRating == null ? '—' : escapeHtml(movie.originalRating.toFixed(1))}</div><div class="score-stars">★★★★★</div><small>原站评分快照，仅供页面展示</small></div>
        </div>
        <div class="movie-actions"><button data-status="WANT" aria-pressed="false" type="button">想看</button><button data-status="WATCHED" aria-pressed="false" type="button">看过</button><span class="action-status" id="movie-status" role="status">尚未标记</span></div>
        <section class="movie-section"><h2>${escapeHtml(movie.title)}的剧情简介 · · · · · ·</h2>
          ${profile.synopsis ? `<p>${escapeHtml(profile.synopsis)}</p>` : `<p>${escapeHtml(profile.backdrop)}</p><p class="muted">剧情简介待核实。</p>`}
        </section>
        <section class="movie-section"><h2>演职员 · · · · · ·</h2>
          ${movie.id === 6 ? '<img class="cast-strip" src="assets/posters/cast6.jpg" alt="导演及主演">' : ''}
          <p>导演：${escapeHtml(profile.director)}</p>
          <p>主演：${profile.cast.length ? escapeHtml(profile.cast.join('、')) : '待核实'}</p>
        </section>
        <section class="movie-section"><h2>海报与剧照 · · · · · ·</h2>
          <div class="gallery">${profile.cover ? photo(profile.cover,'查看大海报') : ''}${profile.still ? photo(profile.still,'查看电影剧照') : ''}</div>
          ${profile.still ? '' : galleryLink || '<p class="muted">暂无可离线查看的剧照。</p>'}${profile.source === profile.gallerySource ? '' : source}
        </section>
        <section class="movie-section"><h2>喜欢这部电影的人也喜欢 · · · · · ·</h2><div id="movie-recommendations" class="poster-grid"></div></section>
        <section class="movie-section"><h2>${escapeHtml(movie.title)}的短评 · · · · · · <a id="review-count-link" href="${commentsUrl}">全部短评 ›</a></h2><div id="review-preview" class="review-line"></div></section>`;
      document.querySelectorAll('[data-photo]').forEach(button => button.onclick = () => {
        const box = MovieDialogs.dialog(movie.title);
        const image = document.createElement('img');
        image.src = button.dataset.photo;
        image.alt = movie.title;
        image.className = 'large-photo';
        box.querySelector('section').append(image);
      });
      const related = (await getLocalMovies()).filter(item => item.id !== movie.id && item.mediaType === movie.mediaType).sort((a,b) => b.genres.filter(g=>movie.genres.includes(g)).length - a.genres.filter(g=>movie.genres.includes(g)).length);
      $('#related-movies').innerHTML = related.slice(0,8).map((item) => card(item)).join('');
      $('#movie-recommendations').innerHTML = related.slice(0,5).map((item) => card(item)).join('');
      const actions = $('.movie-actions');
      const statusLabel = $('#movie-status');
      const displayStatus = (status) => {
        updateMarkButtons(actions, status);
        statusLabel.textContent = status === 'WANT' ? '已标记：想看' : status === 'WATCHED' ? '已标记：看过' : '尚未标记';
        statusLabel.className = 'action-status';
      };
      try {
        const data = await requestJson(`/api/movies/${encodeURIComponent(movie.id)}/status`);
        displayStatus(data.status);
      } catch (error) {
        statusLabel.textContent = error.status === 401 ? '请登录后标记' : '观影状态暂不可用';
      }
      const buttons = actions.querySelectorAll('[data-status]');
      actions.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-status]');
        if (!button) return;
        buttons.forEach((item) => { item.disabled = true; });
        try {
          displayStatus((await markMovie(movie.id, button.dataset.status)).status);
        } catch (error) {
          if (error.status === 401) loginHere();
          else {
            statusLabel.textContent = error.message;
            statusLabel.className = 'action-status status-error';
          }
        } finally {
          buttons.forEach((item) => { item.disabled = false; });
        }
      });
      let reviewRequest = 0;
      async function refreshReviews() {
        const revision = ++reviewRequest;
        try {
          const result = await requestJson(`/api/movies/${encodeURIComponent(movie.id)}/reviews?page=1&size=3`, {cache:'no-store'});
          if (revision !== reviewRequest) return;
          $('#review-count-link').textContent = '全部 ' + result.total + ' 条 ›';
          $('#review-preview').innerHTML = result.items.map(review => `<div class="review-line"><a href="${commentsUrl}">${escapeHtml(review.author)}</a> <span class="rating">${'★'.repeat(Math.max(1,Math.min(5,review.stars)))}</span><p>${escapeHtml(review.content)}</p></div>`).join('') || '暂无短评';
        } catch (error) {
          if (revision === reviewRequest && !$('#review-preview').hasChildNodes()) $('#review-preview').textContent = error.message;
        }
      }
      refreshReviews();
      window.addEventListener('pageshow', (event) => { if (event.persisted) refreshReviews(); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshReviews(); });
      window.addEventListener('storage', (event) => {
        if (event.key === 'group20-review-changed' && event.newValue?.startsWith(id + ':')) refreshReviews();
      });
      window.setInterval(() => { if (!document.hidden) refreshReviews(); }, 5000);
    } catch (error) {
      $('#movie-content').innerHTML = `<div class="error-box"><h1>没有找到这部电影</h1><p>${escapeHtml(error.message)}</p><a href="index.html">返回首页</a></div>`;
    }
  }
  function renderLogin() {
    let mode = 'password';
    const tabs = document.querySelectorAll('[data-login-tab]');
    tabs.forEach((tab) => tab.addEventListener('click', () => {
      mode = tab.dataset.loginTab;
      $('#get-code').hidden = mode !== 'sms';
      $('#password').value = '';
      tabs.forEach((item) => item.classList.toggle('active', item === tab));
      $('#username-label').textContent = mode === 'sms' ? '演示账号' : '用户名';
      $('#password-label').textContent = mode === 'sms' ? '验证码' : '密码';
      $('#username').placeholder = mode === 'sms' ? 'demo1、demo2 或 demo3' : '演示账号用户名';
      $('#password').placeholder = mode === 'sms' ? '验证码' : '密码';
      $('#password').type = mode === 'sms' ? 'text' : 'password';
      $('#login-hint').textContent = mode === 'sms' ? '用组内演示账号领取本地验证码。' : '演示账号 demo1、demo2 或 demo3，密码均为 demo123。';
      $('#login-feedback').textContent = '';
    }));
    $('#get-code').onclick = async () => {
      try {
        const result = await requestJson('/api/session/demo-code',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({username:$('#username').value.trim()})});
        $('#login-feedback').textContent = '本地模拟短信：' + result.code + '（两分钟内有效）';
      } catch(error) { $('#login-feedback').textContent=error.message; }
    };
    $('#login-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const feedback = $('#login-feedback');

      const username = $('#username').value.trim();
      const password = $('#password').value;
      if (!username || !password) { feedback.textContent = '请输入用户名和密码。'; return; }
      const submit = $('.login-submit');
      submit.disabled = true;
      feedback.textContent = '正在登录…';
      try {
        const answer = await MovieDialogs.verify();
        if (!answer) { feedback.textContent = '验证已取消。'; return; }
        const data = await requestJson('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password,...answer,mode:mode === 'sms' ? 'demo-code' : 'password'})});
        if (!data?.user) throw new Error('登录返回数据不完整。');
        const next = new URLSearchParams(location.search).get('next');
        location.href = next && /^(collection|index|showing|tv|chart|movie|top250|explore|search|comments)\.html(?:\?|$)/.test(next) ? next : 'index.html';
      } catch (error) { feedback.textContent = error.status === 401 ? '账号、密码或验证码不正确。' : error.message; }
      finally { submit.disabled = false; }
    });
  }
  async function main() {
    header();
    try {
      if (page === 'home') await renderHome();
      if (page === 'chart') await renderChart();
      if (page === 'movie') await renderMovie();
      if (page === 'login') renderLogin();
    } catch (error) {
      const target = $('.main-column');
      if (target) target.insertAdjacentHTML('afterbegin', `<div class="error-box">页面数据加载失败：${escapeHtml(error.message)}。请通过本地服务打开页面。</div>`);
    }
  }
  window.Group20 = {getMovies,getMovie,getLocalMovies,requestJson,escapeHtml,movieUrl,poster,card,rankList,note,
    currentUser,loginHere,markMovie,updateMarkButtons,markButtons,bindMarks,cover};
  main();
})();
