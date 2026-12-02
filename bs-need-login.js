/* bs-need-login.js v1.1 (2026-12-03) not logged in -> clear modal, button goes back to main login */
(function () {
if (window.BSNeedLogin) return;
function show(msg, onLogin) {
if (document.getElementById('bsNeedLoginBox')) return;
var box = document.createElement('div');
box.id = 'bsNeedLoginBox';
box.setAttribute('style', 'position:fixed;inset:0;z-index:2147483000;background:rgba(6,6,12,0.82);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:24px;font-family:-apple-system,PingFang TC,Noto Sans TC,sans-serif;');
box.innerHTML = '<div style="max-width:380px;width:100%;background:linear-gradient(135deg,#14141c,#1b1b26);border:1px solid rgba(124,109,250,0.35);border-radius:18px;padding:26px 24px;color:#F0F0F5;box-shadow:0 24px 60px rgba(0,0,0,0.6);"><div style="font-size:30px;margin-bottom:8px;">🔑</div><div style="font-size:17px;font-weight:800;margin-bottom:8px;">需要重新登入</div><div style="font-size:13px;line-height:1.9;color:#A0A0B0;margin-bottom:18px;">' + (msg || '不是系統壞掉,是這台裝置目前沒有登入資料(久沒使用或瀏覽器清除過)。<br>按下面的按鈕回主系統登入一次,就能繼續使用。') + '</div><button id="bsNeedLoginBtn" style="width:100%;padding:12px;border:none;border-radius:11px;font-size:14px;font-weight:800;color:#fff;cursor:pointer;background:linear-gradient(135deg,#7C6DFA,#FA6D9B);">重新登入</button></div>';
(document.body || document.documentElement).appendChild(box);
document.getElementById('bsNeedLoginBtn').onclick = function () {
if (typeof onLogin === 'function') { try { box.parentNode.removeChild(box); } catch (e) {} onLogin(); return; }
location.href = 'index.html';
};
}
window.BSNeedLogin = { show: show };
})();
