
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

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
const tablePlayerEmojis = ['👤', '👩', '👨', '🧑', '👩‍🦰', '👨‍🦱', '🧔', '👩‍🦳'];

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    boxSizing: 'border-box' as 'border-box',
  },
  infoCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: 'rgba(13, 30, 34, 0.86)',
    border: '1px solid rgba(226, 190, 104, 0.62)',
    borderRadius: '12px',
    padding: '8px 12px',
    boxShadow: '0 8px 24px rgba(3, 10, 20, 0.28)',
    backdropFilter: 'blur(8px)',
  },
  dealerAvatar: {
    width: '46px',
    height: '46px',
    objectFit: 'cover' as 'cover',
    objectPosition: '50% 26%',
    borderRadius: '50%',
    border: '2px solid rgba(226, 190, 104, 0.9)',
    boxSizing: 'border-box' as 'border-box',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
  },
  avatarButton: {
    width: '46px',
    height: '46px',
    position: 'relative' as 'relative',
    flexShrink: 0,
    padding: 0,
    border: 'none',
    borderRadius: '50%',
    background: 'transparent',
    cursor: 'pointer',
  },
  avatarEditBadge: {
    position: 'absolute' as 'absolute',
    right: '-2px',
    bottom: '-2px',
    width: '17px',
    height: '17px',
    display: 'grid',
    placeItems: 'center',
    border: '1px solid rgba(13, 30, 34, 0.9)',
    borderRadius: '50%',
    background: '#f3d37e',
    color: '#152235',
    fontSize: '10px',
    fontWeight: 'bold',
    lineHeight: 1,
  },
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
  dealerInfo: {
    minWidth: 0,
  },
  infoTitle: {
    fontSize: '11px',
    color: 'rgba(245, 240, 226, 0.72)',
    fontWeight: 'bold',
    marginBottom: '2px',
  },
  moneyValue: {
    fontSize: 'clamp(19px, 1.7vw, 24px)',
    fontWeight: 'bold',
    color: '#f3d37e',
    letterSpacing: '-0.03em',
    whiteSpace: 'nowrap' as 'nowrap',
  },
  moneyUnit: {
    fontSize: '11px',
    color: 'rgba(245, 240, 226, 0.68)',
    marginLeft: '4px',
  },
};

export function ZhuangjiaPage(props: any) {
  const { gameState, countdown, diceResult, isCountdownVisible, players = [] } = props;
  const zhuangjiaMoney = diceResult?.money ?? 200000;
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
  const [isAvatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [hoveredAvatar, setHoveredAvatar] = useState<{
    index: number;
    left: number;
    top: number;
  } | null>(null);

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
    const svg = tableSurface?.ownerSVGElement;

    if (!table || !playArea || !scene || !dealer || !tableSurface || !svg) {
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
        const surfaceStart = tableSurface.getPointAtLength(0);
        const straightEdgeY = sceneRect.top
          + surfaceStart.y / svg.viewBox.baseVal.height * sceneRect.height;
        const seats = Array.from(
          scene.querySelectorAll<HTMLElement>('.table-scene-seat'),
          seat => seat.getBoundingClientRect().top,
        );
        const lowerBound = seats.length
          ? Math.min(...seats) - gap
          : sceneRect.top + sceneRect.height * 0.89;
        const upperBound = Math.max(straightEdgeY, dealerRect.bottom) + gap;
        const availableHeight = lowerBound - upperBound;

        if (availableHeight <= 0) {
          console.error('荷官与玩家座位之间没有足够空间放置投掷区域');
          return;
        }

        if (window.matchMedia('(max-width: 700px)').matches) {
          const diameter = Math.min(tableRect.width * 0.46, 160, availableHeight);
          const circleTop = upperBound + (availableHeight - diameter) / 2;
          const centerPercent = (
            (circleTop + diameter / 2 - tableRect.top) / tableRect.height
          ) * 100;
          playArea.style.setProperty('--dice-area-size', `${diameter}px`);
          playArea.style.setProperty('--dice-area-center', `${centerPercent}%`);
          return;
        }

        const areaHeight = Math.min(tableRect.height * 0.32, availableHeight);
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
    <div className="dealer-panel" style={styles.container}>
      {/* 庄家 */}
      <div style={styles.infoCard}>
        <button
          type="button"
          style={styles.avatarButton}
          aria-label="选择荷官头像"
          aria-expanded={isAvatarPickerOpen}
          title="选择荷官头像"
          onClick={() => setAvatarPickerOpen((open) => !open)}
        >
          <img src={dealerAvatars[dealerAvatarIndex].src} alt="" style={styles.dealerAvatar} />
          <span style={styles.avatarEditBadge} aria-hidden="true">换</span>
        </button>
        <div style={styles.dealerInfo}>
          <div style={styles.infoTitle}>荷官 · {dealerAvatars[dealerAvatarIndex].displayName}</div>
          <div>
            <span style={styles.moneyValue}>{zhuangjiaMoney.toLocaleString()}</span>
            <span style={styles.moneyUnit}>元</span>
          </div>
        </div>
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
      </div>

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
              title="点击更换荷官头像"
              onClick={() => setAvatarPickerOpen(true)}
            >
              <img src={dealerAvatars[dealerAvatarIndex].src} alt="" />
            </button>
            <span className="table-scene-dealer-name">
              荷官 · {dealerAvatars[dealerAvatarIndex].displayName}
            </span>
          </div>

          <div className="table-scene-seats">
            {players.length > 0 ? players.map((player: any, index: number) => {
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
                    {tablePlayerEmojis[index % tablePlayerEmojis.length]}
                  </span>
                  <span className="table-scene-player-name">{player.name}</span>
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
    </div>
  );
}
