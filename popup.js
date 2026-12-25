'use strict';
async function reveal() {
  const info = document.getElementById('info');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const state = await chrome.tabs.sendMessage(tab.id, { type: 'show-finder' }, { frameId: 0 });
    info.textContent = state?.shown
      ? (state.vpn ? 'WebVPN' : '教务系统') + ' · 面板已展开。选择课程类别后，输入关键词并点「查找课程」。'
      : '面板被页面隐藏，请按 F5 刷新选课列表后重试。';
  } catch {
    info.textContent =
      '未连接到选课页。请确认当前是广财教务网页，已允许扩展访问当前站点。安装或更新后请在选课页按 F5，再点击图标。';
  }
}
document.getElementById('again').onclick = reveal;
reveal();
