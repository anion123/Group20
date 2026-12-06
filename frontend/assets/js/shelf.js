(async () => {
  const {requestJson,loginHere,getLocalMovies,card} = Group20;
  const grid = document.querySelector('#shelf');
  try {
    const [marks,catalogue] = await Promise.all([requestJson('/api/me/films'),getLocalMovies()]);
    function show(kind) {
      const ids = new Set(marks.filter(mark => mark.status === kind).map(mark => mark.id));
      grid.innerHTML = catalogue.filter(movie => ids.has(movie.id)).map(movie => card(movie)).join('') ||
        '<p>暂无标记，去<a href="explore.html">选电影</a>。</p>';
      document.querySelectorAll('[data-kind]').forEach(b => b.classList.toggle('active',b.dataset.kind===kind));
    }
    document.querySelector('#shelf-filter').onclick = event => {
      if (event.target.dataset.kind) show(event.target.dataset.kind);
    };
    show('WANT');
  } catch(error) { if (error.status===401) loginHere(); else grid.textContent=error.message; }
})();
