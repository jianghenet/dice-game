
// 定义样式
const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as 'column',
    height: '100%',
    padding: '15px',
    boxSizing: 'border-box' as 'border-box',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '20px',
    borderBottom: '2px solid #d4af37',
    paddingBottom: '10px',
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#8b0000',
    margin: '0',
    textShadow: '1px 1px 2px rgba(0,0,0,0.2)',
  },
  icon: {
    marginRight: '10px',
    fontSize: '32px',
    color: '#d4af37',
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: '10px',
    padding: '15px',
    marginBottom: '20px',
    boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
  },
  infoTitle: {
    fontSize: '16px',
    color: '#555',
    marginBottom: '5px',
  },
  moneyValue: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#006400',
    display: 'block',
  },
  moneyUnit: {
    fontSize: '14px',
    color: '#666',
    marginLeft: '5px',
  },
  statusContainer: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '20px',
  },
  statusLabel: {
    fontSize: '16px',
    marginRight: '10px',
    color: '#555',
  },
  statusValue: {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#0066cc',
    backgroundColor: '#e6f2ff',
    padding: '5px 10px',
    borderRadius: '15px',
  },
  rollButton: {
    backgroundColor: '#8b0000',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    padding: '12px 25px',
    fontSize: '18px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
    marginTop: 'auto',
  },
  rollButtonHover: {
    backgroundColor: '#a52a2a',
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 8px rgba(0,0,0,0.15)',
  },
  rollButtonDisabled: {
    backgroundColor: '#cccccc',
    cursor: 'not-allowed',
    boxShadow: 'none',
  },
  rollButtonRolling: {
    backgroundColor: '#666',
    cursor: 'wait',
    animation: 'pulse 1.5s infinite',
  },
  historySection: {
    marginTop: '20px',
  },
  historyTitle: {
    fontSize: '18px',
    color: '#333',
    marginBottom: '10px',
    borderBottom: '1px solid #eee',
    paddingBottom: '5px',
  },
  historyList: {
    listStyle: 'none',
    padding: '0',
    margin: '0',
    maxHeight: '150px',
    overflowY: 'auto' as 'auto',
  },
  historyItem: {
    padding: '8px 0',
    borderBottom: '1px solid #f0f0f0',
    fontSize: '14px',
    display: 'flex',
    justifyContent: 'space-between',
  },
  historyRound: {
    color: '#666',
  },
  historyResult: {
    fontWeight: 'bold',
    color: '#d4af37',
  },
};

export function ZhuangjiaPage(props: any) {
  // 获取游戏状态的显示文本
  const getGameStateText = (state: string) => {
    switch(state) {
      case 'betting': return '等待下注';
      case 'rolling': return '骰子滚动中';
      default: return '准备开始';
    }
  };

  // 根据游戏状态设置按钮样式
  const getButtonStyle = () => {
    if (props.gameState === 'rolling') {
      return { ...styles.rollButton, ...styles.rollButtonRolling };
    } else if (props.gameState !== 'betting') {
      return { ...styles.rollButton, ...styles.rollButtonDisabled };
    }
    return styles.rollButton;
  };

  // 获取所有玩家的历史记录
  const getAllHistoryData = () => {
    if (!props.players || props.players.length === 0) return [];
    
    // 收集所有玩家的历史记录
    const allHistory = props.players.flatMap((player:any) => 
      player.history.map((history:any) => ({
        ...history,
        playerName: player.name
      }))
    );
    
    // 按回合排序
    return allHistory.sort((a:any, b:any) => b.round - a.round);
  };

  const historyData = getAllHistoryData();

  // 获取庄家资金
  const zhuangjiaMoney = props.diceResult?.money || 200000;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.icon}>🎲</span>
        <h2 style={styles.title}>庄家控制台</h2>
      </div>
      
      <div style={styles.infoCard}>
        <div style={styles.infoTitle}>庄家资金</div>
        <div>
          <span style={styles.moneyValue}>{zhuangjiaMoney.toLocaleString()}</span>
          <span style={styles.moneyUnit}>元</span>
        </div>
      </div>
      
      <div style={styles.statusContainer}>
        <span style={styles.statusLabel}>当前状态:</span>
        <span style={styles.statusValue}>{getGameStateText(props.gameState)}</span>
      </div>
      
      <button 
        type="button" 
        style={getButtonStyle()}
        onClick={props.rollDice}
        disabled={props.gameState !== 'betting'}
      >
        {props.gameState === 'rolling' ? '骰子滚动中...' : '投掷骰子'}
      </button>
      
      <div style={styles.historySection}>
        <h3 style={styles.historyTitle}>历史记录</h3>
        <ul style={styles.historyList}>
          {historyData.map((item:any, index:number) => {
            const profitColor = item.profit >= 0 ? '#4CAF50' : '#f44336';
            return (
              <li key={index} style={styles.historyItem}>
                <div>
                  <div style={{ fontWeight: 'bold' }}>第{item.round}局 - {item.playerName}</div>
                  <div style={{ fontSize: '12px', color: '#666' }}>
                    骰子: {item.diceResult?.values.join(', ')} (和: {item.diceResult?.sum})
                  </div>
                  <div style={{ fontSize: '12px' }}>
                    投注: {item.gambles.map(g => g.name).join(', ')}
                  </div>
                </div>
                <span style={{ 
                  color: profitColor,
                  fontWeight: 'bold'
                }}>
                  {item.profit >= 0 ? '+' : ''}{item.profit.toLocaleString()}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}