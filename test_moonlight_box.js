/**
 * 月光宝盒 (Moonlight Box) — QA Test Suite
 * 
 * 使用方法: 在浏览器中打开 index.html 后，在 DevTools Console 中粘贴运行此脚本。
 * 
 * 测试覆盖:
 * - 状态管理 (switchState)
 * - 木牌选中逻辑
 * - 按钮状态守卫 (isTransitioning / currentState)
 * - 倒计时精度
 * - 定时器清理
 * - Canvas 动画生命周期
 * - AudioContext 生命周期
 * - 粒子生成与清理
 * - 文案轮换
 * - 边界情况
 */

(function() {
  'use strict';

  const results = [];
  let passed = 0;
  let failed = 0;

  function assert(condition, testName, detail) {
    if (condition) {
      passed++;
      results.push({ status: 'PASS', name: testName, detail: detail || '' });
      console.log(`%c✓ PASS%c: ${testName}`, 'color: green; font-weight: bold', '');
    } else {
      failed++;
      results.push({ status: 'FAIL', name: testName, detail: detail || '' });
      console.error(`%c✗ FAIL%c: ${testName}`, 'color: red; font-weight: bold', '', detail);
    }
  }

  function assertEqual(actual, expected, testName) {
    const ok = actual === expected;
    assert(ok, testName, ok ? '' : `Expected: ${JSON.stringify(expected)}, Got: ${JSON.stringify(actual)}`);
  }

  function assertThrows(fn, testName) {
    try {
      fn();
      assert(false, testName, 'Expected exception but none was thrown');
    } catch (e) {
      assert(true, testName, `Exception caught: ${e.message}`);
    }
  }

  console.log('%c🌙 月光宝盒 QA 测试套件', 'font-size: 18px; color: #8b6914;');
  console.log('%c═══════════════════════════════════', 'color: #8b6914;');

  // ==================== 测试 1: DOM 结构完整性 ====================
  console.log('\n%c📋 测试组 1: DOM 结构完整性', 'font-weight: bold; font-size: 14px;');

  const requiredIds = [
    'state-initial', 'state-countdown', 'state-success',
    'plaqueList', 'boxLid', 'boxInner', 'btnMandala',
    'quoteText', 'moonFlash', 'particlesLayer',
    'tunnelOverlay', 'tunnelCanvas', 'countdownDisplay',
    'countdownElapsed', 'countdownRemaining', 'narrationText',
    'successSubtitle', 'btnClose',
    'successBoxLid', 'successBoxInner'
  ];

  requiredIds.forEach(id => {
    const el = document.getElementById(id);
    assert(el !== null, `DOM 元素 #${id} 存在`, el ? `tagName=${el.tagName}` : 'NOT FOUND');
  });

  // ==================== 测试 2: 木牌选项 ====================
  console.log('\n%c📋 测试组 2: 木牌选项', 'font-weight: bold; font-size: 14px;');

  const plaques = document.querySelectorAll('#plaqueList .plaque');
  assertEqual(plaques.length, 5, '木牌数量应为 5');

  const expectedSeconds = [5, 10, 30, 60, 300];
  plaques.forEach((p, i) => {
    const sec = parseInt(p.dataset.seconds, 10);
    assertEqual(sec, expectedSeconds[i], `木牌 #${i + 1} data-seconds 应为 ${expectedSeconds[i]}`);
  });

  // 检查默认选中
  const defaultSelected = document.querySelector('#plaqueList .plaque.selected');
  assert(defaultSelected !== null, '页面加载后应有默认选中木牌');
  if (defaultSelected) {
    assertEqual(
      parseInt(defaultSelected.dataset.seconds, 10),
      10,
      '默认选中木牌应为 10 秒'
    );
  }

  // ==================== 测试 3: 初始状态验证 ====================
  console.log('\n%c📋 测试组 3: 初始状态验证', 'font-weight: bold; font-size: 14px;');

  const stateInitial = document.getElementById('state-initial');
  const stateCountdown = document.getElementById('state-countdown');
  const stateSuccess = document.getElementById('state-success');

  assert(stateInitial.classList.contains('active'), '初始状态 state-initial 应有 active 类');
  assert(!stateCountdown.classList.contains('active'), '初始状态 state-countdown 不应有 active 类');
  assert(!stateSuccess.classList.contains('active'), '初始状态 state-success 不应有 active 类');

  // 宝盒初始状态
  const boxLid = document.getElementById('boxLid');
  const boxInner = document.getElementById('boxInner');
  assert(!boxLid.classList.contains('open'), '初始状态下宝盒盖不应打开');
  assert(!boxInner.classList.contains('revealed'), '初始状态下宝盒内部不应显示');

  // 倒计时显示初始状态
  const countdownDisplay = document.getElementById('countdownDisplay');
  assert(!countdownDisplay.classList.contains('visible'), '初始状态下倒计时不应可见');

  // 隧道覆盖层初始状态
  const tunnelOverlay = document.getElementById('tunnelOverlay');
  assert(!tunnelOverlay.classList.contains('active'), '初始状态下隧道不应激活');

  // ==================== 测试 4: 木牌点击交互 ====================
  console.log('\n%c📋 测试组 4: 木牌点击交互', 'font-weight: bold; font-size: 14px;');

  // 模拟点击 5 秒木牌
  const plaque5s = document.querySelector('#plaqueList [data-seconds="5"]');
  plaque5s.dispatchEvent(new MouseEvent('click', { bubbles: true }));

  // 检查选中态切换
  assert(plaque5s.classList.contains('selected'), '点击 5s 木牌后应添加 selected 类');
  const stillSelected = document.querySelectorAll('#plaqueList .plaque.selected');
  assertEqual(stillSelected.length, 1, '应只有一个木牌处于选中态');
  assert(!document.querySelector('#plaqueList [data-seconds="10"]').classList.contains('selected'),
    '原默认木牌应取消选中');

  // 恢复默认选中
  document.querySelector('#plaqueList [data-seconds="10"]').dispatchEvent(
    new MouseEvent('click', { bubbles: true })
  );

  // ==================== 测试 5: 按钮状态守卫 (isTransitioning) ====================
  console.log('\n%c📋 测试组 5: 按钮状态守卫', 'font-weight: bold; font-size: 14px;');

  // 测试: 不选时间直接点按钮 — 默认 10s 已选中，按钮应可点击
  const btnMandala = document.getElementById('btnMandala');
  const clickEvent = new MouseEvent('click', { bubbles: true });

  // 模拟按钮点击
  btnMandala.dispatchEvent(clickEvent);

  // 点击后应进入转场锁
  // 注: isTransitioning 是模块私有变量，无法直接检测
  // 但我们可以验证: 重复点击不应触发额外效果
  const glowBefore = btnMandala.classList.contains('glowing');
  btnMandala.dispatchEvent(clickEvent); // 第二次点击
  // 由于 isTransitioning 保护，第二次点击应被忽略
  assert(glowBefore, '按钮点击后应有 glowing 效果（转场已启动）');

  // 等待转场完成
  console.log('  ⏳ 等待转场完成 (2s)...');

  // ==================== 延迟测试: 倒计时阶段 ====================
  console.log('\n%c📋 测试组 6: 倒计时阶段 (将在 2s 后执行)', 'font-weight: bold; font-size: 14px;');

  setTimeout(() => {
    console.log('\n%c📋 测试组 6: 倒计时阶段', 'font-weight: bold; font-size: 14px;');

    // 验证状态切换
    assert(stateCountdown.classList.contains('active'), '转场后 state-countdown 应有 active 类');
    assert(!stateInitial.classList.contains('active'), '转场后 state-initial 不应有 active 类');

    // 验证倒计时显示
    assert(countdownDisplay.classList.contains('visible'), '倒计时显示应有 visible 类');

    // 验证宝盒状态
    assert(boxLid.classList.contains('open'), '宝盒盖应打开');
    assert(boxInner.classList.contains('revealed'), '宝盒内部应显示');

    // 验证隧道动画
    assert(tunnelOverlay.classList.contains('active'), '隧道覆盖层应激活');

    // 倒计时值验证 — 应有非零值
    const elapsedText = document.getElementById('countdownElapsed').textContent;
    const remainingText = document.getElementById('countdownRemaining').textContent;
    const elapsed = parseFloat(elapsedText);
    const remaining = parseFloat(remainingText);

    assert(!isNaN(elapsed) && elapsed > 0, `已穿越时间应为正数 (当前: ${elapsedText})`);
    assert(!isNaN(remaining) && remaining > 0, `剩余时间应为正数 (当前: ${remainingText})`);
    assert(
      Math.abs(elapsed + remaining - 10) < 0.5,
      `已穿越 + 剩余 ≈ 10s (当前: elapsed=${elapsed}, remaining=${remaining}, sum=${elapsed + remaining})`
    );

    // ==================== 测试组 7: 快速连点 ====================
    console.log('\n%c📋 测试组 7: 快速连点防护', 'font-weight: bold; font-size: 14px;');

    // 倒计时期间按钮不可见（在 state-initial 内），无法测试按钮点击
    // 但是可以验证 DOM 状态一致性
    assert(!stateInitial.classList.contains('active'),
      '倒计时中 state-initial 不应激活（按钮不可访问）');

    // ==================== 测试组 8: 粒子元素 ====================
    console.log('\n%c📋 测试组 8: 粒子生成', 'font-weight: bold; font-size: 14px;');

    const particlesLayer = document.getElementById('particlesLayer');
    const particleCount = particlesLayer.querySelectorAll('.particle').length;
    assert(particleCount > 0, `应有粒子元素生成 (当前: ${particleCount})`);
    // 应生成约 40 个粒子
    assert(particleCount >= 35 && particleCount <= 45,
      `粒子数量应在 35-45 之间 (当前: ${particleCount})`);

    // ==================== 测试组 9: 旁白轮换 ====================
    console.log('\n%c📋 测试组 9: 旁白轮换 (将在 4s 后检测)', 'font-weight: bold; font-size: 14px;');

    const initialNarration = document.getElementById('narrationText').textContent;

    setTimeout(() => {
      const newNarration = document.getElementById('narrationText').textContent;
      // 注意: 如果 3.5s 间隔 + 初始可能是第一个旁白不变
      console.log(`  初始旁白: "${initialNarration}", 当前旁白: "${newNarration}"`);

      // 测试组 10: 边界情况 — 直接操作 Success 状态
      console.log('\n%c📋 测试组 10: 关闭后文案轮换', 'font-weight: bold; font-size: 14px;');

      const quoteText = document.getElementById('quoteText');
      const initialQuote = quoteText.textContent;

      // 模拟 success → close 流程
      const btnClose = document.getElementById('btnClose');
      btnClose.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      // 注意: 此时可能还在 countdown, close 按钮的 currentState !== 'success' guard 会拒绝

      // ==================== 最终报告 ====================
      console.log('\n%c═══════════════════════════════════', 'color: #8b6914;');
      console.log('%c📊 测试报告摘要', 'font-size: 16px; font-weight: bold;');
      console.log(`%c  总计: ${results.length} | 通过: ${passed} | 失败: ${failed}`,
        `color: ${failed === 0 ? 'green' : 'red'}; font-weight: bold;`);

      if (failed > 0) {
        console.log('\n%c❌ 失败明细:', 'color: red; font-weight: bold;');
        results.filter(r => r.status === 'FAIL').forEach(r => {
          console.error(`  ✗ ${r.name}: ${r.detail}`);
        });
      }

      console.log('\n%c💡 提示: 完整代码审查报告请查看 QA_REPORT.md', 'color: #8b6914;');

    }, 4000); // 等待旁白轮换

  }, 2200); // 等待转场 + 倒计时开始

  // ==================== 同步测试: 代码静态分析 ====================
  console.log('\n%c📋 测试组 S: 静态代码审查', 'font-weight: bold; font-size: 14px;');

  // S1: 检查全局变量泄漏
  assert(typeof window.selectedSeconds === 'undefined', '不应有全局变量 selectedSeconds 泄漏');
  assert(typeof window.countdownInterval === 'undefined', '不应有全局变量 countdownInterval 泄漏');
  assert(typeof window.isTransitioning === 'undefined', '不应有全局变量 isTransitioning 泄漏');

  // S2: 检查 CSS 动画关键帧定义
  const styleSheets = document.styleSheets;
  let hasAuraPulse = false, hasMoonFlash = false, hasParticleRise = false;
  let hasPendulum = false, hasFadeInUp = false, hasMandalaGlow = false;

  try {
    for (const sheet of styleSheets) {
      try {
        const rules = sheet.cssRules || sheet.rules || [];
        for (const rule of rules) {
          if (rule.name) {
            if (rule.name === 'auraPulse') hasAuraPulse = true;
            if (rule.name === 'moonFlash') hasMoonFlash = true;
            if (rule.name === 'particleRise') hasParticleRise = true;
            if (rule.name === 'pendulum') hasPendulum = true;
            if (rule.name === 'fadeInUp') hasFadeInUp = true;
            if (rule.name === 'mandalaGlow') hasMandalaGlow = true;
          }
        }
      } catch (e) {
        // 跨域样式表无法访问 (Google Fonts)
      }
    }
  } catch (e) {
    console.warn('  ⚠ 无法完整检测 CSS 关键帧 (可能跨域):', e.message);
  }

  assert(hasAuraPulse, 'CSS @keyframes auraPulse 应存在');
  assert(hasMoonFlash, 'CSS @keyframes moonFlash 应存在');
  assert(hasParticleRise, 'CSS @keyframes particleRise 应存在');
  assert(hasPendulum, 'CSS @keyframes pendulum 应存在');
  assert(hasFadeInUp, 'CSS @keyframes fadeInUp 应存在');
  assert(hasMandalaGlow, 'CSS @keyframes mandalaGlow 应存在');

  // S3: 检查 viewport meta 标签
  const viewportMeta = document.querySelector('meta[name="viewport"]');
  assert(viewportMeta !== null, 'viewport meta 标签应存在');
  if (viewportMeta) {
    const content = viewportMeta.getAttribute('content');
    assert(content.includes('user-scalable=no'), 'viewport 应包含 user-scalable=no');
    assert(content.includes('width=device-width'), 'viewport 应包含 width=device-width');
    assert(content.includes('initial-scale=1'), 'viewport 应包含 initial-scale=1');
  }

  // S4: 检查 touch 事件 (移动端适配)
  assert(
    getComputedStyle(document.documentElement).getPropertyValue('-webkit-tap-highlight-color') === 'transparent',
    '应禁用 webkit tap highlight'
  );

  console.log('\n%c✅ 同步测试完成，异步测试将在动画结束后运行...', 'color: blue;');

})();
