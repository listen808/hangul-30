/*!
 * tip-layer.js —— 全站接管原生 title 的零依赖提示层
 *
 * 原生 title 的三处不像自家产品：约 1s 延迟、位置跟鼠标不跟元素、样式由系统给
 * （深色主题下是一块浅黄系统气泡，和纸面/深色界面都不搭）。
 *
 * 做法：一次事件委托接管全站 [title]——hover / focus 时先把 title 摘下来
 * （不摘的话浏览器 1s 后会自己弹原生气泡，和我们的浮层双弹），计时结束再把
 * 文本交给自绘浮层；离开、滚动、按下、Esc、切视图一律还原。
 *
 * 约定：
 * - 浮层默认贴元素下方居中，越界翻到上方、左右夹在视口内；
 * - data-tip-side="right" 贴右侧（图标轨用），data-tip-delay="120" 覆盖延迟毫秒数；
 * - 需要自定义样式只改 .tip-layer，不改这个文件。
 */
(function () {
  if (typeof document === 'undefined' || window.__tipLayerInstalled) return
  // 触屏没有悬停语义：既没有原生 title 的替代需求，也不该在点按时冒浮层
  if (!window.matchMedia('(hover: hover)').matches) return
  window.__tipLayerInstalled = true

  var HOVER_DELAY = 480
  var POPUP = '[role="listbox"],[role="menu"],[data-popup]'
  var layer = null
  var timer = 0
  var host = null
  var stashed = null
  var addedLabel = false
  var pointerAt = 0
  var popupAt = 0
  var popupOpen = false

  function box() {
    if (layer) return layer
    layer = document.createElement('div')
    layer.className = 'tip-layer'
    layer.setAttribute('role', 'tooltip')
    layer.hidden = true
    document.body.appendChild(layer)
    return layer
  }

  function adopt(el) {
    var text = el.getAttribute('title')
    if (!text) return null
    host = el
    stashed = text
    el.removeAttribute('title')
    // 纯图标元素摘掉 title 后就没有可访问名了，补一个 aria-label
    if (!el.hasAttribute('aria-label') && !(el.textContent || '').trim()) {
      el.setAttribute('aria-label', text)
      addedLabel = true
    }
    return text
  }

  function release() {
    if (host && stashed !== null) {
      host.setAttribute('title', stashed)
      if (addedLabel) host.removeAttribute('aria-label')
    }
    host = null
    stashed = null
    addedLabel = false
  }

  function hide() {
    clearTimeout(timer)
    timer = 0
    if (layer && !layer.hidden) layer.hidden = true
    release()
  }

  function anyPopup() {
    var now = performance.now()
    if (now - popupAt > 150) {
      popupAt = now
      popupOpen = false
      // 自绘下拉收起时 role=listbox 仍在 DOM 里，只排除「可见」弹层，避免有下拉框的页面提示层全灭。
      var nodes = document.querySelectorAll(POPUP)
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i]
        if (!n.hidden && n.getClientRects && n.getClientRects().length > 0) { popupOpen = true; break }
      }
    }
    return popupOpen
  }

  function suppressed(el) {
    if (el.getAttribute('aria-expanded') === 'true') return true
    if (el.closest(POPUP)) return true
    return anyPopup()
  }

  function place(el, text) {
    var node = box()
    node.textContent = text
    node.hidden = false
    node.style.left = '0px'
    node.style.top = '0px'
    node.style.transform = 'none'

    var vw = window.innerWidth
    var vh = window.innerHeight
    var r = el.getBoundingClientRect()
    var w = node.offsetWidth
    var h = node.offsetHeight
    var side = el.dataset.tipSide || 'bottom'
    var left
    var top
    var centerY = false

    if (side === 'right') {
      left = Math.min(r.right + 8, vw - w - 8)
      top = Math.min(Math.max(r.top + r.height / 2, h / 2 + 8), vh - h / 2 - 8)
      centerY = true
    } else {
      top = r.bottom + 6
      if (top + h > vh - 8) top = Math.max(8, r.top - h - 6)
      left = Math.min(Math.max(r.left + r.width / 2 - w / 2, 8), vw - w - 8)
    }

    node.style.left = left + 'px'
    node.style.top = top + 'px'
    if (centerY) node.style.transform = 'translateY(-50%)'
  }

  function arm(el, text, immediate) {
    var raw = Number(el.dataset.tipDelay)
    var delay = immediate ? 0 : (isFinite(raw) && raw > 0 ? raw : HOVER_DELAY)
    clearTimeout(timer)
    timer = setTimeout(function () {
      if (!host || host !== el) return
      place(el, text)
    }, delay)
  }

  function closestTitle(target) {
    return target instanceof Element ? target.closest('[title]') : null
  }

  function onOver(e) {
    var el = closestTitle(e.target)
    if (!el || el === host) return
    hide()
    // 即使这次不显示也先把 title 摘掉，否则浏览器 1s 后自己弹，一样会盖住下拉
    var text = adopt(el)
    if (text && !suppressed(el)) arm(el, text, false)
  }

  function onOut(e) {
    if (!host) return
    var to = e.relatedTarget
    if (to && (host === to || host.contains(to))) return
    hide()
  }

  function onFocusIn(e) {
    var el = closestTitle(e.target)
    if (!el || el === host) return
    hide()
    var text = adopt(el)
    // 鼠标点下拉也会先 focus 再展开：这时不能出提示，否则刚点开的列表立刻被盖住
    if (!text || performance.now() - pointerAt < 500 || suppressed(el)) return
    arm(el, text, true)
  }

  function install() {
    document.addEventListener('pointerover', onOver, true)
    document.addEventListener('pointerout', onOut, true)
    document.addEventListener('focusin', onFocusIn, true)
    document.addEventListener('focusout', hide, true)
    document.addEventListener('pointerdown', function () {
      pointerAt = performance.now()
      hide()
    }, true)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    window.addEventListener('blur', hide)
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' ||
          e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        hide()
        popupAt = 0
      }
    }, true)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install, { once: true })
  } else {
    install()
  }
})()
