
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getDefaultPlayerAvatar } from '../types/player';

const dealerAvatars = Object.entries(
  import.meta.glob<string>('../assets/dealer-avatars-cartoon/*.webp', {
    eager: true,
    import: 'default',
    query: '?url&no-inline',
  })
)
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([path, src]) => {
    const id = path.split('/').pop()?.replace(/\.webp$/, '') ?? path;
    return { id, displayName: id, src };
  });

const defaultDealerAvatarIndex = Math.max(
  0,
  dealerAvatars.findIndex(({ id }) => id === '红红')
);
const dealerAvatarStorageKey = 'dice-game-dealer-avatar';
const diceSchemeStorageKey = 'dice-game-color-scheme';
export type DiceColorScheme = 'ruby' | 'ivory';

function getInscribedCircleDiameter(
  radiusX: number,
  radiusY: number,
  topOffset: number,
  margin: number,
) {
  let low = 0;
  let high = Math.min(radiusX, (radiusY - topOffset - margin) / 2);

  if (high <= 0) return 0;

  const fits = (radius: number) => {
    for (let sample = 0; sample <= 128; sample += 1) {
      const x = radius * sample / 128;
      const circleBottom = topOffset + radius + Math.sqrt(Math.max(0, radius ** 2 - x ** 2));
      const arcBottom = radiusY * Math.sqrt(Math.max(0, 1 - (x / radiusX) ** 2));
      if (circleBottom > arcBottom - margin) return false;
    }

    return true;
  };

  for (let iteration = 0; iteration < 18; iteration += 1) {
    const candidate = (low + high) / 2;
    if (fits(candidate)) low = candidate;
    else high = candidate;
  }

  return low * 2;
}

const styles = {
  avatarPickerOverlay: {
    position: 'fixed' as 'fixed',
    inset: 0,
    zIndex: 1000,
    display: 'grid',
    placeItems: 'center',
    padding: '16px',
    boxSizing: 'border-box' as 'border-box',
    background: 'rgba(5, 12, 16, 0.72)',
    backdropFilter: 'blur(7px)',
  },
  avatarPicker: {
    width: 'min(520px, 100%)',
    maxHeight: 'min(84vh, 600px)',
    boxSizing: 'border-box' as 'border-box',
    padding: '16px',
    border: '1px solid rgba(226, 190, 104, 0.72)',
    borderRadius: '20px',
    background: 'linear-gradient(145deg, rgba(24, 67, 51, 0.99), rgba(12, 30, 31, 0.99))',
    boxShadow: '0 24px 70px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 246, 209, 0.12)',
    backdropFilter: 'blur(10px)',
  },
  avatarPickerHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '14px',
    color: '#f5f0e2',
    fontSize: '15px',
    fontWeight: 'bold',
  },
  avatarPickerClose: {
    width: '32px',
    height: '32px',
    border: '1px solid rgba(243, 211, 126, 0.3)',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.06)',
    color: '#f5f0e2',
    fontSize: '18px',
    lineHeight: 1,
    cursor: 'pointer',
  },
  avatarGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(56px, 1fr))',
    gap: '8px',
    maxHeight: 'min(55vh, 400px)',
    overflowY: 'auto' as 'auto',
    padding: '2px',
  },
  avatarOption: {
    display: 'flex',
    flexDirection: 'column' as 'column',
    alignItems: 'center',
    gap: '4px',
    width: '100%',
    maxWidth: '56px',
    justifySelf: 'center',
    padding: '2px 0 4px',
    border: 'none',
    background: 'transparent',
    color: 'rgba(245, 240, 226, 0.86)',
    fontSize: '12px',
    fontWeight: 'bold',
    lineHeight: 1.2,
    cursor: 'pointer',
  },
  avatarOptionSelected: {
    color: '#f3d37e',
  },
  avatarOptionHovered: {
    transform: 'scale(1.06)',
    color: '#f3d37e',
  },
  avatarOptionImage: {
    width: '48px',
    height: '48px',
    display: 'block',
    objectFit: 'cover' as 'cover',
    objectPosition: 'center 28%',
    borderRadius: '50%',
    border: '2px solid rgba(245, 240, 226, 0.28)',
    boxSizing: 'border-box' as 'border-box',
  },
  avatarOptionImageSelected: {
    border: '2px solid #f3d37e',
    boxShadow: '0 0 0 2px rgba(243, 211, 126, 0.24)',
  },
  avatarOptionName: {
    maxWidth: '100%',
    whiteSpace: 'nowrap' as 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  avatarPreview: {
    position: 'fixed' as 'fixed',
    zIndex: 1001,
    width: '176px',
    boxSizing: 'border-box' as 'border-box',
    display: 'flex',
    flexDirection: 'column' as 'column',
    alignItems: 'center',
    gap: '8px',
    padding: '10px',
    border: '1px solid rgba(226, 190, 104, 0.8)',
    borderRadius: '14px',
    background: 'rgba(13, 30, 34, 0.98)',
    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.5)',
    pointerEvents: 'none' as 'none',
  },
  avatarPreviewImage: {
    width: '154px',
    height: '154px',
    display: 'block',
    objectFit: 'cover' as 'cover',
    borderRadius: '10px',
    border: '1px solid rgba(226, 190, 104, 0.75)',
    boxSizing: 'border-box' as 'border-box',
  },
  avatarPreviewName: {
    color: '#f3d37e',
    fontSize: '15px',
    fontWeight: 'bold',
    lineHeight: 1.2,
  },
  diceSchemePicker: {
    position: 'absolute' as 'absolute',
    top: '14px',
    right: '18px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 10px',
    borderRadius: '10px',
    background: 'rgba(8, 32, 25, 0.78)',
    border: '1px solid rgba(226, 190, 104, 0.45)',
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.28)',
    pointerEvents: 'auto' as 'auto',
    zIndex: 5,
  },
  diceSchemeLabel: {
    color: '#e8d39a',
    fontSize: '12px',
  },
  diceSchemeButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '4px 9px',
    borderRadius: '7px',
    border: '1px solid rgba(226, 190, 104, 0.25)',
    background: 'rgba(0, 0, 0, 0.2)',
    color: '#f3ead6',
    fontSize: '12px',
    cursor: 'pointer',
  },
  diceSchemeButtonActive: {
    border: '1px solid #e2be68',
    background: 'rgba(226, 190, 104, 0.22)',
    color: '#fff3d0',
    fontWeight: 'bold' as 'bold',
  },
  diceSchemeSwatch: {
    width: '12px',
    height: '12px',
    borderRadius: '3px',
    display: 'inline-block',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.35)',
  },
};

