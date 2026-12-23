import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Gamble, Player, GAMBLE_RULES, getDefaultPlayerAvatar } from "../types/player";

type GameDialogProps = {
  title: string;
  subtitle?: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
};

type PlayerManagementConfirmation =
  | { type: "remove-player"; id: number; name: string; hasPendingBets: boolean }
  | { type: "clear-history" };

function GameDialog({ title, subtitle, wide = false, onClose, children }: GameDialogProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const layers = document.querySelectorAll(".game-dialog-backdrop");
      if (layers[layers.length - 1] !== layerRef.current) return;

      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;
      const focusableElements = Array.from(
        layerRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
      if (focusableElements.length === 0) {
        event.preventDefault();
        layerRef.current?.querySelector<HTMLElement>(".game-dialog")?.focus();
        return;
      }

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousActiveElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.addEventListener("keydown", handleKeyDown);
    const focusFrame = window.requestAnimationFrame(() => {
      const dialogContent = layerRef.current?.querySelector(".game-dialog-content");
      const firstFocusable = dialogContent?.querySelector<HTMLElement>(
        'input:not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)',
      );
      (firstFocusable ?? layerRef.current?.querySelector<HTMLElement>(".game-dialog"))?.focus();
    });

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.cancelAnimationFrame(focusFrame);
      if (previousActiveElement?.isConnected) previousActiveElement.focus();
    };
  }, []);

  return createPortal(
    <div
      ref={layerRef}
      className="game-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`game-dialog${wide ? " game-dialog--wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="game-dialog-header">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            type="button"
            className="game-dialog-close"
            aria-label="关闭弹窗"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="game-dialog-content">{children}</div>
      </section>
    </div>,
    document.body,
  );
}

// 添加玩家表单的样式
const styles = {
  addPlayerForm: {
    position: "absolute" as "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    backgroundColor: "white",
    padding: "20px",
    borderRadius: "8px",
    boxShadow: "0 4px 8px rgba(0, 0, 0, 0.2)",
    zIndex: 1000,
    width: "300px",
  },
  overlay: {
    position: "fixed" as "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    zIndex: 999,
  },
  formGroup: {
    marginBottom: "25px",
  },
  label: {
    display: "block",
    marginBottom: "10px",
    fontWeight: "bold" as "bold",
    fontSize: "18px",
    color: "#333",
  },
  input: {
    width: "100%",
    padding: "8px",
    borderRadius: "4px",
    border: "1px solid #ccc",
    boxSizing: "border-box" as "border-box",
  },
  formButtons: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: "20px",
  },
  button: {
    padding: "12px 24px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "16px",
    fontWeight: "bold" as "bold",
    transition: "all 0.2s ease",
  },
  confirmButton: {
    backgroundColor: "#4CAF50",
    color: "white",
    border: "none",
    boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
    "&:hover": {
      backgroundColor: "#45a049",
    },
  },
  cancelButton: {
    backgroundColor: "#f44336",
    color: "white",
    border: "none",
    boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
    "&:hover": {
      backgroundColor: "#d32f2f",
    },
  },
  addButton: {
    backgroundColor: "#b98a32",
    color: "#fff",
    border: "none",
    padding: "9px 16px",
    borderRadius: "8px",
    cursor: "pointer",
    marginBottom: "0",
    fontWeight: "bold" as "bold",
  },
  dangerActionButton: {
    backgroundColor: "#a83232",
    color: "#fff",
    border: "none",
    padding: "9px 16px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "bold" as "bold",
  },
  disabledActionButton: {
    opacity: 0.5,
    cursor: "not-allowed",
  },
  betForm: {
    position: "absolute" as "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    backgroundColor: "white",
    padding: "40px",
    borderRadius: "16px",
    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.3)",
    zIndex: 1000,
    width: "960px",
    maxHeight: "90vh",
    overflowY: "auto" as "auto",
  },
  ruleItem: {
    padding: "20px",
    borderRadius: "12px",
    cursor: "pointer",
    border: "1px solid #e0e0e0",
    transition: "all 0.3s ease",
    boxShadow: "0 4px 8px rgba(0,0,0,0.08)",
    backgroundColor: "#ffffff",
    position: "relative" as "relative",
    overflow: "hidden" as "hidden",
    "&:hover": {
      transform: "translateY(-3px)",
      boxShadow: "0 6px 12px rgba(0,0,0,0.12)",
    },
  },
  ruleItemSelected: {
    backgroundColor: "#e3f2fd",
    border: "1px solid #2196F3",
    boxShadow: "0 6px 14px rgba(33,150,243,0.25)",
  },
  ruleName: {
    fontWeight: "bold" as "bold",
    fontSize: "18px",
  },
  ruleDescription: {
    fontSize: "16px",
    color: "#666",
    marginTop: "8px",
    lineHeight: "1.5",
  },
  ruleOdds: {
    color: "#e91e63",
    fontWeight: "bold" as "bold",
    fontSize: "16px",
    marginTop: "8px",
  },
  betAmountInput: {
    width: "100%",
    padding: "16px",
    marginTop: "15px",
    borderRadius: "10px",
    border: "2px solid #e0e0e0",
    boxSizing: "border-box" as "border-box",
    fontSize: "18px",
    transition: "all 0.3s ease",
    "&:focus": {
      borderColor: "#2196F3",
      outline: "none",
      boxShadow: "0 0 0 3px rgba(33,150,243,0.2)",
    },
  },
  specificNumberSelect: {
    width: "100%",
    padding: "16px",
    marginTop: "10px",
    borderRadius: "10px",
    border: "2px solid #e0e0e0",
    fontSize: "18px",
    transition: "all 0.3s ease",
    "&:focus": {
      borderColor: "#2196F3",
      outline: "none",
      boxShadow: "0 0 0 3px rgba(33,150,243,0.2)",
    },
  },
};

