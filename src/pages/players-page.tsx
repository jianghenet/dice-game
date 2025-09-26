import { StrictMode, useEffect, useState } from "react";
import { Gamble, Player, GAMBLE_RULES } from "../types/player";
import { createRoot } from "react-dom/client";

// 添加玩家表单的样式
const styles = {
  addPlayerForm: {
    position: 'absolute' as 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
    zIndex: 1000,
    width: '300px',
  },
  overlay: {
    position: 'fixed' as 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 999,
  },
  formGroup: {
    marginBottom: '25px',
  },
  label: {
    display: 'block',
    marginBottom: '10px',
    fontWeight: 'bold' as 'bold',
    fontSize: '18px',
    color: '#333',
  },
  input: {
    width: '100%',
    padding: '8px',
    borderRadius: '4px',
    border: '1px solid #ccc',
    boxSizing: 'border-box' as 'border-box',
  },
  formButtons: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: '20px',
  },
  button: {
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold' as 'bold',
    transition: 'all 0.2s ease',
  },
  confirmButton: {
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
    '&:hover': {
      backgroundColor: '#45a049',
    }
  },
  cancelButton: {
    backgroundColor: '#f44336',
    color: 'white',
    border: 'none',
    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
    '&:hover': {
      backgroundColor: '#d32f2f',
    }
  },
  addButton: {
    backgroundColor: '#2196F3',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '4px',
    cursor: 'pointer',
    marginBottom: '15px',
  },
  // 表格样式
  table: {
    width: '100%',
    borderCollapse: 'collapse' as 'collapse',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
    borderRadius: '8px',
    overflow: 'hidden',
  },
  tableHeader: {
    backgroundColor: '#4CAF50',
    color: 'white',
  },
  tableHeaderCell: {
    padding: '12px 15px',
    textAlign: 'left' as 'left',
    fontWeight: 'bold' as 'bold',
  },
  tableRow: {
    borderBottom: '1px solid #ddd',
  },
  tableRowEven: {
    backgroundColor: '#f9f9f9',
  },
  tableRowOdd: {
    backgroundColor: '#ffffff',
  },
  tableCell: {
    padding: '12px 15px',
    textAlign: 'left' as 'left',
  },
  betButton: {
    backgroundColor: '#ff9800',
    color: 'white',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  moneyCell: {
    fontWeight: 'bold' as 'bold',
    color: '#2e7d32',
  },
  emptyMessage: {
    textAlign: 'center' as 'center',
    padding: '20px',
    color: '#757575',
    fontStyle: 'italic' as 'italic',
  },
  playerName: {
    fontWeight: 'bold' as 'bold',
    color: '#333',
  },
  betForm: {
    position: 'absolute' as 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    backgroundColor: 'white',
    padding: '40px',
    borderRadius: '16px',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
    zIndex: 1000,
    width: '960px',
    maxHeight: '90vh',
    overflowY: 'auto' as 'auto',
  },
  ruleItem: {
    padding: '20px',
    borderRadius: '12px',
    cursor: 'pointer',
    border: '1px solid #e0e0e0',
    transition: 'all 0.3s ease',
    boxShadow: '0 4px 8px rgba(0,0,0,0.08)',
    backgroundColor: '#ffffff',
    position: 'relative' as 'relative',
    overflow: 'hidden' as 'hidden',
    '&:hover': {
      transform: 'translateY(-3px)',
      boxShadow: '0 6px 12px rgba(0,0,0,0.12)',
    }
  },
  ruleItemSelected: {
    backgroundColor: '#e3f2fd',
    border: '1px solid #2196F3',
    boxShadow: '0 6px 14px rgba(33,150,243,0.25)',
  },
  ruleName: {
    fontWeight: 'bold' as 'bold',
    fontSize: '18px',
  },
  ruleDescription: {
    fontSize: '16px',
    color: '#666',
    marginTop: '8px',
    lineHeight: '1.5',
  },
  ruleOdds: {
    color: '#e91e63',
    fontWeight: 'bold' as 'bold',
    fontSize: '16px',
    marginTop: '8px',
  },
  betAmountInput: {
    width: '100%',
    padding: '16px',
    marginTop: '15px',
    borderRadius: '10px',
    border: '2px solid #e0e0e0',
    boxSizing: 'border-box' as 'border-box',
    fontSize: '18px',
    transition: 'all 0.3s ease',
    '&:focus': {
      borderColor: '#2196F3',
      outline: 'none',
      boxShadow: '0 0 0 3px rgba(33,150,243,0.2)'
    }
  },
  gambleTag: {
    display: 'inline-block',
    padding: '6px 12px',
    backgroundColor: '#e3f2fd',
    color: '#0d47a1',
    borderRadius: '6px',
    marginRight: '8px',
    fontSize: '14px',
    fontWeight: 'bold' as 'bold',
  },
  specificNumberSelect: {
    width: '100%',
    padding: '16px',
    marginTop: '10px',
    borderRadius: '10px',
    border: '2px solid #e0e0e0',
    fontSize: '18px',
    transition: 'all 0.3s ease',
    '&:focus': {
      borderColor: '#2196F3',
      outline: 'none',
      boxShadow: '0 0 0 3px rgba(33,150,243,0.2)'
    }
  }
};

