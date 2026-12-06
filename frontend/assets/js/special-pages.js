(() => {
  const {requestJson, getLocalMovies, movieUrl, card, poster, escapeHtml} = Group20;
  const page = document.body.dataset.page;
  const results = document.querySelector('#feature-results');

  async function showReviews() {
    const [feed, movies] = await Promise.all([requestJson('/api/reviews'), getLocalMovies()]);
    const byId = new Map(movies.map(movie => [movie.id, movie]));
    const cards = feed.items.flatMap(review => {
      const movie = byId.get(review.movieId);
      if (!movie) return [];
      return `<article class="feature-review">${poster(movie)}<div>
        <h2><a href="comments.html?movieId=${movie.id}">${escapeHtml(movie.title)}的短评</a></h2>
        <p class="muted">${escapeHtml(review.author)} · ${review.stars} 星</p>
        <p>${escapeHtml(review.content)}</p><a href="${movieUrl(movie)}">影片详情 ›</a>
      </div></article>`;
    });
    results.innerHTML = cards.join('') ||
      '<p>演示社区暂时没有影评。<a href="comments.html?movieId=6">去给《给阿嬷的情书》写短评 ›</a></p>';
  }

  async function showAnnual() {
    const {movies} = await Group20.getMovies({page:1,size:250});
    const year = document.querySelector('#annual-year');
    const years = [...new Set(movies.map(movie => movie.year))].sort((a,b) => b-a);
    const requested = Number(new URLSearchParams(location.search).get('year'));
    if (requested >= 1900 && requested <= 2100 && !years.includes(requested)) {
      years.push(requested);
      years.sort((a,b) => b-a);
    }
    year.replaceChildren(...years.map(n => new Option(String(n), String(n))));
    year.value = String(years.includes(requested) ? requested : years[0]);
    const report = page === 'annual-report';
    function draw() {
      const selected = Number(year.value);
      const url = new URL(location.href);
      url.searchParams.set('year', String(selected));
      history.replaceState(null, '', url);
      document.querySelector('#annual-peer').href = (report ? 'annual.html' : 'annual-report.html') + '?year=' + selected;
      const entries = movies.filter(movie => movie.year === selected);
      const films = entries.filter(movie => movie.mediaType === 'movie');
      const rated = films.filter(movie => movie.originalRating != null)
        .sort((a,b) => b.originalRating-a.originalRating || a.id-b.id);
      const ranked = '<div class="poster-grid feature-grid">' + rated.slice(0,10).map(movie => card(movie)).join('') + '</div>';
      if (!report) {
        results.innerHTML = rated.length ? ranked : '<p>这个年份暂无有评分的电影样例。请选择其他年份。</p>';
        return;
      }
      const genres = new Map();
      for (const movie of entries) {
        for (const genre of movie.genres) genres.set(genre, (genres.get(genre) || 0) + 1);
      }
      const leading = [...genres].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0], 'zh')).slice(0,5);
      const average = rated.length ? (rated.reduce((sum, movie) => sum+movie.originalRating,0)/rated.length).toFixed(1) : '—';
      results.innerHTML = `<dl class="annual-stats"><div><dt>电影</dt><dd>${films.length}</dd></div>
        <div><dt>剧集</dt><dd>${entries.length-films.length}</dd></div>
        <div><dt>有评分的电影</dt><dd>${rated.length}</dd></div><div><dt>电影平均分</dt><dd>${average}</dd></div></dl>` +
        (entries.length ? '<h2>常见类型</h2><ul>' + leading.map(([genre,count]) => '<li>' + escapeHtml(genre) + ' · ' + count + ' 条</li>').join('') + '</ul>' :
          '<p>这个年份暂无样例数据。</p>') +
        (rated.length ? '<h2>本年高分电影</h2>' + ranked : '');
    }
    year.addEventListener('change', draw);
    draw();
  }

  async function render() {
    try {
      if (page === 'reviews') await showReviews();
      else await showAnnual();
    } catch {
      const message = document.createElement('p');
      message.textContent = '载入失败，请确认本地服务运行后重试。';
      const retry = document.createElement('button');
      retry.textContent = '重试';
      retry.onclick = () => { retry.disabled = true; render(); };
      results.replaceChildren(message,retry);
    }
  }
  render();
})();
