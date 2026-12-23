import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

import DiceBox from "./diceengine";
import { ZhuangjiaPage } from './pages/zhuangjia-page';
import { DiceResultPage, RESULT_DISPLAY_SECONDS } from './pages/dice-result-page';
import PlayersPage from './pages/players-page';
import  { DiceGamePannel, type DiceResultType } from './types/dice-game-pannel';
import type { Gamble, Player } from './types/player';
import { keepSession, restoreFromSession } from './types/keep-session';


// 单颗骰子的边长（CSS px）：直接缩放骰子本体，仅在超出视窗容纳范围时自动收敛
const DICE_SIZE = 44;
const COUNTDOWN_SECONDS = 20;
const BET_CLOSED_SECONDS = 3;
const RESULT_DISPLAY_DURATION = RESULT_DISPLAY_SECONDS * 1000;

const diceGamePannel: DiceGamePannel = restoreFromSession() || new DiceGamePannel();
if (diceGamePannel.gameState !== 'betting') {
  diceGamePannel.setGameState('betting');
}

function Zhuangjia() {
  const [diceResult, setDiceResult] = useState<any>(null);
  const [tablePlayers, setTablePlayers] = useState<Player[]>(() => [...diceGamePannel.players]);
  const [gameState, setGameState]=useState<string>(diceGamePannel.gameState);
  const [countdown, setCountdown] = useState<number>(COUNTDOWN_SECONDS);
  const [isCountdownVisible, setIsCountdownVisible] = useState(
    diceGamePannel.gameState === 'betting'
  );
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextRoundTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<number>(COUNTDOWN_SECONDS);
  const openBetFormsRef = useRef(new Set<number>());
  diceGamePannel.onTablePlayersChange(setTablePlayers);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startBettingTimer = () => {
    if (
      timerRef.current
      || openBetFormsRef.current.size > 0
      || diceGamePannel.gameState !== 'betting'
    ) {
      return;
    }

    timerRef.current = setInterval(() => {
      countdownRef.current -= 1;
      setCountdown(countdownRef.current);
      
      if (countdownRef.current <= 0) {
        stopTimer();
        if (diceGamePannel.gameState === 'betting') {
          diceGamePannel.setGameState('closing');
          setGameState('closing');
          countdownRef.current = BET_CLOSED_SECONDS;
          setCountdown(BET_CLOSED_SECONDS);
          timerRef.current = setInterval(() => {
            countdownRef.current -= 1;
            setCountdown(countdownRef.current);

            if (countdownRef.current <= 0) {
              stopTimer();
              setIsCountdownVisible(false);
              rollDice();
            }
          }, 1000);
        }
      }
    }, 1000);
  };

  const startTimer = () => {
    if (nextRoundTimeoutRef.current) {
      clearTimeout(nextRoundTimeoutRef.current);
      nextRoundTimeoutRef.current = null;
    }
    stopTimer();
    diceGamePannel.setGameState('betting');
    setGameState('betting');
    setIsCountdownVisible(true);
    countdownRef.current = COUNTDOWN_SECONDS;
    setCountdown(COUNTDOWN_SECONDS);
    startBettingTimer();
  };

  const startNextRound = () => {
    nextRoundTimeoutRef.current = null;
    diceGamePannel.clearDiceResult();
    diceBox.clear();
    startTimer();
  };

  const scheduleNextRound = () => {
    nextRoundTimeoutRef.current = setTimeout(startNextRound, RESULT_DISPLAY_DURATION);
  };

  diceGamePannel.onDiceRolled('zhuangjia', (value: any) => {
    const resultWithMoney = {
      ...value,
      money: diceGamePannel.zhuangjia.money
    };
    setDiceResult(resultWithMoney);
    setGameState('result');
    setIsCountdownVisible(false);
    scheduleNextRound();
  });

  diceGamePannel.onBetModalChange((playerId, isOpen) => {
    if (isOpen) {
      openBetFormsRef.current.add(playerId);
      stopTimer();
      return;
    }

    openBetFormsRef.current.delete(playerId);
    if (openBetFormsRef.current.size === 0) {
      startBettingTimer();
    }
  });

  const onRollDice = ()=>{
    if (diceGamePannel.gameState !== 'betting' || openBetFormsRef.current.size > 0) return;
    stopTimer();
    setIsCountdownVisible(false);
    rollDice();
    setGameState('rolling');
  };

  // In-progress rolls/results are not restored, so resume with a fresh betting round.
  useEffect(() => {
    startTimer();
    return () => {
      stopTimer();
      if (nextRoundTimeoutRef.current) {
        clearTimeout(nextRoundTimeoutRef.current);
      }
    };
  }, []);

  return <ZhuangjiaPage 
    diceResult={diceResult} 
    players={tablePlayers}
    gameState={gameState} 
    countdown={countdown} 
    isCountdownVisible={isCountdownVisible}
    rollDice={onRollDice} 
  />
}