export default function PlayersPage(props: any) {
  // 从props获取初始玩家列表，如果没有则使用空数组
  const initialPlayers = props.players || [];
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [showAddForm, setShowAddForm] = useState(false);

  const onAddPlayer = (player: Player) => {
    props.onAddPlayer(player);
    setShowAddForm(false);
  }

  // 处理玩家下注
  const handlePlayerBet = (playerId: number, gamble: Gamble) => {
    if (props.onPlayerBet) {
      props.onPlayerBet(playerId, gamble);
    }
  }
  
  // 处理玩家注资
  const handlePlayerDeposit = (playerId: number, amount: number) => {
    if (props.onPlayerDeposit) {
      props.onPlayerDeposit(playerId, amount);
    }
  }

  useEffect(() => {

    setPlayers(props.players);

  }, [props.players]);

  return <div>
    <div>
      <span className='players-div-title' style={{ fontSize: '26px', marginRight: '30px' }}>玩家</span>
      <button style={styles.addButton} onClick={() => setShowAddForm(true)}>添加玩家</button>
    </div>
    <div className='players-div'>
      {/* 添加玩家表单 */}
      {showAddForm && (<PlayerForm initialValues={{}} onAddPlayer={onAddPlayer} />)}

      <table style={styles.table}>
        <thead style={styles.tableHeader}>
          <tr>
            <th style={styles.tableHeaderCell}>玩家</th>
            <th style={styles.tableHeaderCell}>总资金</th>
            <th style={styles.tableHeaderCell}>上局结果</th>
            <th style={styles.tableHeaderCell}>本局玩法</th>
            <th style={styles.tableHeaderCell}>操作</th>
          </tr>
        </thead>
        <tbody>
          {players.length > 0 ? (
            players.map((player: Player, index: number) => {
              return (
                <PlayerTr
                  key={player.id}
                  id={player.id}
                  name={player.name}
                  money={player.money}
                  gambles={player.gambles}
                  lastRoundGambles={player.lastRoundGambles}
                  lastRoundProfit={player.lastRoundProfit}
                  isEven={index % 2 === 0}
                  onPlayerBet={handlePlayerBet}
                  onDeposit={handlePlayerDeposit}
                />
              );
            })
          ) : (
            <tr>
              <td colSpan={4} style={styles.emptyMessage}>
                暂无玩家，请点击"添加玩家"按钮添加
              </td>
            </tr>
          )}
        </tbody>
      </table>

    </div>
  </div>
};

