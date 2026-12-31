    // 啟動初始化
    window.addEventListener('DOMContentLoaded', () => {
      renderCharCreation();
    });

    window.addEventListener('beforeunload', (e) => {
      if (GameState && GameState.screen && GameState.screen !== 'charCreate') {
        e.preventDefault();
        e.returnValue = '';
      }
    });
