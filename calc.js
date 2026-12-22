/* 특급까지 며칠? 계산기.
   앱의 "특급까지 남은 일수 예측"과 같은 모델 (greatonefoot/Specialsoliders, feat/days-to-special):
   종목별로 기록이 목표에 가까워질수록 주간 향상 폭이 줄어드는 모델로 주 5일 기준 소요 주수를 구하고,
   세 종목 중 가장 오래 걸리는 종목이 전체 기간이 된다. 앱 쪽 계산이 바뀌면 여기도 같이 바꿀 것.
   사용: <div data-calc></div> 를 두고 이 스크립트를 불러온다. 결과 아래에 [data-calc-cta] 요소가 있으면 결과가 나올 때 보여준다. */
(function(){
  var PUSH = 72, SIT = 86, RUN = 750;
  var DPW_EFF = {2:0.55, 3:0.72, 4:0.85, 5:1.0, 6:1.08, 7:1.1};
  function dpwEff(d){ return DPW_EFF[Math.max(2, Math.min(7, d||5))]; }
  function weeksForReps(cur, target){
    var v = Math.max(1, cur||0), w = 0;
    if(v >= target) return 0;
    while(w < 520){
      var r = v/target;
      var g = Math.max(v*(r<0.5?0.08:(r<0.8?0.05:0.03)), r<0.5?2:(r<0.8?1.5:1));
      if(v+g >= target) return w + (target-v)/g;
      v += g; w++;
    }
    return w;
  }
  function weeksForRun(curSec, targetSec){
    var v = curSec || 18*60, w = 0;
    if(v <= targetSec) return 0;
    while(w < 520){
      var r = v/targetSec;
      var g = Math.max(v*(r>=1.3?0.025:(r>=1.1?0.015:0.008)), r>=1.3?8:(r>=1.1?5:3));
      if(v-g <= targetSec) return w + (v-targetSec)/g;
      v -= g; w++;
    }
    return w;
  }
  function weeksToDays(W, dpw){ return W<=0 ? 0 : Math.max(7, Math.ceil(W*7/dpwEff(dpw))); }
  function fmt(sec){ sec = Math.round(sec); return Math.floor(sec/60) + ':' + ('0'+sec%60).slice(-2); }
  function dateAfter(days){
    var d = new Date(); d.setDate(d.getDate()+days);
    return d.getFullYear() + '년 ' + (d.getMonth()+1) + '월 ' + d.getDate() + '일';
  }

  var html =
    '<div class="calc-head">내 기록을 넣어보세요</div>' +
    '<div class="calc-fields">' +
      '<label class="calc-f"><span>팔굽혀펴기 <i>2분</i></span><div class="calc-in"><input id="c-push" type="number" inputmode="numeric" min="0" max="200" placeholder="30"><em>/ 72개</em></div></label>' +
      '<label class="calc-f"><span>윗몸일으키기 <i>2분</i></span><div class="calc-in"><input id="c-sit" type="number" inputmode="numeric" min="0" max="200" placeholder="40"><em>/ 86개</em></div></label>' +
      '<div class="calc-f"><span>3km 달리기</span><div class="calc-in"><input id="c-min" type="number" inputmode="numeric" min="8" max="40" placeholder="15" aria-label="3km 분"><b>:</b><input id="c-sec" type="number" inputmode="numeric" min="0" max="59" placeholder="40" aria-label="3km 초"><em>/ 12:30</em></div></div>' +
    '</div>' +
    '<div class="calc-dpw"><span>일주일에</span>' +
      [3,4,5,6].map(function(v){ return '<button type="button" data-dpw="'+v+'"'+(v===5?' class="on"':'')+'>'+v+'일</button>'; }).join('') +
    '<span>운동</span></div>' +
    '<div class="calc-out" aria-live="polite"><p class="calc-wait">세 가지 기록을 넣으면 바로 계산돼요.</p></div>';

  function init(el){
    el.innerHTML = html;
    var $ = function(id){ return el.querySelector('#'+id); };
    var out = el.querySelector('.calc-out');
    var cta = document.querySelector('[data-calc-cta]');
    var dpw = 5;
    el.querySelectorAll('[data-dpw]').forEach(function(b){
      b.addEventListener('click', function(){
        dpw = +b.getAttribute('data-dpw');
        el.querySelectorAll('[data-dpw]').forEach(function(x){ x.classList.toggle('on', x===b); });
        run();
      });
    });
    ['c-push','c-sit','c-min','c-sec'].forEach(function(id){ $(id).addEventListener('input', run); });
    $('c-min').addEventListener('input', function(){ if(this.value.length>=2 && +this.value>=8) $('c-sec').focus(); });

    function run(){
      var p = parseInt($('c-push').value,10), s = parseInt($('c-sit').value,10);
      var m = parseInt($('c-min').value,10), sc = parseInt($('c-sec').value||'0',10);
      if(isNaN(p) || isNaN(s) || isNaN(m)){
        out.innerHTML = '<p class="calc-wait">세 가지 기록을 넣으면 바로 계산돼요.</p>';
        return;
      }
      // 입력 중(예: 14를 치려고 1만 친 순간)이거나 현실적으로 불가능한 기록은 판정하지 않는다.
      // 3km 8분 미만은 세계기록보다 빠르므로 아직 입력 중인 것으로 본다.
      var bad = [];
      if(p > 150) bad.push('팔굽혀펴기');
      if(s > 150) bad.push('윗몸일으키기');
      if(m < 8 || m > 40 || sc > 59) bad.push('3km');
      if(m < 8 && bad.length===1){
        out.innerHTML = '<p class="calc-wait">3km 기록을 분:초로 넣어주세요. (예: 14:20)</p>';
        if(cta) cta.classList.remove('ready');
        return;
      }
      if(bad.length){
        out.innerHTML = '<p class="calc-wait">' + bad.join(', ') + ' 기록을 확인해 주세요.' + (bad.indexOf('3km')>=0 ? ' (3km는 분:초, 예: 14:20)' : '') + '</p>';
        if(cta) cta.classList.remove('ready');
        return;
      }
      var runSec = m*60 + (sc||0);
      var ev = { push: weeksForReps(p, PUSH), sit: weeksForReps(s, SIT), run: weeksForRun(runSec, RUN) };
      var W = Math.max(ev.push, ev.sit, ev.run);
      var days = weeksToDays(W, dpw);
      var worst = Object.keys(ev).sort(function(a,b){ return ev[b]-ev[a]; })[0];
      var names = { push:'팔굽혀펴기', sit:'윗몸일으키기', run:'3km 달리기' };
      var sub = { push: p+' → 72개', sit: s+' → 86개', run: fmt(runSec)+' → 12:30' };
      var maxD = Math.max(1, weeksToDays(ev.push,dpw), weeksToDays(ev.sit,dpw), weeksToDays(ev.run,dpw));
      var rows = ['push','sit','run'].map(function(k){
        var d = weeksToDays(ev[k], dpw), w = k===worst && d>0;
        return '<div class="calc-row'+(w?' worst':'')+'"><div class="calc-row-h"><span>'+names[k]+(w?' <i>가장 오래 걸려요</i>':'')+'</span><b>'+(d>0?d+'일':'특급 ✓')+'</b></div>' +
          '<div class="calc-bar"><div style="width:'+Math.round(d/maxD*100)+'%"></div></div><small>'+sub[k]+'</small></div>';
      }).join('');
      out.innerHTML = days<=0
        ? '<div class="calc-big done">이미 세 종목 모두 특급이에요</div><p class="calc-meta">이제는 기록을 지키는 게 목표예요. 앱의 유지 훈련으로 이어가 보세요.</p>'
        : '<p class="calc-pre">이 기록이면 특급까지</p><div class="calc-big"><span class="calc-n">'+days+'</span>일</div>' +
          '<p class="calc-meta">주 '+dpw+'일 훈련 기준 · <b>'+dateAfter(days)+'</b>쯤 특급</p>' + rows +
          '<p class="calc-note">앱에서는 이 기간을 매일 할 훈련으로 나눠주고, 2주마다 재측정한 기록으로 다시 계산해요.</p>';
      if(cta) cta.classList.add('ready');
    }
  }
  function ready(fn){ document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn(); }
  ready(function(){ document.querySelectorAll('[data-calc]').forEach(init); });
})();