function PlayerTr(props: any) {
  const [showBetForm, setShowBetForm] = useState(false);
  const [showDepositForm, setShowDepositForm] = useState(false);
  
  // 直接使用props.gambles，不再使用本地状态
  const gambles = props.gambles || [];

  const rowStyle = {
    ...styles.tableRow,
    ...(props.isEven ? styles.tableRowEven : styles.tableRowOdd)
  };

  const handleBetSubmit = (playerId: number, gamble: Gamble) => {
    // 调用父组件处理下注
    props.onPlayerBet(playerId, gamble);
    setShowBetForm(false);
  };

  const handleBetClick = () => {
    setShowBetForm(true);
  };

  const handleCloseBetForm = () => {
    setShowBetForm(false);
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
  const totalBetAmount = gambles.reduce((sum:number, gamble:any) => sum + gamble.bet, 0);
  
  // 计算玩家当前可用余额
  const availableBalance = props.money - totalBetAmount;
  
  // 判断玩家是否可以下注（余额必须大于0）
  const canBet = availableBalance > 0;

  return (
    <>
    <tr style={rowStyle}>
      <td style={{ ...styles.tableCell, ...styles.playerName }}>{props.name}</td>
      <td style={{ ...styles.tableCell, ...styles.moneyCell }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ 
            color: availableBalance <= 0 ? '#f44336' : '#2e7d32',
            fontWeight: 'bold'
          }}>
            ¥{availableBalance.toLocaleString()}
          </span>
          <button 
            style={{
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              padding: '6px 12px',
              borderRadius: '4px',
              cursor: 'pointer',
              marginLeft: '10px'
            }}
            onClick={handleDepositClick}
          >
            注资
          </button>
        </div>
      </td>
      <td style={styles.tableCell}>
        {props.lastRoundGambles && props.lastRoundGambles.length > 0 ? (
          <div>
            <ul style={{ padding: '0 0 0 20px', margin: '0' }}>
              {props.lastRoundGambles.map((gamble: any, index: number) => {
                const isWin = gamble.result === 'win';
                const profitText = isWin ? 
                  `赢: ¥${gamble.profit.toLocaleString()}` : 
                  `输: ¥${Math.abs(gamble.profit).toLocaleString()}`;
                
                return (
                  <li key={index} style={{ marginBottom: '5px' }}>
                    下注: <span style={{ fontWeight: 'bold' }}>{gamble.name}</span>，
                    {gamble.diceResult && (
                      <span>
                        结果: <span style={{ fontWeight: 'bold' }}>
                          {gamble.diceResult.values.join(',')}
                          (和:{gamble.diceResult.sum})
                        </span>，
                      </span>
                    )}
                    <span style={{ 
                      color: isWin ? '#4CAF50' : '#f44336',
                      fontWeight: 'bold'
                    }}>
                      {profitText}
                    </span>
                  </li>
                );
              })}
            </ul>
            <div style={{ 
              marginTop: '8px', 
              fontWeight: 'bold',
              color: props.lastRoundProfit >= 0 ? '#4CAF50' : '#f44336'
            }}>
              局面: {props.lastRoundProfit >= 0 ? '赢' : '输'}
              <span>¥{Math.abs(props.lastRoundProfit).toLocaleString()}</span>
            </div>
          </div>
        ) : (
          <span style={{ color: '#757575', fontStyle: 'italic' }}>无上局记录</span>
        )}
      </td>
      <td style={styles.tableCell}>
        {gambles.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {gambles.map((gamble:any, index:number) => (
              <span key={index} style={styles.gambleTag}>
                {gamble.name}: ¥{gamble.bet}
              </span>
            ))}
          </div>
        ) : '-'}
      </td>
      <td style={styles.tableCell}>
        <button 
          style={{
            ...styles.betButton,
            backgroundColor: canBet ? '#ff9800' : '#bdbdbd',
            cursor: canBet ? 'pointer' : 'not-allowed'
          }} 
          onClick={handleBetClick}
          disabled={!canBet}
          title={!canBet ? "余额不足，请先注资" : ""}
        >
          下注
        </button>
      </td>
    </tr>
    {showBetForm && (
      <tr>
        <td colSpan={5} style={{padding: 0}}>
          <BetForm 
            id={props.id}
            money={availableBalance}
            onPlayerBet={handleBetSubmit}
            onClose={handleCloseBetForm}
          />
        </td>
      </tr>
    )}
    {showDepositForm && (
      <tr>
        <td colSpan={5} style={{padding: 0}}>
          <DepositForm 
            id={props.id}
            onDeposit={handleDepositSubmit}
            onClose={handleCloseDepositForm}
          />
        </td>
      </tr>
    )}
    </>
  );
}