export default function PlayersPage(props: any) {
  // 从props获取初始玩家列表，如果没有则使用空数组
  const initialPlayers = props.players || [];
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [showAddForm, setShowAddForm] = useState(false);
  const [activeTab, setActiveTab] = useState<"players" | "history">("players");
  const [historySortDirection, setHistorySortDirection] = useState<
    "asc" | "desc"
  >("desc");
  const [managementConfirmation, setManagementConfirmation] =
    useState<PlayerManagementConfirmation | null>(null);

  const onAddPlayer = (player: Player) => {
    props.onAddPlayer(player);
    setShowAddForm(false);
  };

  // 处理玩家下注
  const handlePlayerBet = (playerId: number, gamble: Gamble) => {
    if (props.onPlayerBet) {
      props.onPlayerBet(playerId, gamble);
    }
  };

  // 处理玩家注资
  const handlePlayerDeposit = (playerId: number, amount: number) => {
    if (props.onPlayerDeposit) {
      props.onPlayerDeposit(playerId, amount);
    }
  };

  const requestPlayerRemoval = (player: Pick<Player, "id" | "name">, hasPendingBets: boolean) => {
    if (player.id === undefined) {
      console.error("无法删除没有有效 ID 的玩家");
      return;
    }

    setManagementConfirmation({
      type: "remove-player",
      id: player.id,
      name: player.name,
      hasPendingBets,
    });
  };

  const confirmManagementAction = () => {
    if (!managementConfirmation) return;

    if (managementConfirmation.type === "remove-player") {
      props.onRemovePlayer(managementConfirmation.id);
    } else {
      props.onClearHistory();
    }

    setManagementConfirmation(null);
  };

  useEffect(() => {
    setPlayers(props.players);
  }, [props.players]);

  const historyData = players.flatMap((player) =>
    (player.history || []).map((entry, index) => ({
      ...entry,
      playerName: player.name,
      playerId: player.id,
      entryId: index,
    })),
  );
  const sortedHistoryData = [...historyData].sort((a, b) => {
    const timeA = a.timestamp ?? a.round;
    const timeB = b.timestamp ?? b.round;
    return historySortDirection === "desc" ? timeB - timeA : timeA - timeB;
  });
  const formatHistoryTime = (timestamp?: number) =>
    timestamp
      ? new Intl.DateTimeFormat("zh-CN", {
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(timestamp)
      : "—";

  return (
    <div className="players-panel">
      <div className="players-panel-header">
        <div className="players-panel-heading">
          <div
            className="players-panel-tabs"
            role="tablist"
            aria-label="玩家和历史记录"
          >
            <button
              type="button"
              id="players-tab"
              className="player-tab"
              role="tab"
              aria-selected={activeTab === "players"}
              aria-controls="players-tab-panel"
              onClick={() => setActiveTab("players")}
            >
              玩家
              {activeTab === "players" && (
                <span className="player-count">{players.length} 位</span>
              )}
            </button>
            <button
              type="button"
              id="history-tab"
              className="player-tab"
              role="tab"
              aria-selected={activeTab === "history"}
              aria-controls="history-tab-panel"
              onClick={() => {
                setShowAddForm(false);
                setActiveTab("history");
              }}
            >
              历史
              <span className="panel-tab-count">{historyData.length}</span>
            </button>
          </div>
        </div>
        {activeTab === "players" && (
          <button
            type="button"
            className="players-add-button"
            style={styles.addButton}
            aria-label="添加玩家"
            title="添加玩家"
            onClick={() => setShowAddForm(true)}
          >
            <span className="players-add-icon" aria-hidden="true">+</span>
            <span className="players-add-label-full" aria-hidden="true">添加玩家</span>
            <span className="players-add-label-short" aria-hidden="true">添加</span>
          </button>
        )}
        {activeTab === "history" && (
          <button
            type="button"
            style={{
              ...styles.dangerActionButton,
              ...(historyData.length === 0 ? styles.disabledActionButton : {}),
            }}
            onClick={() => setManagementConfirmation({ type: "clear-history" })}
            disabled={historyData.length === 0}
          >
            清空历史
          </button>
        )}
      </div>

      {activeTab === "players" ? (
        <div
          className="players-div"
          id="players-tab-panel"
          role="tabpanel"
          aria-labelledby="players-tab"
        >
          {showAddForm && (
            <PlayerForm
              initialValues={{}}
              onAddPlayer={onAddPlayer}
              onClose={() => setShowAddForm(false)}
            />
          )}

          {players.length > 0 ? (
            <div className="player-cards" role="list" aria-label="玩家列表">
              {players.map((player: Player, index: number) => (
                <PlayerCard
                  key={player.id}
                  id={player.id}
                  name={player.name}
                  avatar={getDefaultPlayerAvatar(player.id, index)}
                  money={player.money}
                  gambles={player.gambles}
                  lastRoundGambles={player.lastRoundGambles}
                  lastRoundProfit={player.lastRoundProfit}
                  gameState={props.gameState}
                  onBetModalChange={props.onBetModalChange}
                  onPlayerBet={handlePlayerBet}
                  onDeposit={handlePlayerDeposit}
                  onRequestRemovePlayer={requestPlayerRemoval}
                />
              ))}
            </div>
          ) : (
            <div className="player-cards-empty" role="status">
              暂无玩家，请点击“添加玩家”按钮添加
            </div>
          )}
        </div>
      ) : (
        <div
          className="players-history-panel"
          id="history-tab-panel"
          role="tabpanel"
          aria-labelledby="history-tab"
        >
          <div className="players-history-table-wrap">
            <table className="players-history-table">
              <thead>
                <tr>
                  <th
                    aria-sort={
                      historySortDirection === "desc"
                        ? "descending"
                        : "ascending"
                    }
                  >
                    <button
                      type="button"
                      className="history-sort-button"
                      aria-label={`按时间${historySortDirection === "desc" ? "升序" : "降序"}排序`}
                      onClick={() =>
                        setHistorySortDirection((direction) =>
                          direction === "desc" ? "asc" : "desc",
                        )
                      }
                    >
                      时间{" "}
                      <span aria-hidden="true">
                        {historySortDirection === "desc" ? "↓" : "↑"}
                      </span>
                    </button>
                  </th>
                  <th>玩家</th>
                  <th>骰子</th>
                  <th>下注玩法</th>
                  <th>盈亏</th>
                </tr>
              </thead>
              <tbody>
                {sortedHistoryData.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="players-history-empty">
                      暂无历史记录
                    </td>
                  </tr>
                ) : (
                  sortedHistoryData.map((item) => (
                    <tr
                      key={`${item.playerId ?? item.playerName}-${item.round}-${item.entryId}`}
                    >
                      <td className="history-time">
                        {formatHistoryTime(item.timestamp)}
                        <span>第 {item.round} 局</span>
                      </td>
                      <td>{item.playerName}</td>
                      <td className="history-dice-result">
                        {item.diceResult?.values?.join(" / ") ?? "—"}
                        <span>（点数 {item.diceResult?.sum ?? "—"}）</span>
                      </td>
                      <td
                        className="history-bets"
                        title={item.gambles
                          ?.map((gamble) => gamble.name)
                          .join("、")}
                      >
                        {item.gambles
                          ?.map((gamble) => gamble.name)
                          .join("、") || "未下注"}
                      </td>
                      <td
                        className={`history-profit ${item.profit >= 0 ? "is-positive" : "is-negative"}`}
                      >
                        {item.profit >= 0 ? "+" : "−"}
                        {Math.abs(item.profit).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {managementConfirmation && (
        <GameDialog
          title={managementConfirmation.type === "remove-player" ? "删除玩家" : "清空历史记录"}
          subtitle="此操作不可撤销"
          onClose={() => setManagementConfirmation(null)}
        >
          <div className="game-dialog-form">
            <p className="management-confirmation-message">
              {managementConfirmation.type === "remove-player"
                ? `确定删除玩家“${managementConfirmation.name}”吗？删除后也会移除该玩家的历史记录。${managementConfirmation.hasPendingBets ? "该玩家本局未结算的下注也会一并移除。" : ""}`
                : "确定清空所有玩家的历史记录吗？玩家余额和本局下注不会改变。"}
            </p>
            <div className="game-dialog-actions">
              <button
                type="button"
                className="game-dialog-button is-danger"
                onClick={confirmManagementAction}
              >
                {managementConfirmation.type === "remove-player" ? "确认删除" : "确认清空"}
              </button>
              <button
                type="button"
                className="game-dialog-button"
                onClick={() => setManagementConfirmation(null)}
              >
                取消
              </button>
            </div>
          </div>
        </GameDialog>
      )}
    </div>
  );
}

function PlayerCard(props: any) {
  const [showBetForm, setShowBetForm] = useState(false);
  const [showDepositForm, setShowDepositForm] = useState(false);

  useEffect(() => {
    if (props.gameState !== "betting" && showBetForm) {
      setShowBetForm(false);
      props.onBetModalChange?.(props.id, false);
    }
  }, [props.gameState, props.id, props.onBetModalChange, showBetForm]);

  // 直接使用props.gambles，不再使用本地状态
  const gambles = props.gambles || [];

  const handleBetSubmit = (playerId: number, gamble: Gamble) => {
    if (props.gameState !== "betting") return;
    // 调用父组件处理下注
    props.onPlayerBet(playerId, gamble);
    handleCloseBetForm();
  };

  const handleBetClick = () => {
    if (props.gameState !== "betting") return;
    setShowBetForm(true);
    props.onBetModalChange?.(props.id, true);
  };

  const handleCloseBetForm = () => {
    setShowBetForm(false);
    props.onBetModalChange?.(props.id, false);
  };

  const handleDepositClick = () => {
    setShowDepositForm(true);
  };

  const handleCloseDepositForm = () => {
    setShowDepositForm(false);
  };

  const handleDepositSubmit = (amount: number) => {
    if (props.onDeposit) {
      props.onDeposit(props.id, amount);
    }
    setShowDepositForm(false);
  };

  // 计算当前玩家总下注金额
  const totalBetAmount = gambles.reduce(
    (sum: number, gamble: any) => sum + gamble.bet,
    0,
  );

  // 计算玩家当前可用余额
  const availableBalance = props.money - totalBetAmount;

  // 判断玩家是否可以下注（余额必须大于0）
  const canBet = availableBalance > 0 && props.gameState === "betting";

  return (
    <>
      <article className="player-card" role="listitem">
        <header className="player-card-header">
          <div className="player-card-topline">
            <div className="player-card-identity">
              <span className="player-card-avatar" aria-hidden="true">{props.avatar}</span>
              <div className="player-card-name-copy">
                <span className="player-card-eyebrow">玩家</span>
                <h3 className="player-card-name">{props.name}</h3>
              </div>
            </div>
            <button
              type="button"
              className="player-card-remove"
              onClick={() => props.onRequestRemovePlayer(
                { id: props.id, name: props.name },
                gambles.length > 0,
              )}
              aria-label={`删除玩家${props.name}`}
              title={`删除玩家${props.name}`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
              </svg>
            </button>
          </div>
          <div className="player-card-balance">
            <div className="player-card-balance-copy">
              <span className="player-card-eyebrow">可用余额</span>
              <strong className={availableBalance <= 0 ? "is-depleted" : ""}>
                ¥{availableBalance.toLocaleString()}
              </strong>
            </div>
            <button
              type="button"
              className="player-card-button is-deposit"
              onClick={handleDepositClick}
            >
              注资
            </button>
          </div>
        </header>

        <div className="player-card-details">
          <section className="player-card-section" aria-label="上局结果">
            <h4>上局结果</h4>
            {props.lastRoundGambles && props.lastRoundGambles.length > 0 ? (
              <>
                <ul className="player-round-list">
                  {props.lastRoundGambles.map((gamble: any, index: number) => {
                    const profit = Number(gamble.profit ?? 0);
                    const isWin = gamble.result === "win";
                    const resultText = isWin
                      ? `赢 +¥${Math.abs(profit).toLocaleString()}`
                      : `输 −¥${Math.abs(profit).toLocaleString()}`;
                    const diceValues = gamble.diceResult?.values?.join(", ");

                    return (
                      <li key={index} className="player-round-item">
                        <div className="player-round-item-heading">
                          <strong>{gamble.name}</strong>
                          <span className={`player-round-profit ${isWin ? "is-positive" : "is-negative"}`}>
                            {resultText}
                          </span>
                        </div>
                        <span className="player-round-item-detail">
                          下注 ¥{Number(gamble.bet ?? 0).toLocaleString()}
                          {gamble.diceResult && (
                            <> · 骰子 {diceValues || "—"}（和 {gamble.diceResult.sum ?? "—"}）</>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <div className={`player-round-total ${props.lastRoundProfit >= 0 ? "is-positive" : "is-negative"}`}>
                  <span>上局净盈亏</span>
                  <strong>
                    {props.lastRoundProfit >= 0 ? "+" : "−"}¥{Math.abs(props.lastRoundProfit).toLocaleString()}
                  </strong>
                </div>
              </>
            ) : (
              <p className="player-card-empty-detail">无上局记录</p>
            )}
          </section>

          <section className="player-card-section" aria-label="本局玩法">
            <h4>本局玩法</h4>
            {gambles.length > 0 ? (
              <div className="player-gamble-list">
                {gambles.map((gamble: any, index: number) => (
                  <span key={index} className="player-gamble-tag">
                    {gamble.name}: ¥{Number(gamble.bet).toLocaleString()}
                  </span>
                ))}
              </div>
            ) : (
              <p className="player-card-empty-detail">暂未下注</p>
            )}
          </section>
        </div>

        <footer className="player-card-footer">
          <div className="player-card-actions">
            <button
              type="button"
              className="player-card-button is-bet"
              onClick={handleBetClick}
              disabled={!canBet}
              title={
                !canBet
                  ? availableBalance <= 0
                    ? "余额不足，请先注资"
                    : "当前已停止下注"
                  : ""
              }
            >
              下注
            </button>
          </div>
        </footer>
      </article>
      {showBetForm && (
        <BetForm
          id={props.id}
          name={props.name}
          money={availableBalance}
          onPlayerBet={handleBetSubmit}
          onClose={handleCloseBetForm}
        />
      )}
      {showDepositForm && (
        <DepositForm
          id={props.id}
          onDeposit={handleDepositSubmit}
          onClose={handleCloseDepositForm}
        />
      )}
    </>
  );
}

function BetForm(props: any) {
  const [selectedRule, setSelectedRule] = useState<any>(null);
  const [betAmount, setBetAmount] = useState(100);
  const [specificNumber, setSpecificNumber] = useState<number>(1);
  const [validationError, setValidationError] = useState("");

  // 确保初始下注金额不超过可用余额
  useEffect(() => {
    if (props.money < 100) {
      setBetAmount(props.money > 0 ? props.money : 0);
    }
  }, [props.money]);

  const handleRuleSelect = (rule: any) => {
    setSelectedRule(rule);
    setValidationError("");
  };

  const handleBetSubmit = () => {
    if (!selectedRule) {
      setValidationError("请选择一种玩法。");
      return;
    }

    if (betAmount <= 0) {
      setValidationError("下注金额必须大于 0。");
      return;
    }

    if (props.money <= 0) {
      setValidationError("余额不足，请先注资。");
      return;
    }

    if (betAmount > props.money) {
      setValidationError("下注金额不能超过当前可用资金。");
      return;
    }

    // 创建新的下注
    let gambleName = selectedRule.name;
    if (selectedRule.requiresSpecificNumber) {
      gambleName = `${specificNumber}点${selectedRule.name}`;
    }

    const newGamble = new Gamble(
      gambleName,
      selectedRule.rule,
      selectedRule.odds,
      betAmount,
      "",
      selectedRule.id,
      gambleName,
    );

    // 调用父组件的下注处理函数
    if (props.onPlayerBet) {
      props.onPlayerBet(props.id, newGamble);
    }

    // 关闭表单
    props.onClose();
    setSelectedRule(null);
    setBetAmount(100);
  };
  return (
    <GameDialog
      title="选择下注玩法"
      subtitle={`玩家 ${props.name} · 可用余额 ¥${props.money.toLocaleString()}`}
      wide
      onClose={props.onClose}
    >
      <div className="game-dialog-form">
        <div className="bet-rule-grid" role="group" aria-label="下注玩法">
          {GAMBLE_RULES.map((rule) => (
            <button
              key={rule.id}
              type="button"
              className={`bet-rule-card${selectedRule?.id === rule.id ? " is-selected" : ""}`}
              aria-pressed={selectedRule?.id === rule.id}
              onClick={() => handleRuleSelect(rule)}
            >
              <span className="bet-rule-name">{rule.name}</span>
              <span className="bet-rule-description">{rule.description}</span>
              <span className="bet-rule-odds">
                赔率: 1赔{rule.odds}
              </span>
            </button>
          ))}
        </div>

        {selectedRule?.requiresSpecificNumber && (
          <div className="game-dialog-field">
            <label htmlFor={`bet-specific-number-${props.id}`}>选择指定点数</label>
            <select
              id={`bet-specific-number-${props.id}`}
              className="game-dialog-input"
              value={specificNumber}
              onChange={(e) => setSpecificNumber(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6].map((num) => (
                <option key={num} value={num}>
                  {num}点
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="game-dialog-field">
          <label htmlFor={`bet-amount-${props.id}`}>下注金额</label>
          <input
            id={`bet-amount-${props.id}`}
            className="game-dialog-input"
            type="number"
            value={betAmount}
            onChange={(e) => {
              setBetAmount(Number(e.target.value));
              setValidationError("");
            }}
            min="1"
            max={props.money}
          />
        </div>

        {validationError && (
          <p className="game-dialog-error" role="alert">{validationError}</p>
        )}

        <div className="game-dialog-actions">
          <button
            type="button"
            className="game-dialog-button is-primary"
            onClick={handleBetSubmit}
            disabled={!selectedRule}
          >
            确认下注
          </button>
          <button
            type="button"
            className="game-dialog-button"
            onClick={props.onClose}
          >
            取消
          </button>
        </div>
      </div>
    </GameDialog>
  );
}

function DepositForm(props: any) {
  const [depositAmount, setDepositAmount] = useState(1000);
  const [validationError, setValidationError] = useState("");

  const handleDepositSubmit = () => {
    if (depositAmount <= 0) {
      setValidationError("注资金额必须大于 0。");
      return;
    }

    props.onDeposit(depositAmount);
  };

  return (
    <GameDialog title="玩家注资" subtitle="为当前玩家补充游戏资金" onClose={props.onClose}>
      <div className="game-dialog-form">
        <div className="game-dialog-field">
          <label htmlFor={`deposit-amount-${props.id}`}>注资金额</label>
          <input
            id={`deposit-amount-${props.id}`}
            className="game-dialog-input"
            type="number"
            value={depositAmount}
            onChange={(e) => {
              setDepositAmount(Number(e.target.value));
              setValidationError("");
            }}
            min="1"
          />
        </div>

        {validationError && (
          <p className="game-dialog-error" role="alert">{validationError}</p>
        )}

        <div className="game-dialog-actions">
          <button
            type="button"
            className="game-dialog-button is-primary"
            onClick={handleDepositSubmit}
          >
            确认注资
          </button>
          <button
            type="button"
            className="game-dialog-button"
            onClick={props.onClose}
          >
            取消
          </button>
        </div>
      </div>
    </GameDialog>
  );
}

function PlayerForm(props: any) {
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerMoney, setNewPlayerMoney] = useState(1000);
  const [validationError, setValidationError] = useState("");

  // 添加玩家函数
  const handleAddPlayer = () => {
    if (!newPlayerName.trim()) {
      setValidationError("请输入玩家名称。");
      return;
    }

    if (newPlayerMoney <= 0) {
      setValidationError("初始资金必须大于 0。");
      return;
    }

    props.onAddPlayer({
      name: newPlayerName,
      money: newPlayerMoney,
    });
  };

  return (
    <GameDialog title="添加新玩家" subtitle="邀请玩家加入当前牌桌" onClose={props.onClose}>
      <div className="game-dialog-form">
        <div className="game-dialog-field">
          <label htmlFor="new-player-name">玩家名称</label>
          <input
            id="new-player-name"
            className="game-dialog-input"
            type="text"
            value={newPlayerName}
            onChange={(e) => {
              setNewPlayerName(e.target.value);
              setValidationError("");
            }}
            placeholder="请输入玩家名称"
          />
        </div>

        <div className="game-dialog-field">
          <label htmlFor="new-player-money">初始资金</label>
          <input
            id="new-player-money"
            className="game-dialog-input"
            type="number"
            value={newPlayerMoney}
            onChange={(e) => {
              setNewPlayerMoney(Number(e.target.value));
              setValidationError("");
            }}
            min="0"
          />
        </div>

        {validationError && (
          <p className="game-dialog-error" role="alert">{validationError}</p>
        )}

        <div className="game-dialog-actions">
          <button
            type="button"
            className="game-dialog-button is-primary"
            onClick={handleAddPlayer}
          >
            确认
          </button>
          <button
            type="button"
            className="game-dialog-button"
            onClick={props.onClose}
          >
            取消
          </button>
        </div>
      </div>
    </GameDialog>
  );
}