function DiceResult() {
  const [diceResult, setDiceResult] = useState<any>(null);
  diceGamePannel.onDiceRolled('diceResult', (value: any) => {
    setDiceResult(value);
  });
  return <DiceResultPage diceResult={diceResult} />
}

function Players() {
  const [diceResult, setDiceResult] = useState<any>(null);
  const [players, setPlayers]=useState<any[]>(diceGamePannel.players);
  const [gameState, setGameState] = useState<string>(diceGamePannel.gameState);
  diceGamePannel.onDiceRolled('gameState', setGameState);
  diceGamePannel.onDiceRolled('players', (value: any) => {
    setDiceResult(value);
    setPlayers(diceGamePannel.players);
  });

  const onAddPlayer = (player: any) => {
    diceGamePannel.onAddPlayer(player);
    setPlayers(diceGamePannel.players);
    // 新增用户时保存游戏状态
    keepSession(diceGamePannel);
  }

  const onRemovePlayer = (playerId: number) => {
    diceGamePannel.onRemovePlayer(playerId);
    setPlayers([...diceGamePannel.players]);
    keepSession(diceGamePannel);
  }

  const onClearHistory = () => {
    diceGamePannel.clearHistory();
    setPlayers([...diceGamePannel.players]);
    keepSession(diceGamePannel);
  }

  const onBet=(player_id:string|number, gamble:Gamble)=>{
    if (!diceGamePannel.onBet(player_id, gamble)) return;
    setPlayers(diceGamePannel.players);
    // 玩家投注时保存游戏状态
    keepSession(diceGamePannel);
  }
  
  const onDeposit=(player_id:string|number, amount:number)=>{
    diceGamePannel.onDeposit(player_id, amount);
    setPlayers([...diceGamePannel.players]); // 创建新数组以确保状态更新
    // 玩家注资时保存游戏状态
    keepSession(diceGamePannel);
  }

  return <PlayersPage 
    diceResult={diceResult} 
    players={players} 
    gameState={gameState}
    onAddPlayer={onAddPlayer} 
    onRemovePlayer={onRemovePlayer}
    onClearHistory={onClearHistory}
    onPlayerBet={onBet}
    onPlayerDeposit={onDeposit}
    onBetModalChange={(playerId: number, isOpen: boolean) =>
      diceGamePannel.notifyBetModalChange(playerId, isOpen)
    }
  />
}

const zhuangjia = document.getElementById('zhuangjia')!;
const diceResult = document.getElementById('dice-result')!;
const players = document.getElementById('players')!;

createRoot(zhuangjia).render(
  <StrictMode>
    <Zhuangjia />
  </StrictMode>,
)

createRoot(diceResult).render(
  <StrictMode>
    <DiceResult />
  </StrictMode>,
)

createRoot(players).render(
  <StrictMode>
    <Players />
  </StrictMode>,
)

const initialColorScheme = (() => {
  try {
    return localStorage.getItem("dice-game-color-scheme") === "ivory" ? "ivory" : "ruby";
  } catch {
    return "ruby";
  }
})() as "ruby" | "ivory";

const diceBox = new DiceBox({
  container: "#dice-play-area",
  diceSize: DICE_SIZE,   // 骰子边长（px），直接控制骰子本体大小
  colorScheme: initialColorScheme,
  maxRollMs: 14000,
});

document.addEventListener("dice-color-scheme-change", (event) => {
  const scheme = (event as CustomEvent<{ colorScheme: "ruby" | "ivory" }>).detail?.colorScheme;
  if (scheme === "ruby" || scheme === "ivory") {
    diceBox.updateConfig({ colorScheme: scheme });
  }
});

// 骰子动画和结果展示
function rollDice(){
  if (diceGamePannel.gameState !== 'betting' && diceGamePannel.gameState !== 'closing') return;

  diceGamePannel.setGameState('rolling');
  diceBox.roll(["3d6"]);
}

diceBox.onRollComplete = (rollResult: DiceResultType[]) => {
  diceGamePannel.onRollComplete(rollResult[0]);
  // 投掷结果出来后保存游戏状态
  keepSession(diceGamePannel);
};

diceBox.init();