function BetForm(props: any) {
  const [selectedRule, setSelectedRule] = useState<any>(null);
  const [betAmount, setBetAmount] = useState(100);
  const [specificNumber, setSpecificNumber] = useState<number>(1);

  // 确保初始下注金额不超过可用余额
  useEffect(() => {
    if (props.money < 100) {
      setBetAmount(props.money > 0 ? props.money : 0);
    }
  }, [props.money]);

  const handleRuleSelect = (rule: any) => {
    setSelectedRule(rule);
  };

  const handleBetSubmit = () => {
    if (!selectedRule) {
      alert('请选择一种玩法');
      return;
    }

    if (betAmount <= 0) {
      alert('下注金额必须大于0');
      return;
    }

    if (props.money <= 0) {
      alert('余额不足，请先注资');
      return;
    }

    if (betAmount > props.money) {
      alert('下注金额不能超过当前可用资金');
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
      '',
      selectedRule.id,
      gambleName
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
  return <>
    <div style={styles.overlay} onClick={props.onClose}></div>
    <div style={styles.betForm}>
      <h2 style={{ textAlign: 'center', marginTop: 0, marginBottom: '30px', color: '#333', fontSize: '28px', fontWeight: 'bold' }}>选择下注玩法</h2>

      <div style={{
        maxHeight: '450px',
        overflowY: 'auto',
        marginBottom: '30px',
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '20px',
        padding: '10px'
      }}>
        {GAMBLE_RULES.map((rule, index) => (
          <div
            key={rule.id}
            style={{
              ...styles.ruleItem,
              ...(selectedRule?.id === rule.id ? styles.ruleItemSelected : {}),
              height: '180px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}
            onClick={() => handleRuleSelect(rule)}
          >
            <div style={styles.ruleName}>{rule.name}</div>
            <div style={styles.ruleDescription}>{rule.description}</div>
            <div style={{ ...styles.ruleOdds, textAlign: 'right' as 'right' }}>赔率: 1赔{rule.odds}</div>
          </div>
        ))}
      </div>

      {selectedRule?.requiresSpecificNumber && (
        <div style={styles.formGroup}>
          <label style={styles.label}>选择指定点数:</label>
          <select
            style={styles.specificNumberSelect}
            value={specificNumber}
            onChange={(e) => setSpecificNumber(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6].map(num => (
              <option key={num} value={num}>{num}点</option>
            ))}
          </select>
        </div>
      )}

      <div style={styles.formGroup}>
        <label style={styles.label}>下注金额:</label>
        <input
          style={styles.betAmountInput}
          type="number"
          value={betAmount}
          onChange={(e) => setBetAmount(Number(e.target.value))}
          min="1"
          max={props.money}
        />
      </div>

      <div style={styles.formButtons}>
        <button
          style={{ ...styles.button, ...styles.confirmButton }}
          onClick={handleBetSubmit}
          disabled={!selectedRule}
        >
          确认下注
        </button>
        <button
          style={{ ...styles.button, ...styles.cancelButton }}
          onClick={props.onClose}
        >
          取消
        </button>
      </div>
    </div>
  </>
}

function DepositForm(props: any) {
  const [depositAmount, setDepositAmount] = useState(1000);

  const handleDepositSubmit = () => {
    if (depositAmount <= 0) {
      alert("注资金额必须大于0");
      return;
    }
    
    props.onDeposit(depositAmount);
  };

  return (
    <>
      <div style={styles.overlay} onClick={props.onClose}></div>
      <div style={styles.addPlayerForm}>
        <h3 style={{ textAlign: 'center', marginTop: 0 }}>玩家注资</h3>

        <div style={styles.formGroup}>
          <label style={styles.label}>
            注资金额:
          </label>
          <input
            style={styles.input}
            type="number"
            value={depositAmount}
            onChange={(e) => setDepositAmount(Number(e.target.value))}
            min="1"
          />
        </div>

        <div style={styles.formButtons}>
          <button
            style={{ ...styles.button, ...styles.confirmButton }}
            onClick={handleDepositSubmit}
          >
            确认注资
          </button>
          <button
            style={{ ...styles.button, ...styles.cancelButton }}
            onClick={props.onClose}
          >
            取消
          </button>
        </div>
      </div>
    </>
  );
}

function PlayerForm(props: any) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerMoney, setNewPlayerMoney] = useState(1000);

  // 添加玩家函数
  const handleAddPlayer = () => {
    if (!newPlayerName.trim()) {
      alert("请输入玩家名称");
      return;
    }
    
    if (newPlayerMoney <= 0) {
      alert("初始资金必须大于0");
      return;
    }
    
    // 重置表单
    setShowAddForm(false);
    props.onAddPlayer({
      name: newPlayerName,
      money: newPlayerMoney,
    });
  };


  return (<>
    <div style={styles.overlay} onClick={() => setShowAddForm(false)}></div>
    <div style={styles.addPlayerForm}>
      <h3 style={{ textAlign: 'center', marginTop: 0 }}>添加新玩家</h3>

      <div style={styles.formGroup}>
        <label style={styles.label}>
          玩家名称:
        </label>
        <input
          style={styles.input}
          type="text"
          value={newPlayerName}
          onChange={(e) => setNewPlayerName(e.target.value)}
          placeholder="请输入玩家名称"
        />
      </div>

      <div style={styles.formGroup}>
        <label style={styles.label}>
          初始资金:
        </label>
        <input
          style={styles.input}
          type="number"
          value={newPlayerMoney}
          onChange={(e) => setNewPlayerMoney(Number(e.target.value))}
          min="0"
        />
      </div>

      <div style={styles.formButtons}>
        <button
          style={{ ...styles.button, ...styles.confirmButton }}
          onClick={handleAddPlayer}
        >
          确认
        </button>
        <button
          style={{ ...styles.button, ...styles.cancelButton }}
          onClick={() => setShowAddForm(false)}
        >
          取消
        </button>
      </div>
    </div>
  </>);
}