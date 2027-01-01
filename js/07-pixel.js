    // ============================================================================
    // 7. 像素風台北街景與室內手電筒繪製 (HTML5 Pixel Canvas Renderer)
    // ============================================================================
    function renderPixelScene(canvas, exp, dt) {
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = false;

      if (exp.stage === 'indoor') {
        renderIndoorFlashlightScene(ctx, w, h, exp);
        return;
      }

      // 1. 雨夜台北天空漸層
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      skyGrad.addColorStop(0, '#090c12');
      skyGrad.addColorStop(1, '#18202c');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. 遠景：陽明山剪影與台北 101 塔影
      ctx.fillStyle = '#0e131b';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.65);
      ctx.lineTo(w * 0.25, h * 0.45);
      ctx.lineTo(w * 0.55, h * 0.58);
      ctx.lineTo(w * 0.85, h * 0.42);
      ctx.lineTo(w, h * 0.6);
      ctx.lineTo(w, h * 0.72);
      ctx.lineTo(0, h * 0.72);
      ctx.fill();

      // 台北 101 像素剪影 (慢速視差)
      const t101X = Math.floor(w * 0.76 - (exp.scrollX * 0.04) % 80);
      const t101BaseY = Math.floor(h * 0.68);
      ctx.fillStyle = '#121822';
      ctx.fillRect(t101X - 10, t101BaseY - 30, 20, 30); // 基座
      for (let tier = 0; tier < 6; tier++) {
        const ty = t101BaseY - 38 - tier * 10;
        ctx.fillRect(t101X - 8, ty, 16, 8);
      }
      ctx.fillRect(t101X - 2, t101BaseY - 110, 4, 14); // 塔尖
      // 塔頂紅色航空警示燈閃爍
      if (Math.floor(performance.now() / 600) % 2 === 0) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(t101X - 1, t101BaseY - 113, 2, 2);
      }

      // 3. 中景：台北建築群與中文霓虹招牌
      const midScroll = Math.floor(exp.scrollX * 0.35);
      const buildings = [
        { w: 72, h: 78, sign: '24H超商', color: '#10b981' },
        { w: 64, h: 92, sign: '藥局',    color: '#ef4444' },
        { w: 80, h: 68, sign: '永和豆漿', color: '#f59e0b' },
        { w: 68, h: 85, sign: '當舖',    color: '#38bdf8' },
        { w: 76, h: 74, sign: '牛肉麵',  color: '#f43f5e' }
      ];
      const groundY = Math.floor(h * 0.76);
      const blockSpan = 95;

      for (let i = -1; i < Math.ceil(w / blockSpan) + 2; i++) {
        const idx = (i + Math.floor(midScroll / blockSpan) + 100) % buildings.length;
        const b = buildings[idx];
        const bx = i * blockSpan - (midScroll % blockSpan);
        const by = groundY - b.h;

        ctx.fillStyle = '#141923';
        ctx.fillRect(bx, by, b.w, b.h);
        ctx.strokeStyle = '#222b38';
        ctx.strokeRect(bx, by, b.w, b.h);

        // 騎樓柱子
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(bx + 4, groundY - 22, b.w - 8, 22);

        // 霓虹直式招牌
        ctx.fillStyle = '#090c10';
        ctx.fillRect(bx + b.w - 14, by + 12, 12, 34);
        ctx.fillStyle = b.color;
        ctx.font = 'bold 8px sans-serif';
        ctx.fillText(b.sign.slice(0, 2), bx + b.w - 13, by + 24);
        if (b.sign.length > 2) ctx.fillText(b.sign.slice(2, 4), bx + b.w - 13, by + 36);
      }

      // 捷運高架橋軌道
      const mrtY = Math.floor(h * 0.42);
      ctx.fillStyle = '#1b222e';
      ctx.fillRect(0, mrtY, w, 7);
      for (let px = -((midScroll * 1.2) % 110); px < w; px += 110) {
        ctx.fillRect(px, mrtY + 7, 8, groundY - mrtY - 7);
      }

      // 4. 近景：潮濕柏油路面與積水反光
      ctx.fillStyle = '#0d1015';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = '#27303f';
      ctx.fillRect(0, groundY, w, 2);

      // 道路標線與積水
      const nearScroll = Math.floor(exp.scrollX);
      for (let rx = -(nearScroll % 60); rx < w; rx += 60) {
        ctx.fillStyle = '#4b5563';
        ctx.fillRect(rx, groundY + 14, 24, 2);
      }

      // 路邊廢棄台灣機車剪影
      for (let sx = -((nearScroll) % 210) + 90; sx < w; sx += 210) {
        ctx.fillStyle = '#252d3a';
        ctx.fillRect(sx, groundY - 10, 16, 7);
        ctx.fillRect(sx + 10, groundY - 15, 4, 6);
        ctx.fillStyle = '#090b0e';
        ctx.fillRect(sx + 1, groundY - 4, 5, 4);
        ctx.fillRect(sx + 11, groundY - 4, 5, 4);
      }

      // 5. 繪製像素小隊 (打頭陣者在最前方)
      drawPixelSquad(ctx, exp, groundY);

      // 5.5 接近目的地時繪製台北目標地標剪影
      if (exp.stage === 'outbound' && exp.currentDist / Math.max(1, exp.totalDist) > 0.78) {
        const ratio = (exp.currentDist / exp.totalDist - 0.78) / 0.22;
        const destX = Math.floor(w - ratio * (w * 0.42));
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(destX, groundY - 64, 54, 64);
        ctx.strokeStyle = '#ef4444';
        ctx.strokeRect(destX, groundY - 64, 54, 64);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 8px sans-serif';
        ctx.fillText('TARGET', destX + 8, groundY - 48);
      }

      // 6. 繪製遇敵喪屍群
      if (exp.combatAnimTimer > 0 && exp.zombiesOnScreen.length > 0) {
        exp.zombiesOnScreen.forEach((z, idx) => {
          const zx = Math.floor(w * 0.56 + idx * 14);
          const zy = groundY;
          if (z.dead) {
            ctx.fillStyle = '#4b5563';
            ctx.fillRect(zx, zy - 4, 12, 4);
          } else {
            // 像素喪屍
            ctx.fillStyle = '#4d7c0f';
            ctx.fillRect(zx + 2, zy - 18, 6, 6); // 頭
            ctx.fillStyle = '#374151';
            ctx.fillRect(zx + 1, zy - 12, 8, 8); // 身
            ctx.fillStyle = '#4d7c0f';
            ctx.fillRect(zx - 3, zy - 11, 5, 2); // 前伸雙手
          }
        });
      }

      // 7. 台北雨絲效果
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      exp.rainDrops.forEach(r => {
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 2, r.y + r.len);
      });
      ctx.stroke();

      // 8. 繪製畫布浮動戰況提示文字
      if (exp.floatingTexts && exp.floatingTexts.length > 0) {
        ctx.font = 'bold 10px sans-serif';
        exp.floatingTexts.forEach(ft => {
          ctx.globalAlpha = Math.min(1, ft.life);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
        });
        ctx.globalAlpha = 1;
      }
    }

    function spawnCanvasPopup(text, color = '#fbbf24') {
      const exp = GameState.expedition;
      const canvas = document.getElementById('expeditionCanvas');
      if (!exp || !canvas) return;
      exp.floatingTexts.push({
        text,
        color,
        x: Math.floor(canvas.width * 0.34),
        y: Math.floor(canvas.height * 0.52),
        life: 1.6
      });
    }

    // 預載 SE 走路圖 strip
    const _seImages = {};
    function getSeImage(name) {
      if (!_seImages[name]) {
        const img = new Image();
        img.src = (typeof TPZ_WALK_SPRITES !== "undefined" && TPZ_WALK_SPRITES[name]) || ("assets/" + name);
        _seImages[name] = img;
      }
      return _seImages[name];
    }

    function drawPixelSquad(ctx, exp, groundY) {
      const baseX = Math.floor(ctx.canvas.width * 0.32);
      const bob = Math.floor(Math.abs(Math.sin(exp.walkCycle)) * 2);

      // 若有駕駛載具，繪製像素車輛
      if (exp.vehicle && !exp.vehicle.broken) {
        const vx = baseX - 24;
        const vy = groundY - 18 + (bob % 2);
        ctx.fillStyle = exp.vehicle.type === 'police_car' ? '#1e3a8a' : exp.vehicle.type === 'van' ? '#cbd5e1' : '#b91c1c';
        ctx.fillRect(vx, vy, 36, 12);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(vx + 6, vy - 6, 22, 6);
        if (exp.vehicle.type === 'police_car' && Math.floor(performance.now() / 250) % 2 === 0) {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(vx + 14, vy - 8, 6, 2);
        }
        ctx.fillStyle = '#090d16';
        ctx.fillRect(vx + 4, groundY - 6, 7, 6);
        ctx.fillRect(vx + 24, groundY - 6, 7, 6);
        // 車頭燈光束
        ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
        ctx.beginPath();
        ctx.moveTo(vx + 36, vy + 4);
        ctx.lineTo(vx + 115, vy - 12);
        ctx.lineTo(vx + 115, groundY);
        ctx.closePath();
        ctx.fill();
        return;
      }

      // 是否為返程 (inbound)
      const isInbound = exp.stage === 'inbound';
      const frameIndex = Math.floor(performance.now() / 140) % 8;

      // 徒步小隊像素角色
      exp.squad.forEach((member, idx) => {
        // 隊員間距 34px
        const px = baseX - idx * 44;
        const isPoint = member.id === exp.plan.pointPersonId;
        const name = member.name || '';

        // 檢查是否使用 SE 走路圖 (陳建宏 / 陳佳蓉)
        let seFile = null;
        if (name.includes('陳建宏') || member.pastId === 'cop') {
          seFile = 'walk-chen-jianhong-se.png';
        } else if (name.includes('陳佳蓉')) {
          seFile = 'walk-chen-jiarong-se.png';
        }

        if (seFile) {
          const img = getSeImage(seFile);
          // 每位隊員幀相位錯開 2 幀避免同步： (frameIndex + idx * 2) % 8
          const memberFrame = (frameIndex + idx * 2) % 8;
          const drawH = 76;
          const drawW = 76;
          // 繪製時往上補 (128-114)/128*56 ≈ 6.125px，讓腳踩在 groundY
          const offsetUp = Math.round((128 - 114) / 128 * drawH);
          const py = groundY - drawH + offsetUp;

          ctx.save();
          if (isInbound) {
            // 返程鏡像翻轉：以角色中心點水平翻轉
            ctx.translate(px + drawW / 2, 0);
            ctx.scale(-1, 1);
            ctx.translate(-(px + drawW / 2), 0);
          }

          if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(
              img,
              memberFrame * 128, 0, 128, 128,
              px, py, drawW, drawH
            );
          } else {
            // 未載入完成時 fallback 色塊
            ctx.fillStyle = isPoint ? '#dc2626' : '#3b82f6';
            ctx.fillRect(px + 2, py + drawH - 19, 12, 19);
          }
          ctx.restore();

          // 光錐處理：尖兵是 sprite 時光錐起點改 sprite 前方
          if (isPoint) {
            ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
            ctx.beginPath();
            const beamStartX = isInbound ? px : px + drawW;
            const beamYCenter = py + Math.floor(drawH / 2);
            ctx.moveTo(beamStartX, beamYCenter - 4);
            ctx.lineTo(beamStartX + (isInbound ? -60 : 60), beamYCenter - 18);
            ctx.lineTo(beamStartX + (isInbound ? -60 : 60), beamYCenter + 18);
            ctx.closePath();
            ctx.fill();
          }

        } else {
          // 其他隊員維持現有色塊畫法
          const py = groundY - ((idx % 2 === 0) ? bob : (2 - bob));
          ctx.fillStyle = isPoint ? '#dc2626' : '#3b82f6';
          ctx.fillRect(px + 2, py - 12, 6, 7);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(px + 2, py - 17, 6, 5);
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(px + 2, py - 5, 2, 5);
          ctx.fillRect(px + 6, py - 5, 2, 5);

          if (isPoint) {
            ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
            ctx.beginPath();
            ctx.moveTo(px + 8, py - 10);
            ctx.lineTo(px + 68, py - 24);
            ctx.lineTo(px + 68, py + 2);
            ctx.closePath();
            ctx.fill();
          }
        }
      });
    }

    function renderIndoorFlashlightScene(ctx, w, h, exp) {
      ctx.fillStyle = '#06080b';
      ctx.fillRect(0, 0, w, h);

      const floorY = Math.floor(h * 0.78);
      ctx.fillStyle = '#11161f';
      ctx.fillRect(0, 18, w, floorY - 18);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, floorY, w, h - floorY);

      // 室內貨架與門框剪影
      for (let sx = 40; sx < w - 40; sx += 95) {
        ctx.fillStyle = '#0c1017';
        ctx.fillRect(sx, floorY - 56, 44, 56);
        ctx.strokeStyle = '#1e293b';
        ctx.strokeRect(sx, floorY - 56, 44, 56);
      }

      // 手電筒錐形光束
      const beamX = Math.floor(w * 0.34 + Math.sin(exp.walkCycle * 0.6) * 24);
      const beamY = floorY - 12;
      const grad = ctx.createRadialGradient(beamX + 45, beamY - 8, 6, beamX + 55, beamY - 8, 95);
      grad.addColorStop(0, 'rgba(254, 249, 195, 0.32)');
      grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(beamX, beamY);
      ctx.lineTo(beamX + 130, beamY - 48);
      ctx.lineTo(beamX + 130, beamY + 24);
      ctx.closePath();
      ctx.fill();

      // 搜索人員（SE 走路圖優先，無圖才用剪影）
      const indoorFrame = Math.floor(performance.now() / 140) % 8;
      (exp.squad || []).forEach((member, idx) => {
        const name = member.name || '';
        let seFile = null;
        if (name.includes('陳建宏') || member.pastId === 'cop') seFile = 'walk-chen-jianhong-se.png';
        else if (name.includes('陳佳蓉')) seFile = 'walk-chen-jiarong-se.png';
        const mx = beamX - idx * 44;
        const img = seFile ? getSeImage(seFile) : null;
        if (img && img.complete && img.naturalWidth > 0) {
          const mf = (indoorFrame + idx * 2) % 8;
          ctx.drawImage(img, mf * 128, 0, 128, 128, mx - 38, floorY - 76 + 8, 76, 76);
        } else {
          ctx.fillStyle = '#d97706';
          ctx.fillRect(mx - 6, floorY - 14, 7, 9);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(mx - 6, floorY - 19, 7, 5);
          ctx.fillStyle = '#334155';
          ctx.fillRect(mx - 5, floorY - 5, 5, 5);
        }
      });

      if (exp.floatingTexts && exp.floatingTexts.length > 0) {
        ctx.font = 'bold 10px sans-serif';
        exp.floatingTexts.forEach(ft => {
          ctx.globalAlpha = Math.min(1, ft.life);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
        });
        ctx.globalAlpha = 1;
      }
    }