export function ZhuangjiaPage(props: any) {
  const { gameState, countdown, diceResult, isCountdownVisible, players = [] } = props;
  const zhuangjiaMoney = diceResult?.money ?? 200000;
  const [playerProfitAnimations, setPlayerProfitAnimations] = useState<
    Record<string, { amount: number; token: number }>
  >({});
  const previousPlayerHistoryLengths = useRef(new Map<string, number>());
  const playerProfitTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const playerProfitAnimationToken = useRef(0);
  const [dealerAvatarIndex, setDealerAvatarIndex] = useState(() => {
    try {
      const savedAvatar = localStorage.getItem(dealerAvatarStorageKey);
      const savedIndex = dealerAvatars.findIndex(({ id }) => id === savedAvatar);
      return savedIndex >= 0 ? savedIndex : defaultDealerAvatarIndex;
    } catch (error) {
      console.error('读取荷官头像设置失败:', error);
      return defaultDealerAvatarIndex;
    }
  });
  const [colorScheme, setColorScheme] = useState<DiceColorScheme>(() => {
    try {
      return localStorage.getItem(diceSchemeStorageKey) === 'ivory' ? 'ivory' : 'ruby';
    } catch {
      return 'ruby';
    }
  });
  const chooseColorScheme = (scheme: DiceColorScheme) => {
    setColorScheme(scheme);
    try { localStorage.setItem(diceSchemeStorageKey, scheme); } catch { /* ignore */ }
    document.dispatchEvent(new CustomEvent('dice-color-scheme-change', { detail: { colorScheme: scheme } }));
  };
  const [isAvatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [hoveredAvatar, setHoveredAvatar] = useState<{
    index: number;
    left: number;
    top: number;
  } | null>(null);

  useEffect(() => {
    const previousHistoryLengths = previousPlayerHistoryLengths.current;
    const currentHistoryLengths = new Map<string, number>();
    const changes: Array<{ key: string; amount: number; token: number }> = [];

    players.forEach((player: any, index: number) => {
      const key = String(player.id ?? index);
      const history = Array.isArray(player.history) ? player.history : [];
      const previousLength = previousHistoryLengths.get(key);

      if (previousLength !== undefined && history.length > previousLength) {
        const amount = history
          .slice(previousLength)
          .reduce((total: number, entry: any) => total + Number(entry.profit ?? 0), 0);

        if (Number.isFinite(amount) && amount !== 0) {
          changes.push({
            key,
            amount,
            token: ++playerProfitAnimationToken.current,
          });
        }
      }

      currentHistoryLengths.set(key, history.length);
    });

    previousPlayerHistoryLengths.current = currentHistoryLengths;
    if (changes.length === 0) return;

    setPlayerProfitAnimations((current) => {
      const next = { ...current };
      changes.forEach(({ key, amount, token }) => {
        next[key] = { amount, token };
      });
      return next;
    });

    changes.forEach(({ key, token }) => {
      const previousTimer = playerProfitTimers.current.get(key);
      if (previousTimer) window.clearTimeout(previousTimer);

      const timer = window.setTimeout(() => {
        setPlayerProfitAnimations((current) => {
          if (current[key]?.token !== token) return current;
          const next = { ...current };
          delete next[key];
          return next;
        });
        playerProfitTimers.current.delete(key);
      }, 1600);
      playerProfitTimers.current.set(key, timer);
    });
  }, [players]);

  useEffect(() => () => {
    playerProfitTimers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const chooseDealerAvatar = (index: number) => {
    setDealerAvatarIndex(index);
    setAvatarPickerOpen(false);
    setHoveredAvatar(null);
    try {
      localStorage.setItem(dealerAvatarStorageKey, dealerAvatars[index].id);
    } catch (error) {
      console.error('保存荷官头像设置失败:', error);
    }
  };

  const closeAvatarPicker = () => {
    setAvatarPickerOpen(false);
    setHoveredAvatar(null);
  };

  useEffect(() => {
    const table = document.querySelector<HTMLElement>('#dice-table');
    const playArea = document.querySelector<HTMLElement>('#dice-play-area');
    const scene = document.querySelector<HTMLElement>('.table-scene');
    const dealer = scene?.querySelector<HTMLElement>('.table-scene-dealer');
    const tableSurface = scene?.querySelector<SVGPathElement>('.outer-table-surface');
    const innerArc = scene?.querySelector<SVGPathElement>('.inner-arc');
    const svg = tableSurface?.ownerSVGElement;

    if (!table || !playArea || !scene || !dealer || !tableSurface || !innerArc || !svg) {
      console.error('无法根据牌桌几何信息定位投掷区域');
      return;
    }

    let frame = 0;
    const updateGeometry = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const tableRect = table.getBoundingClientRect();
        const sceneRect = scene.getBoundingClientRect();
        const dealerRect = dealer.getBoundingClientRect();
        const gap = Math.max(3, tableRect.height * 0.005);
        const viewBox = svg.viewBox.baseVal;
        const innerBounds = innerArc.getBBox();
        const arcTop = sceneRect.top + innerBounds.y / viewBox.height * sceneRect.height;
        const arcRadiusX = innerBounds.width / viewBox.width * sceneRect.width / 2;
        // The SVG path is a half-ellipse, so its bounding-box height is the vertical radius.
        const arcRadiusY = innerBounds.height / viewBox.height * sceneRect.height;
        const arcMargin = Math.max(2, tableRect.height * 0.004);
        const surfaceStart = tableSurface.getPointAtLength(0);
        const straightEdgeY = sceneRect.top
          + surfaceStart.y / viewBox.height * sceneRect.height;
        const seats = Array.from(
          scene.querySelectorAll<HTMLElement>('.table-scene-seat'),
          seat => seat.getBoundingClientRect().top,
        );
        const lowerBound = seats.length
          ? Math.min(...seats) - gap
          : sceneRect.top + sceneRect.height * 0.89;
        const upperBound = Math.max(arcTop, straightEdgeY, dealerRect.bottom) + gap;
        const availableHeight = lowerBound - upperBound;

        if (availableHeight <= 0) {
          console.error('荷官与玩家座位之间没有足够空间放置投掷区域');
          return;
        }

        if (window.matchMedia('(max-width: 700px)').matches) {
          const arcCircleDiameter = getInscribedCircleDiameter(
            arcRadiusX,
            arcRadiusY,
            upperBound - arcTop,
            arcMargin,
          );
          const diameter = Math.min(
            tableRect.width * 0.62,
            240,
            availableHeight,
            arcCircleDiameter,
          );
          const circleTop = upperBound;
          const centerPercent = (
            (circleTop + diameter / 2 - tableRect.top) / tableRect.height
          ) * 100;
          playArea.style.setProperty('--dice-area-size', `${diameter}px`);
          playArea.style.setProperty('--dice-area-center', `${centerPercent}%`);
          return;
        }

        const areaWidth = playArea.getBoundingClientRect().width;
        const areaHalfWidth = areaWidth / 2;
        if (areaHalfWidth >= arcRadiusX) {
          console.error('投掷区域宽度超过桌面内弧范围');
          return;
        }

        const arcBottom = arcTop
          + arcRadiusY * Math.sqrt(1 - (areaHalfWidth / arcRadiusX) ** 2)
          - arcMargin;
        const arcAvailableHeight = arcBottom - upperBound;
        if (arcAvailableHeight <= 0) {
          console.error('桌面内弧范围内没有足够空间放置投掷区域');
          return;
        }

        const areaHeight = Math.min(tableRect.height * 0.48, availableHeight, arcAvailableHeight);
        const topPercent = ((upperBound - tableRect.top) / tableRect.height) * 100;
        const bottomPercent = 100 - topPercent - (areaHeight / tableRect.height) * 100;
        playArea.style.setProperty('--dice-area-top', `${topPercent}%`);
        playArea.style.setProperty('--dice-area-bottom', `${bottomPercent}%`);
      });
    };

    const observer = new ResizeObserver(updateGeometry);
    observer.observe(table);
    observer.observe(scene);
    observer.observe(dealer);
    window.addEventListener('resize', updateGeometry);
    updateGeometry();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', updateGeometry);
    };
  }, [players.length]);

  useEffect(() => {
    if (!isAvatarPickerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAvatarPickerOpen(false);
        setHoveredAvatar(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isAvatarPickerOpen]);

  const showAvatarPreview = (index: number, anchor: HTMLElement) => {
    const dialog = anchor.closest('[role="dialog"]');
    const rect = dialog?.getBoundingClientRect() ?? anchor.getBoundingClientRect();
    const previewWidth = 176;
    const previewHeight = 220;
    const margin = 12;
    const gap = 12;
    let left = rect.right + gap;

    if (left + previewWidth > window.innerWidth - margin) {
      left = rect.left - previewWidth - gap;
    }
    if (left < margin) {
      left = Math.max(margin, window.innerWidth - previewWidth - margin);
    }

    const top = Math.max(
      margin,
      Math.min(rect.top + (rect.height - previewHeight) / 2, window.innerHeight - previewHeight - margin)
    );
    setHoveredAvatar({ index, left, top });
  };

  // 倒计时颜色
  const getCountdownColor = () => {
    if (gameState === 'rolling') return { border: '#666', bg: '#f5f5f5', num: '#666' };
    if (countdown > 5) return { border: '#4caf50', bg: '#e8f5e9', num: '#2e7d32' };
    if (countdown > 2) return { border: '#ff9800', bg: '#fff3e0', num: '#e65100' };
    return { border: '#f44336', bg: '#ffebee', num: '#c62828' };
  };

  const cdColor = getCountdownColor();

  return (
    <>
      {isAvatarPickerOpen && createPortal(
          <div
            style={styles.avatarPickerOverlay}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeAvatarPicker();
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Tab') return;
              const focusable = Array.from(
                event.currentTarget.querySelectorAll<HTMLElement>(
                  'button:not(:disabled), [tabindex]:not([tabindex="-1"])',
                ),
              );
              if (focusable.length === 0) return;

              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }}
          >
            <div style={styles.avatarPicker} role="dialog" aria-modal="true" aria-label="选择荷官头像">
              <div style={styles.avatarPickerHeader}>
                <span>选择荷官头像</span>
                <button
                  type="button"
                  style={styles.avatarPickerClose}
                  aria-label="关闭头像选择"
                  autoFocus
                  onClick={closeAvatarPicker}
                >
                  ×
                </button>
              </div>
              <div style={styles.avatarGrid}>
                {dealerAvatars.map((avatar, index) => (
                  <button
                    key={avatar.id}
                    type="button"
                    style={{
                      ...styles.avatarOption,
                      ...(index === dealerAvatarIndex ? styles.avatarOptionSelected : {}),
                      ...(hoveredAvatar?.index === index ? styles.avatarOptionHovered : {}),
                    }}
                    aria-label={`选择荷官 ${avatar.displayName}`}
                    aria-pressed={index === dealerAvatarIndex}
                    title={avatar.displayName}
                    onClick={() => chooseDealerAvatar(index)}
                    onMouseEnter={(event) => showAvatarPreview(index, event.currentTarget)}
                    onMouseLeave={() => setHoveredAvatar(null)}
                    onFocus={(event) => showAvatarPreview(index, event.currentTarget)}
                    onBlur={() => setHoveredAvatar(null)}
                  >
                    <img
                      src={avatar.src}
                      alt=""
                      style={{
                        ...styles.avatarOptionImage,
                        ...(index === dealerAvatarIndex ? styles.avatarOptionImageSelected : {}),
                      }}
                    />
                    <span style={styles.avatarOptionName}>{avatar.displayName}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
        {hoveredAvatar && createPortal(
          <div
            style={{
              ...styles.avatarPreview,
              left: `${hoveredAvatar.left}px`,
              top: `${hoveredAvatar.top}px`,
            }}
            aria-hidden="true"
          >
            <img
              src={dealerAvatars[hoveredAvatar.index].src}
              alt=""
              style={styles.avatarPreviewImage}
            />
            <span style={styles.avatarPreviewName}>
              {dealerAvatars[hoveredAvatar.index].displayName}
            </span>
          </div>,
          document.body
        )}

      {createPortal(
        <div className="table-scene" role="group" aria-label="牌桌座位">
          <svg
            className="table-scene-arcs"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              className="outer-table-surface"
              d="M 6.5 22 H 93.5 A 43.5 67 0 0 1 6.5 22 Z"
            />
            <path d="M 6.5 22 H 93.5 M 6.5 22 A 43.5 67 0 0 0 93.5 22" />
            <path
              className="inner-arc"
              d="M 17 22 H 83 M 17 22 A 33 50 0 0 0 83 22"
            />
          </svg>
          <div className="table-scene-dealer">
            <button
              type="button"
              className="table-scene-dealer-avatar"
              aria-label={`更换荷官头像，当前为${dealerAvatars[dealerAvatarIndex].displayName}`}
              aria-expanded={isAvatarPickerOpen}
              title="点击更换荷官头像"
              onClick={() => setAvatarPickerOpen(true)}
            >
              <img src={dealerAvatars[dealerAvatarIndex].src} alt="" />
            </button>
            <div className="table-scene-dealer-info">
              <span className="table-scene-dealer-name">
                荷官 · {dealerAvatars[dealerAvatarIndex].displayName}
              </span>
              <span className="table-scene-dealer-money">
                {zhuangjiaMoney.toLocaleString()}
                <small className="table-scene-dealer-money-unit">元</small>
              </span>
            </div>
          </div>

          <div className="table-scene-seats">
            {players.length > 0 ? players.map((player: any, index: number) => {
              const playerKey = String(player.id ?? index);
              const profitAnimation = playerProfitAnimations[playerKey];
              const seatArcSpan = Math.min(Math.PI * 2 / 3, Math.PI / 6 * players.length);
              const seatArcStart = (Math.PI + seatArcSpan) / 2;
              const angle = players.length > 1
                ? seatArcStart - (index / (players.length - 1)) * seatArcSpan
                : Math.PI / 2;
              const seatLeft = 50 + 43.5 * Math.cos(angle);
              const seatTop = 22 + 67 * Math.sin(angle);
              const betAmount = (player.gambles ?? []).reduce(
                (sum: number, gamble: any) => sum + Number(gamble.bet || 0),
                0,
              );

              return (
                <div
                  className="table-scene-seat"
                  key={player.id ?? index}
                  style={{
                    left: `${seatLeft}%`,
                    top: `${seatTop}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  aria-label={`玩家 ${player.name}`}
                >
                  <span className="table-scene-player-icon" aria-hidden="true">
                    {getDefaultPlayerAvatar(player.id, index)}
                  </span>
                  {profitAnimation && (
                    <span
                      key={profitAnimation.token}
                      className={`table-scene-player-profit ${profitAnimation.amount > 0 ? 'is-win' : 'is-loss'}`}
                      role="status"
                      aria-label={`${profitAnimation.amount > 0 ? '赢钱' : '输钱'} ${Math.abs(profitAnimation.amount).toLocaleString()}元`}
                    >
                      {profitAnimation.amount > 0 ? '+' : '-'}¥{Math.abs(profitAnimation.amount).toLocaleString()}
                    </span>
                  )}
                  <span className="table-scene-player-name">{player.name}</span>
                  <span className="table-scene-player-money">
                    ¥{Number(player.money).toLocaleString()}
                  </span>
                  {betAmount > 0 && (
                    <span className="table-scene-player-bet">
                      🪙 ¥{betAmount.toLocaleString()}
                    </span>
                  )}
                </div>
              );
            }) : (
              <span className="table-scene-empty">等待玩家入座</span>
            )}
          </div>
        </div>,
        document.getElementById('game-overlay')!
      )}

      {/* 骰子配色切换（玩家可选） */}
      {createPortal(
        <div className="dice-scheme-picker" style={styles.diceSchemePicker} role="group" aria-label="选择骰子配色">
          <span className="dice-scheme-label" style={styles.diceSchemeLabel}>骰子配色</span>
          <button
            type="button"
            className="dice-scheme-button"
            style={{
              ...styles.diceSchemeButton,
              ...(colorScheme === 'ruby' ? styles.diceSchemeButtonActive : {}),
            }}
            aria-label="红色骰子"
            title="红色骰子"
            aria-pressed={colorScheme === 'ruby'}
            onClick={() => chooseColorScheme('ruby')}
          >
            <span className="dice-scheme-swatch" style={{ ...styles.diceSchemeSwatch, background: '#b80f08' }} aria-hidden="true" />
            <span className="dice-scheme-button-label">红色骰子</span>
          </button>
          <button
            type="button"
            className="dice-scheme-button"
            style={{
              ...styles.diceSchemeButton,
              ...(colorScheme === 'ivory' ? styles.diceSchemeButtonActive : {}),
            }}
            aria-label="白色骰子"
            title="白色骰子"
            aria-pressed={colorScheme === 'ivory'}
            onClick={() => chooseColorScheme('ivory')}
          >
            <span className="dice-scheme-swatch" style={{ ...styles.diceSchemeSwatch, background: '#d9cfba' }} aria-hidden="true" />
            <span className="dice-scheme-button-label">白色骰子</span>
          </button>
        </div>,
        document.getElementById('game-overlay')!
      )}

      {/* 倒计时核心区域 */}
      {isCountdownVisible
        && (gameState === 'betting' || gameState === 'closing')
        && createPortal(
        <div
          className={`table-countdown-plaque ${gameState === 'closing' ? 'is-closing' : 'is-betting'}`}
          role="timer"
          aria-label={`${gameState === 'closing' ? '买定离手' : '投注倒计时'} ${countdown} 秒`}
        >
          <div className="table-countdown-label">
            {gameState === 'closing' ? '买定离手' : '投注倒计时'}
          </div>
          <div
            style={{
              borderColor: cdColor.border,
              backgroundColor: cdColor.bg,
            }}
            className="table-countdown-circle"
          >
            <span
              style={{ color: cdColor.num }}
              className="table-countdown-number"
            >
              {String(countdown).padStart(2, '0')}
            </span>
          </div>
        </div>,
        document.getElementById('game-overlay')!
      )}
    </>
  );
}
