/* 기기에 맞는 다운로드 버튼과 인앱 브라우저 안내.
   - 안드로이드: Google Play 버튼이 앞, 토스는 보조. Play 링크는 intent:// 로 바꿔서
     인스타·카톡 안 브라우저에서도 Play 스토어 앱이 바로 열리게 한다.
   - 아이폰: 토스 버튼이 앞 (네이티브 iOS 앱은 아직 없음).
   - PC: 두 버튼 + QR(휴대폰으로 찍으면 /go/ 가 기기에 맞는 곳으로 보냄).
   - 인스타·페북·네이버 등 인앱 브라우저: 바깥 브라우저로 여는 방법을 위에 띄운다.
     카카오톡은 바깥 브라우저로 바로 넘긴다. */
(function(){
  var PKG = 'com.teukgeupjeonsa.app';
  var PLAY = 'https://play.google.com/store/apps/details?id=' + PKG;
  var TOSS = 'https://tossminiapp.com/s/TjV9iPtx';
  var REF = '&referrer=' + encodeURIComponent('utm_source=website&utm_medium=landing');
  var PLAY_INTENT = 'intent://details?id=' + PKG + REF +
    '#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=' +
    encodeURIComponent(PLAY + REF) + ';end';

  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = !ios && /Android/i.test(ua);
  var kakao = /KAKAOTALK/i.test(ua);
  var inapp = /Instagram|FBAN|FBAV|FB_IAB|NAVER\(inapp|KAKAOTALK|Line\/|everytimeApp|DaumApps|Snapchat|Threads|BAND\//i.test(ua);
  var root = document.documentElement;
  root.classList.add(ios ? 'pf-ios' : android ? 'pf-android' : 'pf-desktop');
  if(inapp) root.classList.add('inapp');

  // 카카오톡 인앱 → 바깥 브라우저로 바로 넘김 (카톡이 공식 지원하는 방식)
  if(kakao && !/[?&]ext=1/.test(location.search)){
    var u = location.href + (location.search ? '&' : '?') + 'ext=1';
    location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u);
  }

  function ready(fn){ document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn(); }

  ready(function(){
    if(android){
      document.querySelectorAll('a[data-dl="play"]').forEach(function(a){ a.href = PLAY_INTENT; });
    }

    // 플랫폼에 맞는 '앱 받기' 버튼 하나 (하단 고정 바 등)
    document.querySelectorAll('a[data-dl="auto"]').forEach(function(a){
      if(ios){ a.href = TOSS; a.textContent = '토스에서 바로 시작하기'; a.classList.add('is-toss'); }
      else if(android){ a.href = PLAY_INTENT; a.textContent = 'Google Play에서 무료로 받기'; }
      else { a.href = PLAY; }
    });

    if(inapp && !kakao && (ios || android)){
      var bar = document.createElement('div');
      bar.className = 'inapp-bar';
      if(android){
        var chrome = 'intent://' + location.host + location.pathname + location.search +
          '#Intent;scheme=https;package=com.android.chrome;end';
        bar.innerHTML = '<span>앱 안 브라우저에서는 설치가 안 될 수 있어요.</span><a href="' + chrome + '">크롬으로 열기</a>';
      } else {
        bar.innerHTML = '<span>토스가 안 열리면 오른쪽 위 <b>···</b> → <b>외부 브라우저로 열기</b>를 눌러주세요.</span>';
      }
      document.body.insertBefore(bar, document.body.firstChild);
    }

    // 하단 고정 바: 첫 화면 버튼이 안 보일 때만
    var dock = document.querySelector('.dock');
    var hero = document.querySelector('.hero .cta');
    if(dock && hero && 'IntersectionObserver' in window){
      new IntersectionObserver(function(es){
        dock.classList.toggle('show', !es[0].isIntersecting);
      }).observe(hero);
    }
  });
})();
