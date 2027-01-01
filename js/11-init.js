    // 啟動初始化
    window.addEventListener('DOMContentLoaded', () => {
      renderCharCreation();
      if (typeof renderSaveBanner === 'function') renderSaveBanner();

      const btnTitleChangelog = document.getElementById('btnTitleChangelog');
      if (btnTitleChangelog) btnTitleChangelog.onclick = () => { if (typeof showChangelogModal === 'function') showChangelogModal(); };
      const btnStartGame = document.getElementById('btnStartGame');
      if (btnStartGame) {
        btnStartGame.onclick = () => {
          if (typeof SoundFX !== 'undefined') SoundFX.click();
          const titleEl = document.getElementById('screenTitle');
          if (titleEl) {
            titleEl.style.display = 'none';
          }
        };
      }
    });

    window.addEventListener('beforeunload', (e) => {
      if (GameState && GameState.screen && GameState.screen !== 'charCreate') {
        e.preventDefault();
        e.returnValue = '';
      }
    });
