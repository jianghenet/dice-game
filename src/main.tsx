import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'

import DiceBox from "@3d-dice/dice-box";
import { ZhuangjiaPage } from './pages/zhuangjia-page';
import { DiceResultPage } from './pages/dice-result-page';
import PlayersPage from './pages/players-page';
import  { DiceGamePannel, type DiceResultType } from './types/dice-game-pannel';
import type { Gamble } from './types/player';
import { keepSession, restoreFromSession } from './types/keep-session';


const BoxSizeScale = 8;

const diceGamePannel: DiceGamePannel = restoreFromSession() || new DiceGamePannel();

function Zhuangjia() {
  const [diceResult, setDiceResult] = useState<any>(null);
  const [gameState, setGameState]=useState<string>(diceGamePannel.gameState);

  diceGamePannel.onDiceRolled('zhuangjia', (value: any) => {
    // 将庄家资金添加到结果中
    const resultWithMoney = {
      ...value,
      money: diceGamePannel.zhuangjia.money
    };
    setDiceResult(resultWithMoney);
    setGameState('betting');
  });

  const onRollDice = ()=>{
    rollDice();
    setGameState('rolling');
  }

  return <ZhuangjiaPage diceResult={diceResult} gameState={gameState} rollDice={onRollDice} />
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

  const onBet=(player_id:string|number, gamble:Gamble)=>{
    diceGamePannel.onBet(player_id, gamble);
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
    onAddPlayer={onAddPlayer} 
    onPlayerBet={onBet}
    onPlayerDeposit={onDeposit}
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

const diceBox = new DiceBox({
  assetPath: "assets/",
  origin: "https://unpkg.com/@3d-dice/dice-box@1.1.3/dist/",
  container: "#dice-table",
  theme: "diceOfRolling",
  themeColor: "#ad0079",
  externalThemes: {
    diceOfRolling: "https://www.unpkg.com/@3d-dice/theme-dice-of-rolling@0.2.1",
  },
  offscreen: true,
  scale: BoxSizeScale,
  // physics settings that must be set - defaults are buggy
  throwForce: 5,
  gravity: 1,
  mass: 1,
  spinForce: 6,
  // 第一视角设置
  camera: {
    type: "perspective",
    position: { x: 0, y: 10, z: 15 },
    target: { x: 0, y: 0, z: 0 },
    fov: 45
  }
});

// 骰子动画和结果展示
function rollDice(){
  if (diceGamePannel.gameState !== 'betting') return;

  diceGamePannel.setGameState('rolling');
  diceBox.roll(["3d6"]);
}

diceBox.init().then(async (_world: any) => {
  rollDice();
});

diceBox.onRollComplete = (rollResult: DiceResultType[]) => {
  diceGamePannel.onRollComplete(rollResult[0]);
  // 投掷结果出来后保存游戏状态
  keepSession(diceGamePannel);
};