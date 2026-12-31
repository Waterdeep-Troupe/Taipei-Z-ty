    // 啟動初始化
    window.addEventListener('DOMContentLoaded', () => {
      renderCharCreation();
      if (typeof renderSaveBanner === 'function') renderSaveBanner();
    });

    window.addEventListener('beforeunload', (e) => {
      if (GameState && GameState.screen && GameState.screen !== 'charCreate') {
        e.preventDefault();
        e.returnValue = '';
      }
    });
