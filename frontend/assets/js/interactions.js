/* Native dialogs support keyboard focus, Escape and return focus to the opener. */
const MovieDialogs = (() => {
  function dialog(title) {
    const box = document.createElement('dialog');
    box.className = 'film-dialog';
    box.innerHTML = '<header><h2></h2><button aria-label="关闭" type="button">×</button></header><section></section>';
    box.querySelector('h2').textContent = title;
    box.setAttribute('aria-label', title);
    box.querySelector('button').onclick = () => box.close();
    box.addEventListener('close', () => box.remove(), {once:true});
    document.body.append(box);
    box.showModal();
    return box;
  }
  async function verify() {
    const board = await Group20.requestJson('/api/session/challenge');
    const box = dialog('请完成安全验证');
    const body = box.querySelector('section');
    const signs = {'圆形':'●','方形':'■','三角形':'▲','菱形':'◆','星形':'★','心形':'♥'};
    const selection = [];
    body.innerHTML = '<p>请依次点击 <strong></strong></p><div class="shape-board"></div><p role="status">已选 0 / 3</p><button class="reset">重新选择</button>';
    body.querySelector('strong').textContent = board.prompt.join(' → ');
    return new Promise(resolve => {
      let answer = null;
      for (const [position, name] of board.tiles.entries()) {
        const button = document.createElement('button');
        button.textContent = signs[name];
        button.setAttribute('aria-label',name);
        button.onclick = () => {
          selection.push(position);
          button.disabled = true;
          body.querySelector('[role=status]').textContent = '已选 ' + selection.length + ' / 3';
          if (selection.length === 3) { answer = {challengeId:board.id,selection}; box.close(); }
        };
        body.querySelector('.shape-board').append(button);
      }
      body.querySelector('.reset').onclick = () => {
        selection.length = 0;
        body.querySelectorAll('.shape-board button').forEach(b => b.disabled = false);
        body.querySelector('[role=status]').textContent = '已选 0 / 3';
      };
      box.addEventListener('close', () => resolve(answer), {once:true});
    });
  }
  async function tickets(movie, city) {
    const {requestJson,currentUser,loginHere} = Group20;
    if (!await currentUser()) { loginHere(); return; }
    const box = dialog(movie.title + ' · 模拟选座');
    const body = box.querySelector('section');
    body.innerHTML = '<p></p><label>场次 <select><option>14:00</option><option>17:30</option><option>20:00</option></select></label><div class="screen">银幕中央</div><div class="seats"></div><p role="status">请选择座位</p><button class="confirm" disabled>确认选座</button>';
    body.querySelector('p').textContent = city + ' · 演示影厅';
    const slot = body.querySelector('select'), grid = body.querySelector('.seats');
    const confirm = body.querySelector('.confirm'), message = body.querySelector('[role=status]');
    const path = '/api/shows/' + movie.id + '/seats';
    let selected, revision = 0;
    async function draw() {
      const version = ++revision;
      selected = null; confirm.disabled = true; grid.replaceChildren();
      try {
        const seats = await requestJson(path + '?' + new URLSearchParams({city,slot:slot.value}));
        if (version !== revision) return;
        for (let n = 1; n <= 24; n++) {
          const seat = seats.find(s => s.seat === n), b = document.createElement('button');
          b.textContent = Math.ceil(n/6)+'排'+((n-1)%6+1)+'座';
          b.disabled = Boolean(seat && !seat.mine);
          if (seat?.mine) { b.className = 'mine'; b.title = '我的预订'; }
          b.onclick = () => {
            grid.querySelector('.selected')?.classList.remove('selected');
            b.classList.add('selected'); selected = {n,mine:seat?.mine};
            confirm.disabled = false; confirm.textContent = seat?.mine ? '取消我的预订' : '确认选座';
            message.textContent = b.textContent;
          };
          grid.append(b);
        }
      } catch (error) { message.textContent = error.message; }
    }
    slot.onchange = () => { message.textContent='请选择座位'; draw(); };
    confirm.onclick = async () => {
      const {n,mine} = selected;
      confirm.disabled = true; slot.disabled = true; grid.inert = true;
      try {
        await requestJson(path+'/'+n+'?'+new URLSearchParams({city,slot:slot.value}),{method:mine?'DELETE':'PUT'});
        message.textContent = mine?'已取消预订':'已保存座位，绿色为你的预订';
      } catch (error) { message.textContent=error.message; }
      finally { await draw(); slot.disabled=false; grid.inert=false; }
    };
    await draw();
  }
  return {dialog,verify,tickets};
})();
