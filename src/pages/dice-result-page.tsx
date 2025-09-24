import { useEffect, useState } from "react";
import React from "react";

// 定义样式
const styles = {
  container: {
    width: '100%',
    padding: '15px',
    boxSizing: 'border-box' as 'border-box',
    display: 'flex',
    flexDirection: 'column' as 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: '10px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
  },
  header: {
    width: '100%',
    textAlign: 'center' as 'center',
    marginBottom: '15px',
    borderBottom: '2px solid #d4af37',
    paddingBottom: '10px',
  },
  title: {
    fontSize: '22px',
    fontWeight: 'bold',
    color: '#8b0000',
    margin: '0',
    textShadow: '1px 1px 2px rgba(0,0,0,0.1)',
  },
  resultContainer: {
    display: 'flex',
    flexDirection: 'column' as 'column',
    alignItems: 'center',
    width: '100%',
  },
  diceValues: {
    display: 'flex',
    justifyContent: 'center',
    gap: '15px',
    marginBottom: '15px',
  },
  diceValue: {
    width: '50px',
    height: '50px',
    backgroundColor: '#fff',
    border: '2px solid #d4af37',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#8b0000',
    boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
  },
  totalContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '15px',
  },
  totalLabel: {
    fontSize: '18px',
    color: '#555',
    marginRight: '10px',
  },
  totalValue: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#006400',
  },
  resultBadge: {
    padding: '8px 25px',
    borderRadius: '20px',
    fontSize: '24px',
    fontWeight: 'bold',
    textTransform: 'uppercase' as 'uppercase',
    marginTop: '10px',
    animation: 'fadeIn 0.5s ease-in-out',
  },
  bigResult: {
    backgroundColor: '#e63946',
    color: 'white',
    boxShadow: '0 2px 8px rgba(230, 57, 70, 0.5)',
  },
  smallResult: {
    backgroundColor: '#1d3557',
    color: 'white',
    boxShadow: '0 2px 8px rgba(29, 53, 87, 0.5)',
  },
  waitingText: {
    fontSize: '18px',
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center' as 'center',
    padding: '20px',
  },
  animation: {
    '@keyframes fadeIn': {
      from: { opacity: 0, transform: 'translateY(10px)' },
      to: { opacity: 1, transform: 'translateY(0)' },
    },
    '@keyframes pulse': {
      '0%': { transform: 'scale(1)' },
      '50%': { transform: 'scale(1.05)' },
      '100%': { transform: 'scale(1)' },
    },
  },
  pulseAnimation: {
    animation: 'pulse 1s infinite',
  },
};

export function DiceResultPage(props: any) {
  const { diceResult } = props;
  const [rolls, setRolls] = useState<number[]>([]);
  const [value, setValue] = useState<number>(0);
  const [textResult, setTextResult] = useState<string>('');
  const [showAnimation, setShowAnimation] = useState<boolean>(false);

  useEffect(() => {
    if (diceResult) {
      setValue(diceResult?.value);
      setRolls(() => {
        return diceResult?.rolls.map((roll: any) => {
          return roll.value;
        })
      });
      if (diceResult?.value > 10) {
        setTextResult('大');
      } else {
        setTextResult('小');
      }
      
      // 添加动画效果
      setShowAnimation(true);
      const timer = setTimeout(() => {
        setShowAnimation(false);
      }, 1500);
      
      return () => clearTimeout(timer);
    }
  }, [diceResult]);

  // 获取结果样式
  const getResultStyle = () => {
    const baseStyle = styles.resultBadge;
    if (textResult === '大') {
      return { ...baseStyle, ...styles.bigResult };
    } else {
      return { ...baseStyle, ...styles.smallResult };
    }
  };

  // 获取骰子值样式
  const getDiceValueStyle = (index: number) => {
    if (showAnimation) {
      return {
        ...styles.diceValue,
        ...styles.pulseAnimation,
        animationDelay: `${index * 0.2}s`,
      };
    }
    return styles.diceValue;
  };

  if (!diceResult) {
    return (
      <div style={styles.container}>
        <div style={styles.waitingText}>
          等待骰子投掷...
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>本局结果</h3>
      </div>
      
      <div style={styles.resultContainer}>
        <div style={styles.diceValues}>
          {rolls.map((roll, index) => (
            <div key={index} style={getDiceValueStyle(index)}>
              {roll}
            </div>
          ))}
        </div>
        
        <div style={styles.totalContainer}>
          <span style={styles.totalLabel}>总点数:</span>
          <span style={styles.totalValue}>{value}</span>
        </div>
        
        <div style={getResultStyle()}>
          {textResult}
        </div>
      </div>
    </div>
  );
};