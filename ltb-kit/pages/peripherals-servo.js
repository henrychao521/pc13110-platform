/* 機電整合的電子周邊：伺服馬達角度控制旁加 SG90 3D 器材（2026-12-10，ltb-3d 試點 1）
 * 頁面原有的滑桿是唯一的資料來源：拖滑桿 → 2D 刻度圖、序列埠監看、3D 擺臂一起動。
 * 頁面 2D 圖 0° 在左、180° 在右；3D 模型 0° 朝 +x（右），所以送進模型的是 180 − 角度。 */
(function () {
  var slider = document.getElementById('angSlider');
  var cv = document.getElementById('servoCanvas');
  if (!slider || !cv) return;
  var host = document.createElement('div');
  host.className = 'ltb3d-host';
  cv.parentNode.insertBefore(host, cv.nextSibling);
  import('../../ltb-3d/viewer.js').then(function (V) {
    return V.mount(host, 'sg90', { height: 260, controls: false, view: [0.35, 1.0, 1.1] });
  }).then(function (v) {
    if (!v) return;
    var sync = function () { v.set('angle', 180 - (+slider.value)); };
    slider.addEventListener('input', sync);
    sync();
    v.highlight('horn');
  }).catch(function (e) { console.error('ltb-3d', e); host.remove(); });
})();
