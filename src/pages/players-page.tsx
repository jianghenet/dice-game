import { useState } from "react";
import { Player } from "../types/player";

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
    marginBottom: '15px',
  },
  label: {
    display: 'block',
    marginBottom: '5px',
    fontWeight: 'bold' as 'bold',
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
    padding: '8px 16px',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  confirmButton: {
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
  },
  cancelButton: {
    backgroundColor: '#f44336',
    color: 'white',
    border: 'none',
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
  }
};

export default function PlayersPage(props: any) {
  // 从props获取初始玩家列表，如果没有则使用空数组
  const initialPlayers = props.players || [];
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerMoney, setNewPlayerMoney] = useState(1000);
  
  // 添加玩家函数
  const handleAddPlayer = () => {
    if (!newPlayerName.trim()) {
      alert("请输入玩家名称");
      return;
    }
    
    // 创建新玩家对象
    const newPlayer = new Player(newPlayerName, newPlayerMoney);
    newPlayer.id = Date.now(); // 使用时间戳作为临时ID
    
    // 更新玩家列表
    setPlayers([...players, newPlayer]);
    
    // 重置表单
    setNewPlayerName("");
    setNewPlayerMoney(1000);
    setShowAddForm(false);
  };
  
  return <div>
    <div>
      <span className='players-div-title' style={{fontSize:'26px', marginRight:'30px'}}>玩家</span>
      <button style={styles.addButton} onClick={() => setShowAddForm(true)}>添加玩家</button>
    </div>
    <div className='players-div'>
      {/* 添加玩家表单 */}
      {showAddForm && (
        <>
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
        </>
      )}
      
      <table style={styles.table}>
        <thead style={styles.tableHeader}>
          <tr>
            <th style={styles.tableHeaderCell}>玩家</th>
            <th style={styles.tableHeaderCell}>总资金</th>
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
                  name={player.name} 
                  money={player.money} 
                  isEven={index % 2 === 0}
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
  const rowStyle = {
    ...styles.tableRow,
    ...(props.isEven ? styles.tableRowEven : styles.tableRowOdd)
  };
  
  return (
    <tr style={rowStyle}>
      <td style={{...styles.tableCell, ...styles.playerName}}>{props.name}</td>
      <td style={{...styles.tableCell, ...styles.moneyCell}}>¥{props.money.toLocaleString()}</td>
      <td style={styles.tableCell}>{props.gamble || '-'}</td>
      <td style={styles.tableCell}>
        <button style={styles.betButton}>下注</button>
      </td>
    </tr>
  );
}