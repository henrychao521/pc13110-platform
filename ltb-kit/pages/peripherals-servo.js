/* 機電整合的電子周邊：伺服馬達角度控制旁加 SG90 3D 器材（2026-12-10，ltb-3d 試點 1）
 * 頁面原有的滑桿是唯一的資料來源：拖滑桿 → 2D 刻度圖、序列埠監看、3D 擺臂一起動。
 * 2D 圖與 3D 模型由輸出軸上方往下看都是 0° 在右、180° 在左，角度增加＝逆時針，直接送同一個角度。 */
(function () {
  var slider = document.getElementById('angSlider');
  var cv = document.getElementById('servoCanvas');
  if (!slider || !cv) return;
  var host = document.createElement('div');
  host.className = 'ltb3d-host';
  // 放在滑桿下面：2D 刻度圖、滑桿、3D 擺臂連在一起，手機上拉滑桿時兩邊都看得到（原本夾在中間，滑桿被推到好幾百點以下）
  var row = slider.closest('div') || cv;
  row.parentNode.insertBefore(host, row.nextSibling);
  import('../../ltb-3d/viewer.js?v=8').then(function (V) {
    // zoom 0.8：開場退遠一點，擺臂在 90° 時才不會被右上角的「重設視角」蓋住
    return V.mount(host, 'sg90', { height: 260, controls: false, view: [0.35, 1.0, 1.1], zoom: 0.8 });
  }).then(function (v) {
    if (!v) return;
    var sync = function () { v.set('angle', +slider.value); };
    slider.addEventListener('input', sync);
    sync();
    v.highlight('horn');
  }).catch(function (e) { console.error('ltb-3d', e); host.remove(); });
})();
