(async () => {
  const target = document.querySelector('#edition');
  const {getLocalMovies,escapeHtml,movieUrl} = Group20;
  try {
    const all = await getLocalMovies();
    const kind = document.body.dataset.page;
    const films = all.filter(m => m.mediaType==='movie' && m.year<=2025 && m.id!==211);
    const row = m => '<div class="edition-row"><a href="'+movieUrl(m)+'"><img src="'+m.posterUrl+'" alt="">'+escapeHtml(m.title)+'</a>　'+m.year+'　'+m.originalRating+' 分</div>';
    if (kind==='annual') {
      target.innerHTML='<p>截至 2025 年上映的馆藏影片 · 按样例评分排列</p><label>影片地区 <select><option>全部</option></select></label><section></section>';
      const select=target.querySelector('select');
      for(const region of new Set(films.map(m=>m.region))) select.add(new Option(region,region));
      const draw=()=>target.querySelector('section').innerHTML=films.filter(m=>select.value==='全部'||m.region===select.value).sort((a,b)=>b.originalRating-a.originalRating).map(row).join('');
      select.onchange=draw; draw();
    } else if(kind==='report') {
      const genres=new Map();
      films.forEach(m=>m.genres.forEach(g=>genres.set(g,(genres.get(g)||0)+1)));
      target.innerHTML='<h2>2025 馆藏回顾</h2><p>本地样例库中，2025 年及以前上映的电影共 '+films.length+' 条。每部影片可计入多个类型。</p>'+[...genres].sort((a,b)=>b[1]-a[1]).map(([g,n])=>'<p><a href="explore.html?genre='+encodeURIComponent(g)+'">'+escapeHtml(g)+'</a>　<meter min="0" max="'+films.length+'" value="'+n+'"></meter>　'+n+' 条</p>').join('')+'<a href="annual.html">查看年度榜单 ›</a>';
    } else {
      const articles=[[6,'家书里的时间','一封信的意义会随读信的人改变。影片把两地生活放进同一段家庭记忆里，最动人的部分，是后辈终于开始追问那些曾被当作理所当然的往事。'],[1,'等待如何成为行动','从修建图书馆到分享音乐，安迪用细小而持续的行动改变监狱里的日常。希望之所以可信，正因为我们看见了它耗费的时间。'],[5,'名字与成长','千寻的成长始于记住名字，也体现在她学会观察别人真正需要什么。奇幻世界里的每一项工作，都让她离独立更近一步。']];
      target.innerHTML='<p>编辑影评 · 小组原创</p>'+articles.map(([id,title,body])=>'<article id="review-'+id+'" class="edition-row"><h2>'+title+'</h2><p>'+body+'</p><a href="movie.html?id='+id+'">影片详情</a>　<a href="comments.html?movieId='+id+'">参与短评</a></article>').join('');
    }
  } catch(error) {target.textContent=error.message;}
})();
